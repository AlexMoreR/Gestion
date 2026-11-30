// Correccion de UNA SOLA VEZ (30-nov-2026, aprobada por el dueno): en la ORD-00114 (SAL-00106, Steven) la silla
// NEUT CORAZON ALTA (BMV016) de Laura ya se le cargo en 240.000, que INCLUYE la base cromada, y ademas tenia el
// adicional «Base Cromada» con un cargo de 30.000: la base quedo cobrada dos veces.
//
// Que hace, en una transaccion: anula con motivo el cargo «Adicional: Base Cromada» (copia en RegistroAnulado), deja la
// silla en purchaseCost 240.000, pone costo 0 en el adicional (la OF de Laura deja de mostrarlo) y, si la OF queda
// saldada, marca pagados los productos de Laura en la orden. El precio al cliente (+50.000) y la venta no cambian.
//
// Por defecto SOLO SIMULA. Escribe unicamente con --aplicar --tarjeta T-xxx (firma en ActivityLog).
import { readFileSync } from "node:fs";
import { exigirTarjeta, firmar } from "./firma.mjs";

const ORDEN = "ORD-00114";
const PRODUCTO = "BMV016";
const NOTA = "Adicional: Base Cromada";
const COSTO_SILLA = 240_000;
const MOTIVO = "La base cromada ya venía en los 240.000 de la silla: estaba cobrada dos veces";
const money = (n) => `$${Math.round(n).toLocaleString("es-CO")}`;

const aplicar = process.argv.includes("--aplicar");
const tarjeta = exigirTarjeta(process.argv);
if (!process.env.DATABASE_URL) {
  try {
    const m = readFileSync(new URL("../.env", import.meta.url), "utf8").match(/^DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/m);
    if (m) process.env.DATABASE_URL = m[1];
  } catch {
    // sin .env: se confia en el entorno
  }
}
const [{ PrismaClient }, { PrismaPg }, { Pool }] = await Promise.all([import("@prisma/client"), import("@prisma/adapter-pg"), import("pg")]);
const prisma = new PrismaClient({ adapter: new PrismaPg(new Pool({ connectionString: process.env.DATABASE_URL })) });

async function leer(db) {
  const orden = await db.order.findUnique({
    where: { code: ORDEN },
    select: {
      id: true,
      sale: { select: { quoteId: true, total: true } },
      items: { select: { id: true, purchaseCost: true, confirmedSupplierId: true, product: { select: { code: true } } } },
    },
  });
  const silla = orden?.items.find((i) => i.product.code === PRODUCTO);
  if (!orden || !silla?.confirmedSupplierId) throw new Error("No encontré la silla de Laura en la ORD-114. No se toca.");
  const [cargos, movs, lineas] = await Promise.all([
    db.supplierLedgerEntry.findMany({ where: { orderId: orden.id, orderItemId: silla.id, type: "CHARGE" } }),
    db.supplierLedgerEntry.findMany({ where: { orderId: orden.id, supplierId: silla.confirmedSupplierId }, select: { type: true, amount: true } }),
    db.quoteItem.findMany({ where: { quoteId: orden.sale.quoteId }, select: { id: true, notes: true } }),
  ]);
  const adicional = cargos.filter((c) => c.note === NOTA);
  const principal = cargos.filter((c) => c.note !== NOTA && !String(c.note ?? "").startsWith("Adicional:"));
  const suma = (t) => movs.filter((m) => m.type === t).reduce((s, m) => s + Number(m.amount), 0);
  // El adicional marcado en la silla (adicionalesDePieza), en las notas de la cotización.
  const linea = lineas.find((l) => (JSON.parse(l.notes || "{}").adicionales ?? []).some((a) => a.orderItemId === silla.id && a.descripcion === "Base Cromada"));
  return { orden, silla, adicional, principal, cargado: suma("CHARGE"), pagado: suma("PAYMENT"), linea };
}

