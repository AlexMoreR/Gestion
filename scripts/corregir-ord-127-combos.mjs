// Correccion de UNA SOLA VEZ (nov-2026): la venta SAL-00116 / ORD-00127 (Alejandra Erazo, La Dorada) lleva
// CMB001 (Camilla diván + silla auxiliar) en Cuerotex Opac. CMB001 tiene stock 0 y no tiene piezas, asi que al
// confirmar por Stock sale "omitida". Lo que hay de verdad son los 6 combos que se le compraron a Laura en la
// ORD-00116 (COM-12, 580.000 cada uno), que entraron sueltos por pieza.
//
// Que hace, en UNA transaccion:
//  1. Cambia la linea CMB001 (orden y cotizacion) por una linea por pieza del lote: el divan y la silla
//     auxiliar, con el mismo color y las mismas notas. El precio del combo se reparte entre las piezas en
//     proporcion al costo de catalogo (lo que sobra del redondeo va a la ultima): el total de la cotizacion,
//     la venta y la orden queda igual. El costo de compra (580.000) se reparte igual y queda con origen ORD-00116.
//  2. Saca cada pieza del inventario con "Salida por orden ORD-00127" (solo si esa salida no existe ya).
//  3. Marca VENDIDA a la ORD-00127 una unidad del lote ORD-00116 que este EN_INVENTARIO (color Cuerotex Opac).
// La escalera ACV002 (linea aparte de la venta) NO se toca: sale del stock normal al confirmar la orden.
// NO crea cargos a la proveedora (la deuda de los 6 combos ya esta cargada), no toca abonos, totales,
// despachos, comisiones ni el estado de la orden.
//
// Por que el script crea la salida: la confirmacion por Stock (adminConfirmStockOrderItemAction y la
// confirmacion en lote de src/app/actions/order-item-actions.ts) crea la salida "Salida por orden ..." Y PISA
// purchaseCost/stockCostSource con el FIFO. Para que no pise el costo del lote ni descuente dos veces, el
// script deja las lineas de las piezas como ya cubiertas (confirmedAt puesto, igual que quedaron las de la
// ORD-116): al confirmar la orden, esas lineas se saltan y solo se confirma la escalera. El script no confirma
// la orden ni cambia su estado.
//
// Por defecto SOLO SIMULA. Escribe unicamente con --aplicar --tarjeta T-xxx (firma en ActivityLog).
// Se puede correr dos veces: si ya esta corregida, dice "Nada que cambiar".
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { exigirTarjeta, firmar } from "./firma.mjs";
import { PREFIJO_SALIDA, colorDeLinea, leerMeta, mismoColor, money } from "./corregir-combos-lote-ord-116.mjs";

export const COMPRA = "ORD-00116";
export const ORDEN = "ORD-00127";
export const VENTA = "SAL-00116";
export const COMBO = "CMB001";
export const COSTO_LOTE = 580000;
export const COLOR = "Cuerotex Opac";

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Reparte `total` en proporcion a `pesos`: pesos redondos y lo que sobra del redondeo va a la ultima parte,
 * asi la suma da exacta.
 */
export function repartir(total, pesos) {
  const suma = pesos.reduce((s, p) => s + p, 0);
  if (!(suma > 0)) return null;
  const partes = pesos.map((p) => Math.round((total * p) / suma));
  partes[partes.length - 1] = round2(total - partes.slice(0, -1).reduce((s, p) => s + p, 0));
  return partes;
}

/**
 * Regla pura: que productos del lote son el divan y la silla auxiliar. Solo cuentan los que entraron con el
 * codigo de la compra (`entradas`) y que son de la compra (sus lineas o las piezas del combo del lote).
 * @param {{ entradas: string[], deLaCompra: string[], productos: Array<{ id: string, code: string | null, name: string }> }} input
 */
export function detectarPiezas({ entradas, deLaCompra, productos }) {
  const entraron = new Set(entradas);
  const compra = new Set(deLaCompra);
  const candidatos = productos.filter((p) => entraron.has(p.id) && compra.has(p.id));
  const divan = candidatos.filter((p) => mismoColor("divan", p.name));
  const silla = candidatos.filter((p) => !divan.includes(p) && (mismoColor("silla", p.name) || mismoColor("butaco", p.name)));
  const nombres = (lista) => lista.map((p) => `${p.code ?? ""} ${p.name}`.trim()).join(", ") || "ninguno";
  if (divan.length !== 1 || silla.length !== 1) {
    return {
      error: `no se pudo saber cuál es el diván y cuál la silla en la ${COMPRA} (diván: ${nombres(divan)}; silla: ${nombres(silla)}; piezas que entraron: ${nombres(candidatos)})`,
    };
  }
  return { piezas: [divan[0], silla[0]] };
}

