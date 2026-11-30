// Correccion de UNA SOLA VEZ (30-nov-2026, aprobada por el dueno): la ORD-00127 (SAL-00116, Alejandra Erazo) se mando a
// fabricar con la OF-00072 a Laura, pero salio del stock de Cali de la compra COM-00012 (ORD-00116). Ingrid ya deshizo la
// fabricacion (sin cargo a Laura); quedan la OF vacia y los dos productos en Stock sin salir del inventario.
//
// Que hace, en una transaccion:
//  - borra la OF-00072 (sin plata: Laura no tiene cargos ni pagos en la orden; se copia en la firma);
//  - escalera ACV002: sale 1 del inventario, costo 40.000 de la COM-12;
//  - CMB001 (camilla divan + silla auxiliar, un solo producto sin piezas en Gestion): costo 430.000 (divan 220.000 +
//    Neut Corazon 210.000 de la COM-12) y salen 1 divan CAV002 y 1 Neut Corazon BMV016 del inventario.
// No toca precios, la venta, la cotizacion ni abonos.
//
// Por defecto SOLO SIMULA. Escribe unicamente con --aplicar --tarjeta T-xxx (firma en ActivityLog).
import { readFileSync } from "node:fs";
import { exigirTarjeta, firmar } from "./firma.mjs";

const ORDEN = "ORD-00127";
const OF = "OF-00072";
const COMPRA = "ORD-00116"; // COM-00012: así lo guarda stockCostSource
const LINEAS = {
  ACV002: { costo: 40_000, salen: ["ACV002"] },
  CMB001: { costo: 430_000, salen: ["CAV002", "BMV016"] },
};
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
      status: true,
      sale: { select: { status: true, total: true } },
      items: { select: { id: true, quantity: true, fulfillmentMode: true, confirmedAt: true, product: { select: { code: true } } } },
    },
  });
  if (!orden || orden.status === "CANCELLED" || orden.sale?.status === "CANCELLED") throw new Error(`${ORDEN} no existe o está cancelada. No se toca.`);
  const of = await db.manufacturingOrder.findUnique({ where: { code: OF }, include: { supplier: { select: { name: true } }, _count: { select: { avisosColor: true } } } });
  const movsProveedora = of ? await db.supplierLedgerEntry.count({ where: { orderId: orden.id, supplierId: of.supplierId } }) : 0;
  const codigos = [...new Set(Object.values(LINEAS).flatMap((l) => l.salen))];
  const stock = Object.fromEntries(
    await Promise.all(
      codigos.map(async (code) => {
        const p = await db.product.findUnique({ where: { code }, select: { id: true } });
        const s = p ? await db.inventoryMovement.aggregate({ where: { productId: p.id }, _sum: { change: true } }) : null;
        return [code, { id: p?.id ?? null, stock: s?._sum.change ?? 0 }];
      }),
    ),
  );
  return { orden, of, movsProveedora, stock };
}

try {
  const d = await leer(prisma);
  if (d.of && d.of.orderId !== d.orden.id) throw new Error(`${OF} no es de ${ORDEN}. No se toca.`);
  if (d.movsProveedora > 0) throw new Error(`${d.of.supplier.name} tiene cargos o pagos en ${ORDEN}. No se toca.`);
  const pendientes = Object.entries(LINEAS).map(([code, l]) => {
    const item = d.orden.items.find((i) => i.product.code === code);
    if (!item || item.quantity !== 1) throw new Error(`Se esperaba una línea ${code} x1. No se toca.`);
    if (item.fulfillmentMode !== "STOCK") throw new Error(`${code} no está en Stock. No se toca.`);
    return { code, item, ...l };
  });
  const yaHecho = pendientes.every((p) => p.item.confirmedAt) && !d.of;
  if (yaHecho) {
    console.log("Nada que cambiar: ya salió de stock y la OF ya no está.");
  } else {
    if (pendientes.some((p) => p.item.confirmedAt)) throw new Error("Algún producto ya salió de stock. No se toca (revisar a mano).");
    for (const p of pendientes) for (const c of p.salen) if (!d.stock[c].id || d.stock[c].stock < 1) throw new Error(`No hay stock de ${c}. No se toca.`);
    console.log(d.of ? `Borra ${OF} de ${d.of.supplier.name} (sin cargos ni pagos en la orden).` : `${OF} ya no está.`);
    for (const p of pendientes) {
      console.log(`${p.code}: costo ${money(p.costo)} (COM-12) · salen ${p.salen.map((c) => `${c} ${d.stock[c].stock} → ${d.stock[c].stock - 1}`).join(", ")}`);
    }
    const costo = pendientes.reduce((s, p) => s + p.costo, 0);
    console.log(`Costo de la venta ${money(costo)} · venta ${money(Number(d.orden.sale.total))} (no cambia) · ganancia ${money(Number(d.orden.sale.total) - costo)} antes de flete.`);
    if (!aplicar) {
      console.log("SIMULACIÓN: no se escribió nada.");
    } else {
      const dueno = await prisma.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true } });
      if (!dueno) throw new Error("No hay usuario ADMIN para los movimientos.");
      await prisma.$transaction(async (tx) => {
        const otra = await leer(tx);
        if (otra.movsProveedora > 0 || otra.orden.items.some((i) => i.confirmedAt)) throw new Error("La orden cambió mientras corría. No se escribió nada.");
        const copiaOF = otra.of ? JSON.parse(JSON.stringify(otra.of)) : null;
        if (otra.of) await tx.manufacturingOrder.delete({ where: { id: otra.of.id } });
        const ahora = new Date();
        for (const p of pendientes) {
          for (const c of p.salen) {
            await tx.inventoryMovement.create({
              data: {
                productId: otra.stock[c].id,
                type: "OUT",
                change: -1,
                note: `Salida por orden ${ORDEN}${c === p.code ? "" : ` (pieza de ${p.code})`} · compra COM-00012`,
                createdById: dueno.id,
              },
            });
          }
          await tx.orderItem.update({ where: { id: p.item.id }, data: { confirmedAt: ahora, purchaseCost: p.costo, stockCostSource: COMPRA } });
        }
        await firmar(tx, {
          script: "stock-ord-127-com-12",
          tarjeta,
          entityCode: ORDEN,
          resumen: `${ORDEN}: borró ${OF} (Laura, sin cargos ni pagos) y sacó de stock de la COM-12: escalera 40.000 y CMB001 430.000 (1 diván CAV002 + 1 Neut Corazón BMV016). Costo ${money(costo)}. Venta y abonos sin cambios.`,
          after: { ofBorrada: copiaOF, lineas: pendientes.map((p) => ({ orderItemId: p.item.id, producto: p.code, costo: p.costo, salen: p.salen })) },
        });
      });
      console.log("Listo: corrección aplicada.");
    }
  }
} finally {
  await prisma.$disconnect();
}
