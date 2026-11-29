// Correccion de UNA SOLA VEZ (nov-2026, pedido de Ingrid): en la ORD-00114 / OF-60 (venta SAL-00106, Jorge
// Steven Alzate) la camilla portatil CAV003 quedo con costo de compra 370.000 con Juan Carlos (P-20), pero se
// compro a 340.000. Ya se le pagaron 340.000 (200.000 + 140.000), asi que Gestion mostraba una deuda falsa de
// 30.000.
//
// Que hace, en una transaccion: pone purchaseCost 340.000 en esa linea y deja el MISMO cargo de la linea
// (SupplierLedgerEntry CHARGE) en 340.000. No crea ni anula pagos. Si con eso la OF queda saldada, marca
// pagados los productos de Juan Carlos en la orden (igual que al registrar un pago que salda la OF).
// Tambien imprime la ficha del producto (baseCost y costo de cada proveedora) para ver de donde salio el 370.000.
//
// Por defecto SOLO SIMULA. Escribe unicamente con --aplicar --tarjeta T-xxx (firma en ActivityLog).
// Se puede correr dos veces: si ya esta corregida, dice "Nada que cambiar".
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { exigirTarjeta, firmar } from "./firma.mjs";

export const ORDEN = "ORD-00114";
export const VENTA = "SAL-00106";
export const PRODUCTO = "CAV003";
export const PROVEEDORA = "juan carlos";
export const COSTO_ACTUAL = 370_000;
export const COSTO_NUEVO = 340_000;

export const money = (n) => `$${Math.round(n).toLocaleString("es-CO")}`;
const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
// Medianoche UTC exacta = fecha escrita por una persona (vale ese dia); otra hora = momento real en Colombia.
const fecha = (d) =>
  d.toLocaleDateString("es-CO", { timeZone: d.getTime() % 86_400_000 === 0 ? "UTC" : "America/Bogota" });
const esCargoDeAdicional = (note) => String(note ?? "").startsWith("Adicional:");

/**
 * Plan puro. `orden`: { type, status, sale: { code, status }, items: [{ id, quantity, purchaseCost, confirmedSupplierId,
 * product: { code }, confirmedSupplier: { name } }] }; `cargosDeLinea`: CHARGE de la linea { id, amount, note };
 * `movimientosOF`: movimientos de la proveedora en la orden { type, amount }.
 * Devuelve { estado: "listo" | "ya" | "error", ... }.
 */