/**
 * Regla pura: que hay que hacer con la ORD-00127. No escribe nada.
 * @param {object} input
 * @param {{ id: string, code: string, status: string, devolucionesAbiertas: number, items: Array<{ id: string,
 *   quoteItemId: string | null, productId: string, quantity: number, unitPrice: number, fulfillmentMode: string,
 *   confirmedAt: Date | null, purchaseCost: number | null, stockCostSource: string | null, notes: string | null,
 *   quoteNotes: string | null }> }} input.orden
 * @param {string} input.comboId Id del CMB001.
 * @param {Array<{ id: string, code: string | null, name: string, costoCatalogo: number }>} input.piezas Divan y silla.
 * @param {Array<{ id: string, estado: string, color: string | null, saleOrderId: string | null }>} input.unidades
 *   Unidades del lote, en orden de creacion.
 * @param {Map<string, number>} input.salidas Unidades que ya salieron con "Salida por orden ORD-00127", por producto.
 */
export function planearOrden127({ orden, comboId, piezas, unidades, salidas }) {
  const error = (motivo) => ({ estado: "error", motivo });
  if (orden.status === "CANCELLED") return error(`la ${orden.code} está cancelada`);
  if (orden.devolucionesAbiertas > 0) return error(`la ${orden.code} tiene una devolución abierta`);

  const ligadas = unidades.filter((u) => u.saleOrderId === orden.id);
  if (ligadas.length > 1) return error(`la ${orden.code} tiene ${ligadas.length} unidades del lote vendidas`);
  const lineasCombo = orden.items.filter((i) => i.productId === comboId);
  const idsPiezas = new Set(piezas.map((p) => p.id));
  const lineasPieza = orden.items.filter((i) => idsPiezas.has(i.productId));

  if (lineasCombo.length === 0) {
    const corregida =
      ligadas.length === 1 &&
      ligadas[0].estado === "VENDIDA" &&
      piezas.every((p) => lineasPieza.some((i) => i.productId === p.id && i.stockCostSource === COMPRA));
    if (corregida) return { estado: "nada", unidad: { id: ligadas[0].id, estadoAntes: ligadas[0].estado, color: ligadas[0].color }, lineas: [], movimientos: [] };
    return error(`la ${orden.code} no tiene la línea ${COMBO}`);
  }
  if (lineasCombo.length > 1) return error(`la ${orden.code} tiene ${lineasCombo.length} líneas ${COMBO}`);
  const combo = lineasCombo[0];
  if (combo.quantity !== 1) return error(`la línea ${COMBO} lleva ${combo.quantity} unidades (el script solo corrige 1)`);
  if (combo.confirmedAt !== null) return error(`la línea ${COMBO} ya está confirmada; revísala a mano`);
  if (lineasPieza.length > 0) return error(`la ${orden.code} ya tiene una línea del diván o la silla; revísala a mano`);

  const precios = repartir(combo.unitPrice, piezas.map((p) => p.costoCatalogo));
  const costos = repartir(COSTO_LOTE, piezas.map((p) => p.costoCatalogo));
  if (!precios || !costos) return error("las piezas no tienen costo de catálogo para repartir el precio");

  const unidad = ligadas[0] ?? unidades.find((u) => u.estado === "EN_INVENTARIO");
  if (!unidad) return error(`no hay una unidad del lote ${COMPRA} en inventario`);

  // La primera pieza se queda con la linea del combo (y lo que ya cuelgue de ella); las demas son lineas nuevas.
  const lineas = piezas.map((p, index) => ({
    itemId: index === 0 ? combo.id : null,
    quoteItemId: index === 0 ? combo.quoteItemId : null,
    productId: p.id,
    nombre: `${p.code ?? ""} ${p.name}`.trim(),
    quantity: 1,
    unitPrice: precios[index],
    lineTotal: precios[index],
    purchaseCost: costos[index],
    stockCostSource: COMPRA,
    fulfillmentMode: "STOCK",
    notes: combo.notes,
    quoteNotes: combo.quoteNotes,
  }));
  const movimientos = piezas
    .filter((p) => (salidas.get(p.id) ?? 0) < 1)
    .map((p) => ({ productId: p.id, type: "OUT", change: -1, purchaseCode: null, note: `${PREFIJO_SALIDA}${orden.code}` }));

  return {
    estado: "listo",
    lineaCombo: { id: combo.id, unitPrice: combo.unitPrice, purchaseCost: combo.purchaseCost, color: colorDeLinea(combo.notes) || leerMeta(combo.quoteNotes).color || "" },
    lineas,
    movimientos,
    unidad: { id: unidad.id, estadoAntes: unidad.estado, color: unidad.color, colorDespues: COLOR },
    precioAntes: combo.unitPrice,
    precioDespues: round2(precios.reduce((s, p) => s + p, 0)),
    costoDespues: round2(costos.reduce((s, c) => s + c, 0)),
  };
}