try {
  const d = await leer(prisma);
  if (d.adicional.length === 0) {
    console.log("Nada que cambiar: el cargo del adicional ya no está.");
  } else {
    if (d.adicional.length !== 1 || Number(d.adicional[0].amount) !== 30_000) throw new Error("Se esperaba un cargo de 30.000 del adicional. No se toca.");
    if (d.principal.length !== 1 || Number(d.principal[0].amount) !== COSTO_SILLA) throw new Error("El cargo de la silla no es 240.000. No se toca.");
    if (!d.linea) throw new Error("No encontré la Base Cromada marcada en la silla. No se toca.");
    const cargadoDespues = d.cargado - 30_000;
    console.log(`Silla ${PRODUCTO}: costo ${money(Number(d.silla.purchaseCost))} → ${money(COSTO_SILLA)}`);
    console.log(`Cargo «${NOTA}» ${money(30_000)}: se anula (copia en Anulados)`);
    console.log(`Laura en la ORD-114: cargado ${money(d.cargado)} → ${money(cargadoDespues)} · pagado ${money(d.pagado)} · saldo ${money(d.cargado - d.pagado)} → ${money(cargadoDespues - d.pagado)}`);
    console.log(`Venta: ${money(Number(d.orden.sale.total))} (no cambia). Ganancia sube ${money(30_000)}.`);
    if (!aplicar) {
      console.log("SIMULACIÓN: no se escribió nada.");
    } else {
      const dueno = await prisma.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true } });
      if (!dueno) throw new Error("No hay usuario ADMIN para firmar la anulación.");
      await prisma.$transaction(async (tx) => {
        const otra = await leer(tx);
        if (otra.adicional.length !== 1 || otra.adicional[0].id !== d.adicional[0].id) throw new Error("La orden cambió mientras corría. No se escribió nada.");
        const fila = otra.adicional[0];
        // Igual que anularConMotivo (src/lib/anulaciones.ts): copia, borra y bitácora.
        await tx.registroAnulado.create({
          data: {
            tabla: "SupplierLedgerEntry",
            registroId: fila.id,
            codigo: ORDEN,
            monto: Number(fila.amount),
            datos: JSON.parse(JSON.stringify(fila)),
            motivo: MOTIVO,
            origen: "SCRIPT",
            anuladoPorId: dueno.id,
          },
        });
        await tx.supplierLedgerEntry.delete({ where: { id: fila.id } });
        await tx.orderItem.update({ where: { id: d.silla.id }, data: { purchaseCost: COSTO_SILLA } });
        const meta = JSON.parse(otra.linea.notes);
        meta.adicionales = meta.adicionales.map((a) => (a.orderItemId === d.silla.id && a.descripcion === "Base Cromada" ? { ...a, costo: 0 } : a));
        await tx.quoteItem.update({ where: { id: otra.linea.id }, data: { notes: JSON.stringify(meta) } });
        if (d.pagado >= cargadoDespues - 0.5) {
          await tx.orderItem.updateMany({ where: { orderId: d.orden.id, confirmedSupplierId: d.silla.confirmedSupplierId }, data: { supplierPaymentStatus: "PAID" } });
        }
        await firmar(tx, {
          script: "base-cromada-ord-114-costo-cero",
          tarjeta,
          entityCode: ORDEN,
          resumen: `Anuló el cargo de 30.000 de la Base Cromada en ${ORDEN} (ya estaba en los 240.000 de la silla ${PRODUCTO}); silla 270.000 → 240.000. Laura en la orden: saldo ${money(d.cargado - d.pagado)} → ${money(cargadoDespues - d.pagado)}. Precio al cliente y venta sin cambios.`,
          after: { anulado: fila.id, orderItemId: d.silla.id, purchaseCost: COSTO_SILLA },
        });
      });
      console.log("Listo: corrección aplicada.");
    }
  }
} finally {
  await prisma.$disconnect();
}