export function planear({ orden, cargosDeLinea, movimientosOF }) {
  const error = (motivo) => ({ estado: "error", motivo });
  if (!orden) return error(`No existe la ${ORDEN}.`);
  if (orden.type !== "SALE" || orden.sale?.code !== VENTA) return error(`La ${ORDEN} no es la venta ${VENTA}. No se toca.`);
  if (orden.status === "CANCELLED" || orden.sale.status === "CANCELLED") return error(`La ${ORDEN} está cancelada. No se toca.`);
  const lineas = orden.items.filter((i) => i.product.code === PRODUCTO);
  if (lineas.length !== 1) return error(`La ${ORDEN} tiene ${lineas.length} líneas ${PRODUCTO} (se esperaba 1). No se toca.`);
  const item = lineas[0];
  if (!normalizar(item.confirmedSupplier?.name).includes(PROVEEDORA)) {
    return error(`La línea ${PRODUCTO} está confirmada con «${item.confirmedSupplier?.name ?? "nadie"}», no con Juan Carlos. No se toca.`);
  }
  const cantidad = Math.max(item.quantity, 1);
  const principales = cargosDeLinea.filter((c) => !esCargoDeAdicional(c.note));
  if (principales.length !== 1) return error(`La línea tiene ${principales.length} cargos de compra (se esperaba 1). No se toca.`);
  const cargo = principales[0];
  const costo = item.purchaseCost === null ? null : Number(item.purchaseCost);
  const cargoActual = Number(cargo.amount);
  const suma = (tipo) => movimientosOF.filter((m) => m.type === tipo).reduce((t, m) => t + Number(m.amount), 0);
  const cargado = suma("CHARGE");
  const pagado = suma("PAYMENT");
  const base = { itemId: item.id, cargoId: cargo.id, cantidad, pagado, costoAntes: costo, cargoAntes: cargoActual };

  if (costo === COSTO_NUEVO && cargoActual === COSTO_NUEVO * cantidad) {
    return { ...base, estado: "ya", deudaAntes: cargado - pagado, deudaDespues: cargado - pagado };
  }
  if (costo !== COSTO_ACTUAL || cargoActual !== COSTO_ACTUAL * cantidad) {
    return error(`Costo ${money(costo ?? 0)} y cargo ${money(cargoActual)}: se esperaba ${money(COSTO_ACTUAL)} (x${cantidad}). No se toca.`);
  }
  const cambio = (COSTO_NUEVO - COSTO_ACTUAL) * cantidad;
  const cargadoDespues = cargado + cambio;
  if (pagado > cargadoDespues) return error(`Ya se pagaron ${money(pagado)}: más que lo que quedaría cargado (${money(cargadoDespues)}). No se toca.`);
  return {
    ...base,
    estado: "listo",
    costoDespues: COSTO_NUEVO,
    cargoDespues: cargoActual + cambio,
    deudaAntes: cargado - pagado,
    deudaDespues: cargadoDespues - pagado,
    quedaPagada: pagado >= cargadoDespues,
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
          sale: { select: { code: true, status: true } },
          items: {
            select: {
              id: true,
              quantity: true,
              purchaseCost: true,
              confirmedSupplierId: true,
              product: { select: { code: true } },
              confirmedSupplier: { select: { name: true } },
            },
          },
        },
      });
      const item = orden?.items.find((i) => i.product.code === PRODUCTO);
      const [cargosDeLinea, movimientosOF] = item
        ? await Promise.all([
            db.supplierLedgerEntry.findMany({ where: { orderItemId: item.id, type: "CHARGE" }, select: { id: true, amount: true, note: true } }),
            item.confirmedSupplierId
              ? db.supplierLedgerEntry.findMany({
                  where: { orderId: orden.id, supplierId: item.confirmedSupplierId },
                  select: { type: true, amount: true, paymentDate: true, createdAt: true, note: true },
                  orderBy: { createdAt: "asc" },
                })
              : [],
          ])
        : [[], []];
      return { orden, item, cargosDeLinea, movimientosOF };
    };

    const datos = await leer(prisma);
    const plan = planear(datos);
    console.log(`${ORDEN} (${VENTA}) · ${PRODUCTO} con ${datos.item?.confirmedSupplier?.name ?? "-"}`);

    // De donde salio el 370.000: lo que tiene la ficha del producto (Fabricar precarga el costo de la primera
    // proveedora de la lista, la preferida, o el baseCost si no tiene costo).
    const producto = await prisma.product.findUnique({
      where: { code: PRODUCTO },
      select: { baseCost: true, suppliers: { select: { supplierCost: true, isPreferred: true, supplier: { select: { name: true } } }, orderBy: { isPreferred: "desc" } } },
    });
    if (producto) {
      console.log(`Ficha ${PRODUCTO}: baseCost ${money(Number(producto.baseCost))}`);
      for (const s of producto.suppliers) {
        console.log(`  - ${s.supplier.name}: ${s.supplierCost === null ? "sin costo" : money(Number(s.supplierCost))}${s.isPreferred ? " (preferida)" : ""}`);
      }
    }
    for (const m of datos.movimientosOF.filter((m) => m.type === "PAYMENT")) {
      console.log(`Pago: ${money(Number(m.amount))} el ${fecha(m.paymentDate ?? m.createdAt)}${m.note ? ` (${m.note})` : ""}`);
    }

    if (plan.estado === "error") throw new Error(plan.motivo);
    console.log(`Costo por unidad: ${money(plan.costoAntes)} → ${money(plan.costoDespues ?? plan.costoAntes)}`);
    console.log(`Cargo de la línea: ${money(plan.cargoAntes)} → ${money(plan.cargoDespues ?? plan.cargoAntes)}`);
    console.log(`Pagado a la proveedora en la orden: ${money(plan.pagado)} (no cambia)`);
    console.log(`Deuda con la proveedora en la orden: ${money(plan.deudaAntes)} → ${money(plan.deudaDespues)}`);
    if (plan.estado === "ya") {
      console.log("Nada que cambiar: ya está corregida.");
      return;
    }
    if (!aplicar) {
      console.log("SIMULACIÓN: no se escribió nada. Usa --aplicar --tarjeta T-xxx para escribir.");
      return;
    }

    await prisma.$transaction(async (tx) => {
      // Se vuelve a leer dentro de la transaccion: si algo cambio entre medio, no se escribe.
      const otra = planear(await leer(tx));
      if (otra.estado !== "listo" || otra.cargoId !== plan.cargoId) throw new Error("La orden cambió mientras corría el script. No se escribió nada.");
      await tx.orderItem.update({
        where: { id: plan.itemId },
        data: { purchaseCost: COSTO_NUEVO, ...(plan.quedaPagada ? { supplierPaymentStatus: "PAID" } : {}) },
      });
      await tx.supplierLedgerEntry.update({ where: { id: plan.cargoId }, data: { amount: plan.cargoDespues } });
      if (plan.quedaPagada) {
        await tx.orderItem.updateMany({
          where: { orderId: datos.orden.id, confirmedSupplierId: datos.item.confirmedSupplierId },
          data: { supplierPaymentStatus: "PAID" },
        });
      }
      await firmar(tx, {
        script: "costo-ord-114-camilla",
        tarjeta,
        entityCode: ORDEN,
        resumen: `Corrigió costo de compra de ${PRODUCTO} en ${ORDEN} (${VENTA}): ${money(COSTO_ACTUAL)} → ${money(COSTO_NUEVO)}; cargo ${money(plan.cargoAntes)} → ${money(plan.cargoDespues)}; deuda con la proveedora ${money(plan.deudaAntes)} → ${money(plan.deudaDespues)}. Sin pagos nuevos.`,
        after: { orderItemId: plan.itemId, cargoId: plan.cargoId, costoAntes: COSTO_ACTUAL, costoDespues: COSTO_NUEVO, cargoAntes: plan.cargoAntes, cargoDespues: plan.cargoDespues },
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