/** Lineas que se imprimen para el plan. */
export function lineasDelPlan(plan) {
  if (plan.estado === "error") return [`${ORDEN} (${VENTA}): NO SE TOCA — ${plan.motivo}.`];
  if (plan.estado === "nada") return [`${ORDEN} (${VENTA}): Nada que cambiar: ya está corregida (unidad ${plan.unidad.id}).`];
  const salida = [`${ORDEN} (${VENTA}): la línea ${COMBO} (${money(plan.precioAntes)}${plan.lineaCombo.color ? ` · ${plan.lineaCombo.color}` : ""}) pasa a:`];
  for (const l of plan.lineas) salida.push(`  - ${l.nombre} x${l.quantity}: precio ${money(l.unitPrice)} · costo ${money(l.purchaseCost)} (${l.stockCostSource})`);
  salida.push(`  Precio total ${money(plan.precioAntes)} → ${money(plan.precioDespues)} · costo ${money(plan.costoDespues)}`);
  for (const m of plan.movimientos) salida.push(`  Inventario: OUT ${m.change} — ${m.note}`);
  if (plan.movimientos.length === 0) salida.push("  Inventario: las salidas ya existen; no se repiten.");
  const u = plan.unidad;
  salida.push(`  Unidad del lote ${COMPRA}: ${u.id} (${u.estadoAntes}${u.color ? ` · ${u.color}` : ""}) → VENDIDA en ${ORDEN} · ${u.colorDespues}`);
  salida.push("  Sin cargo nuevo a la proveedora.");
  return salida;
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
    const compraRow = await prisma.order.findUnique({
      where: { code: COMPRA },
      select: { id: true, type: true, purchaseCode: true, supplierId: true, items: { select: { productId: true } } },
    });
    if (!compraRow || compraRow.type !== "PURCHASE" || !compraRow.purchaseCode) throw new Error(`La ${COMPRA} no existe o no es una compra con código. No se tocó nada.`);
    const comboRow = await prisma.product.findFirst({ where: { code: COMBO }, select: { id: true, name: true } });
    if (!comboRow) throw new Error(`No existe el producto ${COMBO}. No se tocó nada.`);

    // Piezas: lo que entro con el codigo de la compra y es de la compra (sus lineas o las piezas del combo del lote).
    const entradas = await prisma.inventoryMovement.groupBy({ by: ["productId"], where: { type: "IN", purchaseCode: compraRow.purchaseCode } });
    const combosLote = await prisma.compraUnidad.groupBy({ by: ["productId"], where: { orderId: compraRow.id } });
    if (combosLote.length !== 1) throw new Error(`La ${COMPRA} tiene ${combosLote.length} productos en lote (se esperaba 1 combo). No se tocó nada.`);
    const componentes = await prisma.productComponent.findMany({ where: { parentId: combosLote[0].productId }, select: { childId: true } });
    const deLaCompra = [...compraRow.items.map((i) => i.productId), ...componentes.map((c) => c.childId)];
    const productos = await prisma.product.findMany({
      where: { id: { in: [...new Set([...entradas.map((e) => e.productId), ...deLaCompra])] } },
      select: { id: true, code: true, name: true, baseCost: true },
    });
    const detectadas = detectarPiezas({ entradas: entradas.map((e) => e.productId), deLaCompra, productos });
    if (detectadas.error) throw new Error(`${detectadas.error}. No se tocó nada.`);
    const piezas = detectadas.piezas.map((p) => ({ id: p.id, code: p.code, name: p.name, costoCatalogo: Number(p.baseCost) }));
    console.log(`Piezas del lote ${COMPRA} (${compraRow.purchaseCode}): ${piezas.map((p) => `${p.code} ${p.name} (catálogo ${money(p.costoCatalogo)})`).join(" + ")}`);

    // Proveedora del lote (la de la compra o la unica de sus cargos) para imprimir su saldo.
    const cargosCompra = await prisma.supplierLedgerEntry.findMany({ where: { orderId: compraRow.id, type: "CHARGE" }, select: { supplierId: true } });
    const proveedoras = [...new Set(cargosCompra.map((c) => c.supplierId))];
    const proveedoraId = compraRow.supplierId ?? (proveedoras.length === 1 ? proveedoras[0] : null);
    const saldoProveedora = async (db) => {
      if (!proveedoraId) return null;
      const rows = await db.supplierLedgerEntry.groupBy({ by: ["type"], where: { supplierId: proveedoraId }, _sum: { amount: true } });
      const de = (t) => Number(rows.find((r) => r.type === t)?._sum.amount ?? 0);
      return round2(de("CHARGE") - de("PAYMENT"));
    };
    const stockDe = async (db) => {
      const rows = await db.inventoryMovement.groupBy({ by: ["productId"], where: { productId: { in: piezas.map((p) => p.id) } }, _sum: { change: true } });
      return piezas.map((p) => `${p.code} ${rows.find((r) => r.productId === p.id)?._sum.change ?? 0}`).join(" · ");
    };

    const cargar = async (db) => {
      const row = await db.order.findUnique({
        where: { code: ORDEN },
        select: {
          id: true,
          code: true,
          type: true,
          status: true,
          quoteId: true,
          sale: { select: { code: true } },
          returns: { select: { closedAt: true, annulledAt: true } },
          items: {
            orderBy: { createdAt: "asc" },
            select: {
              id: true, quoteItemId: true, productId: true, quantity: true, unitPrice: true, fulfillmentMode: true, confirmedAt: true,
              purchaseCost: true, stockCostSource: true, notes: true, product: { select: { code: true } },
              quoteItem: { select: { notes: true, supplierId: true } },
            },
          },
        },
      });
      if (!row) throw new Error(`No existe la ${ORDEN}. No se tocó nada.`);
      if (row.type !== "SALE" || row.sale?.code !== VENTA) throw new Error(`La ${ORDEN} no es la venta ${VENTA}. No se tocó nada.`);
      const unidades = await db.compraUnidad.findMany({
        where: { orderId: compraRow.id },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { id: true, estado: true, color: true, saleOrderId: true },
      });
      const salidasRows = await db.inventoryMovement.groupBy({ by: ["productId"], where: { type: "OUT", note: `${PREFIJO_SALIDA}${ORDEN}` }, _sum: { change: true } });
      const orden = {
        id: row.id,
        code: row.code,
        status: row.status,
        devolucionesAbiertas: row.returns.filter((r) => r.closedAt === null && r.annulledAt === null).length,
        items: row.items.map((i) => ({
          id: i.id,
          quoteItemId: i.quoteItemId,
          productId: i.productId,
          quantity: i.quantity,
          unitPrice: Number(i.unitPrice),
          fulfillmentMode: i.fulfillmentMode,
          confirmedAt: i.confirmedAt,
          purchaseCost: i.purchaseCost === null ? null : Number(i.purchaseCost),
          stockCostSource: i.stockCostSource,
          notes: i.notes,
          quoteNotes: i.quoteItem?.notes ?? null,
        })),
      };
      const plan = planearOrden127({ orden, comboId: comboRow.id, piezas, unidades, salidas: new Map(salidasRows.map((s) => [s.productId, -(s._sum.change ?? 0)])) });
      return { row, plan };
    };
    const imprimirOrden = (titulo, row) => {
      console.log(titulo);
      for (const i of row.items) {
        console.log(`  - ${i.product.code} x${i.quantity}: precio ${money(Number(i.unitPrice))} · costo ${i.purchaseCost === null ? "sin costo" : money(Number(i.purchaseCost))} (${i.stockCostSource ?? "sin origen"})${i.confirmedAt ? " · cubierta" : ""}`);
      }
    };

    const antes = await cargar(prisma);
    imprimirOrden(`${ORDEN} ANTES:`, antes.row);
    console.log(`Stock antes: ${await stockDe(prisma)}`);
    const saldoAntes = await saldoProveedora(prisma);
    console.log(`Saldo de la proveedora (cargos − abonos): ${saldoAntes === null ? "sin dato" : money(saldoAntes)}`);
    for (const linea of lineasDelPlan(antes.plan)) console.log(linea);

    if (!aplicar) {
      console.log("\nSIMULACIÓN: no se escribió nada. Usa --aplicar --tarjeta T-xxx para escribir.");
      return;
    }
    if (antes.plan.estado !== "listo") {
      console.log("\nNada que cambiar.");
      if (antes.plan.estado === "error") process.exitCode = 1;
      return;
    }
    const actor = await prisma.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true } });
    if (!actor) throw new Error("No hay un usuario ADMIN para registrar los movimientos. No se escribió nada.");

    await prisma.$transaction(async (tx) => {
      // Candados y se vuelve a planear adentro: si algo cambio desde la simulacion, se frena.
      await tx.$queryRaw`SELECT "id" FROM "CompraUnidad" WHERE "orderId" = ${compraRow.id} FOR UPDATE`;
      await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "code" = ${ORDEN} FOR UPDATE`;
      const { row, plan } = await cargar(tx);
      if (plan.estado !== "listo") throw new Error(`Cambió desde la simulación (${plan.motivo ?? plan.estado}). No se escribió nada.`);
      const supplierId = row.items.find((i) => i.id === plan.lineaCombo.id)?.quoteItem?.supplierId ?? null;
      const ahora = new Date();

      for (const l of plan.lineas) {
        // confirmedAt: la linea queda cubierta; la confirmacion por Stock la salta y no pisa el costo.
        const datos = { productId: l.productId, quantity: l.quantity, unitPrice: l.unitPrice, lineTotal: l.lineTotal, fulfillmentMode: l.fulfillmentMode };
        const costo = { purchaseCost: l.purchaseCost, stockCostSource: l.stockCostSource, confirmedAt: ahora };
        if (l.itemId) {
          await tx.orderItem.update({ where: { id: l.itemId }, data: { ...datos, ...costo } });
          if (l.quoteItemId) await tx.quoteItem.update({ where: { id: l.quoteItemId }, data: datos });
        } else {
          const quoteItem = row.quoteId
            ? await tx.quoteItem.create({ data: { ...datos, quoteId: row.quoteId, supplierId, notes: l.quoteNotes } })
            : null;
          await tx.orderItem.create({ data: { ...datos, ...costo, orderId: row.id, quoteItemId: quoteItem?.id ?? null, notes: l.notes } });
        }
      }
      for (const m of plan.movimientos) {
        await tx.inventoryMovement.create({ data: { productId: m.productId, type: m.type, change: m.change, note: m.note, purchaseCode: m.purchaseCode, createdById: actor.id } });
      }
      await tx.compraUnidad.update({ where: { id: plan.unidad.id }, data: { estado: "VENDIDA", saleOrderId: row.id, color: COLOR } });
      await firmar(tx, {
        script: "corregir-ord-127-combos",
        tarjeta,
        entityCode: ORDEN,
        resumen: `Corrigió ${ORDEN} (${VENTA}): ${COMBO} pasa a ${plan.lineas.map((l) => l.nombre).join(" + ")} del lote ${COMPRA} (unidad ${plan.unidad.id}); precio ${money(plan.precioAntes)} igual; costo ${money(plan.costoDespues)}; sin cargo a la proveedora`,
        after: { unidad: plan.unidad, lineas: plan.lineas, movimientos: plan.movimientos },
      });
    });

    const despues = await cargar(prisma);
    imprimirOrden(`\n${ORDEN} DESPUÉS:`, despues.row);
    console.log(`Stock después: ${await stockDe(prisma)}`);
    const saldoDespues = await saldoProveedora(prisma);
    console.log(`Saldo de la proveedora: ${saldoAntes === null ? "sin dato" : money(saldoAntes)} → ${saldoDespues === null ? "sin dato" : money(saldoDespues)}${saldoAntes === saldoDespues ? " (igual)" : " — OJO: CAMBIÓ"}`);
    console.log(`\nListo: ${ORDEN} corregida.`);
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
