// Correccion de UNA SOLA VEZ (nov-2026): en la ORD-00114 (venta SAL-00106, Jorge Steven Alzate) el adicional
// «Base Cromada» (+50.000 de precio, 30.000 de costo) se agrego a la silla NEUT CORAZON ALTA (BMV016, Laura),
// pero Gestion lo puso en la primera pieza del combo: la camilla CAV003 (Juan Carlos). Por eso Juan Carlos
// quedo con una deuda falsa de 30.000 y a Laura le falta ese cargo.
//
// Que hace, en una transaccion: pasa el precio (+50.000) y el costo (+30.000) de la linea de la camilla a la de
// la silla, y mueve el MISMO cargo «Adicional: Base Cromada» de Juan Carlos a Laura (y a la linea de la silla).
// No toca la venta, la cotizacion, los totales ni los pagos. La ganancia no cambia. Si con eso la OF de Juan
// Carlos queda saldada, marca pagados sus productos; la silla queda pendiente con Laura si no le alcanza lo pagado.
//
// Por defecto SOLO SIMULA. Escribe unicamente con --aplicar --tarjeta T-xxx (firma en ActivityLog).
// Se puede correr dos veces: si ya esta corregida, dice "Nada que cambiar".
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { exigirTarjeta, firmar } from "./firma.mjs";

export const ORDEN = "ORD-00114";
export const VENTA = "SAL-00106";
export const DESDE = "CAV003"; // camilla (Juan Carlos)
export const HACIA = "BMV016"; // silla NEUT CORAZON ALTA (Laura)
export const NOTA = "Adicional: Base Cromada";
export const PRECIO = 50_000;
export const COSTO = 30_000;

export const money = (n) => `$${Math.round(n).toLocaleString("es-CO")}`;
const r2 = (n) => Math.round(n * 100) / 100;

/**
 * Plan puro. `orden`: { type, status, sale: { code, status }, items: [{ id, quantity, unitPrice, lineTotal,
 * purchaseCost, confirmedSupplierId, supplierPaymentStatus, product: { code }, confirmedSupplier: { name } }] };
 * `cargos`: CHARGE con nota NOTA en la orden { id, amount, supplierId, orderItemId };
 * `movimientos`: todos los movimientos de proveedora de la orden { type, amount, supplierId }.
 */
export function planear({ orden, cargos, movimientos }) {
  const error = (motivo) => ({ estado: "error", motivo });
  if (!orden) return error(`No existe la ${ORDEN}.`);
  if (orden.type !== "SALE" || orden.sale?.code !== VENTA) return error(`La ${ORDEN} no es la venta ${VENTA}. No se toca.`);
  if (orden.status === "CANCELLED" || orden.sale.status === "CANCELLED") return error(`La ${ORDEN} está cancelada. No se toca.`);
  const una = (code) => orden.items.filter((i) => i.product.code === code);
  const [desde, hacia] = [una(DESDE), una(HACIA)];
  if (desde.length !== 1 || hacia.length !== 1) return error(`Se esperaba una línea ${DESDE} y una ${HACIA}. No se toca.`);
  const [a, b] = [desde[0], hacia[0]];
  if (!b.confirmedSupplierId) return error(`La silla ${HACIA} no tiene proveedora confirmada. No se toca.`);
  if (a.quantity !== 1 || b.quantity !== 1) return error("Se esperaba cantidad 1 en las dos líneas. No se toca.");
  if (cargos.length !== 1) return error(`Hay ${cargos.length} cargos «${NOTA}» en la orden (se esperaba 1). No se toca.`);
  const cargo = cargos[0];
  if (Number(cargo.amount) !== COSTO) return error(`El cargo es de ${money(Number(cargo.amount))}, no ${money(COSTO)}. No se toca.`);

  const deuda = (supplierId, extra = 0) =>
    movimientos
      .filter((m) => m.supplierId === supplierId)
      .reduce((t, m) => t + (m.type === "CHARGE" ? Number(m.amount) : -Number(m.amount)), 0) + extra;
  const base = {
    a,
    b,
    cargoId: cargo.id,
    deudaA: deuda(a.confirmedSupplierId),
    deudaB: deuda(b.confirmedSupplierId),
  };
  if (cargo.orderItemId === b.id && cargo.supplierId === b.confirmedSupplierId) return { ...base, estado: "ya" };
  if (cargo.orderItemId !== a.id || cargo.supplierId !== a.confirmedSupplierId) {
    return error("El cargo no está en la camilla con su proveedora. No se toca.");
  }
  if (Number(a.purchaseCost ?? 0) < COSTO || Number(a.unitPrice) < PRECIO) return error("La camilla no tiene el adicional sumado. No se toca.");
  const deudaADespues = deuda(a.confirmedSupplierId, -COSTO);
  return {
    ...base,
    estado: "listo",
    cambioA: {
      unitPrice: r2(Number(a.unitPrice) - PRECIO),
      lineTotal: r2(Number(a.lineTotal) - PRECIO),
      purchaseCost: r2(Number(a.purchaseCost) - COSTO),
    },
    cambioB: {
      unitPrice: r2(Number(b.unitPrice) + PRECIO),
      lineTotal: r2(Number(b.lineTotal) + PRECIO),
      purchaseCost: r2(Number(b.purchaseCost ?? 0) + COSTO),
    },
    deudaADespues,
    deudaBDespues: deuda(b.confirmedSupplierId, COSTO),
    aQuedaPagada: deudaADespues <= 0.5,
  };
}

async function main() {
  const argv = process.argv;
  const aplicar = argv.includes("--aplicar");
  const tarjeta = exigirTarjeta(argv); // antes de conectarse a la base

  if (!process.env.DATABASE_URL) {
    try {
      const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
      const match = env.match(/^DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/m);
      if (match) process.env.DATABASE_URL = match[1];
    } catch {
      // sin .env: se confia en el entorno
    }
  }
  const [{ PrismaClient }, { PrismaPg }, { Pool }] = await Promise.all([
    import("@prisma/client"),
    import("@prisma/adapter-pg"),
    import("pg"),
  ]);
  const prisma = new PrismaClient({ adapter: new PrismaPg(new Pool({ connectionString: process.env.DATABASE_URL })) });

  try {
    const leer = async (db) => {
      const orden = await db.order.findUnique({
        where: { code: ORDEN },
        select: {
          id: true,
          type: true,
          status: true,
          total: true,
          sale: { select: { code: true, status: true, total: true } },
          items: {
            select: {
              id: true,
              quantity: true,
              unitPrice: true,
              lineTotal: true,
              purchaseCost: true,
              confirmedSupplierId: true,
              supplierPaymentStatus: true,
              product: { select: { code: true, name: true } },
              confirmedSupplier: { select: { name: true } },
            },
          },
        },
      });
      const [cargos, movimientos] = orden
        ? await Promise.all([
            db.supplierLedgerEntry.findMany({
              where: { orderId: orden.id, type: "CHARGE", note: NOTA },
              select: { id: true, amount: true, supplierId: true, orderItemId: true },
            }),
            db.supplierLedgerEntry.findMany({ where: { orderId: orden.id }, select: { type: true, amount: true, supplierId: true } }),
          ])
        : [[], []];
      return { orden, cargos, movimientos };
    };

    const datos = await leer(prisma);
    if (datos.orden) {
      console.log(`${ORDEN} (${VENTA}) · total orden ${money(Number(datos.orden.total))} · total venta ${money(Number(datos.orden.sale?.total ?? 0))}`);
      for (const i of datos.orden.items) {
        console.log(
          `  - ${i.product.code} ${i.product.name}: precio ${money(Number(i.unitPrice))}, costo ${money(Number(i.purchaseCost ?? 0))}, ${i.confirmedSupplier?.name ?? "sin proveedora"} (${i.supplierPaymentStatus})`,
        );
      }
    }
    const plan = planear(datos);
    if (plan.estado === "error") throw new Error(plan.motivo);
    const nA = plan.a.confirmedSupplier?.name;
    const nB = plan.b.confirmedSupplier?.name;
    if (plan.estado === "ya") {
      console.log(`El cargo y el costo ya están en la silla con ${nB}.`);
      // Paso 2 (solo pantalla): marcar en la cotizacion que la Base Cromada es de la silla, para que la orden y la
      // OF la muestren en la silla y no en la camilla (adicionalesDePieza). No toca dinero.
      const linea = await prisma.quoteItem.findFirst({
        where: { orderItems: { some: { id: plan.a.id } } },
        select: { id: true, notes: true },
      });
      const meta = linea?.notes ? JSON.parse(linea.notes) : null;
      const sinMarca = (meta?.adicionales ?? []).filter((x) => x.descripcion === "Base Cromada" && !x.orderItemId);
      if (sinMarca.length === 0) {
        console.log("Nada que cambiar: la Base Cromada ya está marcada en la silla.");
        return;
      }
      if (sinMarca.length !== 1) throw new Error(`Hay ${sinMarca.length} «Base Cromada» sin marca. No se toca.`);
      console.log(`Marca en la cotización: la Base Cromada se muestra en la silla ${HACIA} (no en la camilla).`);
      if (!aplicar) {
        console.log("SIMULACIÓN: no se escribió nada.");
        return;
      }
      sinMarca[0].orderItemId = plan.b.id;
      await prisma.$transaction(async (tx) => {
        await tx.quoteItem.update({ where: { id: linea.id }, data: { notes: JSON.stringify(meta) } });
        await firmar(tx, {
          script: "adicional-ord-114-silla",
          tarjeta,
          entityCode: ORDEN,
          resumen: `Marcó la Base Cromada de ${ORDEN} en la silla ${HACIA}: se muestra en la silla y en la OF de ${nB}. Sin cambios de dinero.`,
          after: { quoteItemId: linea.id, orderItemId: plan.b.id },
        });
      });
      console.log("Listo: marca aplicada.");
      return;
    }
    console.log(`Camilla ${DESDE}: precio ${money(Number(plan.a.unitPrice))} → ${money(plan.cambioA.unitPrice)}, costo ${money(Number(plan.a.purchaseCost))} → ${money(plan.cambioA.purchaseCost)}`);
    console.log(`Silla ${HACIA}: precio ${money(Number(plan.b.unitPrice))} → ${money(plan.cambioB.unitPrice)}, costo ${money(Number(plan.b.purchaseCost ?? 0))} → ${money(plan.cambioB.purchaseCost)}`);
    console.log(`Cargo «${NOTA}» ${money(COSTO)}: ${nA} → ${nB}`);
    console.log(`Deuda en la orden con ${nA}: ${money(plan.deudaA)} → ${money(plan.deudaADespues)}`);
    console.log(`Deuda en la orden con ${nB}: ${money(plan.deudaB)} → ${money(plan.deudaBDespues)}`);
    console.log("Total de la orden, de la venta, pagos y ganancia: no cambian.");
    if (!aplicar) {
      console.log("SIMULACIÓN: no se escribió nada. Usa --aplicar --tarjeta T-xxx para escribir.");
      return;
    }

    await prisma.$transaction(async (tx) => {
      // Se vuelve a leer dentro de la transaccion: si algo cambio entre medio, no se escribe.
      const otra = planear(await leer(tx));
      if (otra.estado !== "listo" || otra.cargoId !== plan.cargoId) throw new Error("La orden cambió mientras corría el script. No se escribió nada.");
      await tx.orderItem.update({ where: { id: plan.a.id }, data: plan.cambioA });
      await tx.orderItem.update({
        where: { id: plan.b.id },
        // La silla ahora debe 30.000 más a Laura: si estaba marcada pagada, vuelve a pendiente.
        data: { ...plan.cambioB, ...(plan.deudaBDespues > 0.5 ? { supplierPaymentStatus: "PENDING" } : {}) },
      });
      await tx.supplierLedgerEntry.update({
        where: { id: plan.cargoId },
        data: { supplierId: plan.b.confirmedSupplierId, orderItemId: plan.b.id },
      });
      if (plan.aQuedaPagada) {
        await tx.orderItem.updateMany({
          where: { orderId: datos.orden.id, confirmedSupplierId: plan.a.confirmedSupplierId },
          data: { supplierPaymentStatus: "PAID" },
        });
      }
      // Sin nota de orden: OrderNote exige un usuario y el script no tiene; queda la firma en la bitacora.
      await firmar(tx, {
        script: "adicional-ord-114-silla",
        tarjeta,
        entityCode: ORDEN,
        resumen: `Pasó el adicional Base Cromada (+${money(PRECIO)}, costo ${money(COSTO)}) de ${DESDE} a ${HACIA} en ${ORDEN} (${VENTA}); cargo de ${nA} a ${nB}. Deuda ${nA} ${money(plan.deudaA)} → ${money(plan.deudaADespues)}; ${nB} ${money(plan.deudaB)} → ${money(plan.deudaBDespues)}. Sin cambios en venta ni pagos.`,
        after: { cargoId: plan.cargoId, desde: plan.a.id, hacia: plan.b.id, cambioA: plan.cambioA, cambioB: plan.cambioB },
      });
    });
    console.log("Listo: corrección aplicada.");
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message ?? error);
    process.exit(1);
  });
}
