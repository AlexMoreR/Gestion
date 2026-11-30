// «Sale de: COM-12» y «Cambiar pieza» en Editar orden: lectura (compras por producto, piezas del combo, vista
// previa) y escritura. Reglas puras en stock-source-change.ts. Ninguno toca deuda con la proveedora, venta ni abonos;
// «Sale de» tampoco toca el inventario y «Cambiar pieza» solo devuelve la pieza vieja y saca la nueva.
import "server-only";
import type { Prisma } from "@prisma/client";
import { displayCode, stripCodeZeros } from "@/lib/code-display";
import { lineaFuente } from "@/lib/color-change";
import { colombiaMonthKey } from "@/lib/colombia-time";
import { computeItemUnitCost } from "@/lib/order-item-cost";
import { faltaStock } from "@/lib/order-item-mode-change";
import { parseQuoteItemMeta } from "@/lib/quote-item-meta";
import { costoEnCompra, piezasDelPuesto, TASA_COMISION, vistaCompraStock, type VistaCompraStock } from "@/lib/stock-source-change";
import { loadFixedCommissionRates } from "@/modules/nomina/infrastructure/prisma-nomina-repository";

type Db = Prisma.TransactionClient;

export type CompraDeProducto = { id: string; code: string; corto: string; etiqueta: string; costo: number };

/** Compras (no anuladas) que traen cada producto, la más nueva primero, con su costo por unidad. */
export async function comprasPorProducto(db: Db, productIds: string[]): Promise<Record<string, CompraDeProducto[]>> {
  const ids = [...new Set(productIds)];
  if (ids.length === 0) return {};
  const compras = await db.order.findMany({
    where: { type: "PURCHASE", status: { not: "CANCELLED" }, items: { some: { productId: { in: ids }, purchaseCost: { not: null } } } },
    orderBy: { createdAt: "desc" },
    take: 60,
    select: {
      id: true,
      code: true,
      purchaseCode: true,
      createdAt: true,
      items: {
        where: { productId: { in: ids } },
        select: { productId: true, quantity: true, purchaseCost: true, confirmedSupplier: { select: { name: true, displayName: true } } },
      },
    },
  });
  const porProducto: Record<string, CompraDeProducto[]> = {};
  for (const compra of compras) {
    const fecha = compra.createdAt.toLocaleDateString("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "short" });
    for (const productId of ids) {
      const lineas = compra.items.filter((l) => l.productId === productId);
      const costo = costoEnCompra(lineas.map((l) => ({ quantity: l.quantity, purchaseCost: l.purchaseCost === null ? null : Number(l.purchaseCost) })));
      if (costo === null) continue;
      const prov = lineas.find((l) => l.confirmedSupplier)?.confirmedSupplier;
      const nombre = compra.purchaseCode ? `${displayCode(compra.purchaseCode)} (${displayCode(compra.code)})` : displayCode(compra.code);
      const etiqueta = `${nombre} · ${fecha}${prov ? ` · ${prov.displayName || prov.name}` : ""} · $${Math.round(costo).toLocaleString("es-CO")}`;
      (porProducto[productId] ??= []).push({ id: compra.id, code: compra.code, corto: displayCode(compra.purchaseCode ?? compra.code), etiqueta, costo });
    }
  }
  return porProducto;
}

/**
 * La pieza con su venta, el costo de cada línea de la orden y la tasa de comisión de la vendedora. Por defecto exige
 * que haya salido de stock; «Editar costos» (fabricación) la usa con soloStock = false para la ganancia y la comisión.
 */
export async function cargarPieza(db: Db, orderItemId: string, soloStock = true) {
  const item = await db.orderItem.findUnique({
    where: { id: orderItemId },
    select: {
      id: true,
      productId: true,
      quantity: true,
      quoteItemId: true,
      notes: true,
      fulfillmentMode: true,
      confirmedAt: true,
      purchaseCost: true,
      stockCostSource: true,
      _count: { select: { returnItems: true } },
      product: { select: { name: true } },
      order: {
        select: {
          id: true,
          code: true,
          type: true,
          status: true,
          completedAt: true,
          sale: {
            select: {
              status: true,
              total: true,
              paymentMethod: true,
              quoteId: true,
              shippingCosts: { select: { amount: true } },
              quote: { select: { createdBy: { select: { id: true, name: true, email: true } } } },
            },
          },
          items: {
            select: {
              id: true,
              quantity: true,
              purchaseCost: true,
              fulfillmentMode: true,
              product: { select: { baseCost: true, additionalCost: true, suppliers: { select: { supplierCost: true, isPreferred: true } } } },
            },
          },
        },
      },
    },
  });
  if (!item) return { error: "Producto no encontrado." } as const;
  const { order } = item;
  const sale = order.sale;
  if (order.type !== "SALE" || !sale) return { error: "Solo se cambia en una orden de venta." } as const;
  if (order.status === "CANCELLED" || sale.status === "CANCELLED") return { error: "La venta está cancelada." } as const;
  if (soloStock && (item.fulfillmentMode !== "STOCK" || !item.confirmedAt)) return { error: "Este producto no ha salido de stock." } as const;

  const lineas = order.items.map((o) => {
    const pref = o.product.suppliers.find((s) => s.isPreferred) ?? o.product.suppliers[0];
    return {
      id: o.id,
      cantidad: o.quantity,
      costoUnitario: computeItemUnitCost({
        purchaseCost: o.purchaseCost === null ? null : Number(o.purchaseCost),
        fulfillmentMode: o.fulfillmentMode,
        baseCost: Number(o.product.baseCost),
        additionalCost: Number(o.product.additionalCost ?? 0),
        preferredSupplierCost: pref?.supplierCost == null ? null : Number(pref.supplierCost),
      }),
    };
  });
  // Pagada (contraentrega: entregada) = ya cuenta en Balances; el mes decide la comisión fija pactada.
  const cuenta = sale.status === "INVOICED" && (sale.paymentMethod !== "CONTRAENTREGA" || order.status === "COMPLETED");
  const vendedor = sale.quote.createdBy;
  const [anio, mes] = colombiaMonthKey(order.completedAt ?? new Date()).split("-").map(Number);
  const fijas = await loadFixedCommissionRates()(mes, anio);
  const tasa = fijas[vendedor.id] ?? TASA_COMISION;
  const vista = (costoNuevo: number) =>
    vistaCompraStock({
      valorVenta: Number(sale.total),
      fletes: sale.shippingCosts.reduce((s, f) => s + Number(f.amount), 0),
      lineas,
      itemId: item.id,
      costoNuevo,
      tasa,
    });
  return { item, order, sale, cuenta, vendedora: vendedor.name || vendedor.email, vista } as const;
}

const pesos = (v: number) => `$${Math.round(v).toLocaleString("es-CO")}`;

// ── «Sale de: COM-12» ─────────────────────────────────────────────────────────────────────────────

export type PlanCompraStock = {
  orderId: string;
  orderCode: string;
  itemId: string;
  producto: string;
  origenAntes: string;
  compra: CompraDeProducto;
  vendedora: string | null;
  /** La venta ya cuenta en Balances (y en comisiones). */
  cuenta: boolean;
  vista: VistaCompraStock;
};

export async function planCompraStock(db: Db, orderItemId: string, compraId: string): Promise<PlanCompraStock | { error: string }> {
  const base = await cargarPieza(db, orderItemId);
  if ("error" in base) return { error: base.error as string };
  const { item, order } = base;
  const compra = (await comprasPorProducto(db, [item.productId]))[item.productId]?.find((c) => c.id === compraId);
  if (!compra) return { error: "Esa compra no trae este producto." };
  if (item.stockCostSource === compra.code) return { error: "Ya sale de esa compra." };
  return {
    orderId: order.id,
    orderCode: order.code,
    itemId: item.id,
    producto: item.product.name,
    origenAntes: item.stockCostSource ? stripCodeZeros(item.stockCostSource) : "sin dato",
    compra,
    vendedora: base.vendedora,
    cuenta: base.cuenta,
    vista: base.vista(compra.costo),
  };
}

/** Escribe el plan: solo el costo y el origen de la pieza, más la nota en la orden. Devuelve el texto de la nota. */
export async function aplicarCompraStock(tx: Db, plan: PlanCompraStock, actorId: string, motivo: string): Promise<string> {
  await tx.orderItem.update({
    where: { id: plan.itemId },
    data: { purchaseCost: plan.compra.costo, stockCostSource: plan.compra.code },
  });
  const { vista } = plan;
  const text = `Cambió de qué compra sale ${plan.producto}: ${stripCodeZeros(plan.origenAntes)} ${pesos(vista.costoPiezaAntes)} → ${
    plan.compra.etiqueta.split(" · ")[0]
  } ${pesos(vista.costoPiezaDespues)}. Motivo: ${motivo}. Costo de productos: ${pesos(vista.costoVentaAntes)} → ${pesos(
    vista.costoVentaDespues,
  )}. Deuda e inventario sin cambio.`;
  await tx.orderNote.create({ data: { orderId: plan.orderId, text: text.slice(0, 1000), createdById: actorId } });
  return text;
}

// ── «Cambiar pieza» de un combo ───────────────────────────────────────────────────────────────────

export type PiezaOpcion = { productId: string; nombre: string; codigo: string | null; stock: number; compras: CompraDeProducto[] };
export type OpcionesPieza = { combo: string; actual: string; piezas: PiezaOpcion[] };

/** Piezas que el combo acepta en el puesto de esta pieza (sin la actual), con su stock y sus compras. */
export async function opcionesCambioPieza(db: Db, orderItemId: string): Promise<OpcionesPieza | { error: string }> {
  const base = await cargarPieza(db, orderItemId);
  if ("error" in base) return { error: base.error as string };
  const { item, sale } = base;
  const quoteItems = await db.quoteItem.findMany({
    where: { quoteId: sale.quoteId },
    select: { id: true, notes: true, productId: true, product: { select: { name: true, isBundle: true } } },
  });
  const fuente = lineaFuente(
    { id: item.id, quoteItemId: item.quoteItemId, notes: item.notes },
    quoteItems.map((q) => ({ ...q, productName: q.product.name, isBundle: q.product.isBundle })),
  );
  // El combo: la línea del combo sin desglosar, o el código guardado en la pieza (combo desglosado).
  const comboCode = parseQuoteItemMeta(fuente?.notes ?? item.notes).comboCode || parseQuoteItemMeta(item.notes).comboCode;
  const combo = fuente?.isBundle
    ? await db.product.findUnique({ where: { id: fuente.productId }, select: { id: true, name: true } })
    : comboCode
      ? await db.product.findFirst({ where: { code: comboCode, isBundle: true }, select: { id: true, name: true } })
      : null;
  if (!combo) return { error: "Este producto no es pieza de un combo." };
  const puesto = await db.productComponent.findFirst({
    where: { parentId: combo.id, OR: [{ childId: item.productId }, { alternates: { some: { productId: item.productId } } }] },
    select: { childId: true, alternates: { select: { productId: true } } },
  });
  const ids = puesto ? piezasDelPuesto(puesto, item.productId) : [];
  if (ids.length === 0) return { error: `El combo ${combo.name} no tiene otra pieza para este puesto.` };
  const [productos, stock, compras] = await Promise.all([
    db.product.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, code: true } }),
    db.inventoryMovement.groupBy({ by: ["productId"], where: { productId: { in: ids } }, _sum: { change: true } }),
    comprasPorProducto(db, ids),
  ]);
  return {
    combo: combo.name,
    actual: item.product.name,
    piezas: ids.flatMap((id) => {
      const p = productos.find((x) => x.id === id);
      if (!p) return [];
      return [{ productId: id, nombre: p.name, codigo: p.code, stock: stock.find((s) => s.productId === id)?._sum.change ?? 0, compras: compras[id] ?? [] }];
    }),
  };
}

export type PlanCambioPieza = {
  orderId: string;
  orderCode: string;
  itemId: string;
  quoteItemId: string | null;
  cantidad: number;
  viejo: { productId: string; nombre: string; origen: string };
  nuevo: { productId: string; nombre: string; origen: string; code: string | null };
  vendedora: string | null;
  cuenta: boolean;
  vista: VistaCompraStock;
  inventario: { nombre: string; antes: number; despues: number }[];
};

export async function planCambioPieza(
  db: Db,
  input: { orderItemId: string; productId: string; compraId: string },
): Promise<PlanCambioPieza | { error: string }> {
  const opciones = await opcionesCambioPieza(db, input.orderItemId);
  if ("error" in opciones) return opciones;
  const pieza = opciones.piezas.find((p) => p.productId === input.productId);
  if (!pieza) return { error: "Escoge una pieza que el combo acepte." };
  const compra = pieza.compras.find((c) => c.id === input.compraId);
  if (!compra) return { error: "Escoge la compra de donde sale la pieza nueva." };
  const base = await cargarPieza(db, input.orderItemId);
  if ("error" in base) return { error: base.error as string };
  const { item, order } = base;
  if (item._count.returnItems > 0) return { error: "Esta pieza tiene una devolución registrada: no se cambia." };
  const falta = faltaStock([{ productId: pieza.productId, nombre: pieza.nombre, cantidad: item.quantity, stock: pieza.stock }]);
  if (falta) return { error: falta };
  const stockViejo = await db.inventoryMovement.aggregate({ where: { productId: item.productId }, _sum: { change: true } });
  const antesViejo = stockViejo._sum.change ?? 0;
  return {
    orderId: order.id,
    orderCode: order.code,
    itemId: item.id,
    quoteItemId: item.quoteItemId,
    cantidad: item.quantity,
    viejo: { productId: item.productId, nombre: item.product.name, origen: item.stockCostSource ? stripCodeZeros(item.stockCostSource) : "sin dato" },
    nuevo: { productId: pieza.productId, nombre: pieza.nombre, origen: compra.corto, code: compra.code },
    vendedora: base.vendedora,
    cuenta: base.cuenta,
    vista: base.vista(compra.costo),
    inventario: [
      { nombre: item.product.name, antes: antesViejo, despues: antesViejo + item.quantity },
      { nombre: pieza.nombre, antes: pieza.stock, despues: pieza.stock - item.quantity },
    ],
  };
}

/** Cambia la pieza: producto y costo de la línea (y su línea de la cotización si es suya), la vieja vuelve al inventario y sale la nueva. */
export async function aplicarCambioPieza(tx: Db, plan: PlanCambioPieza, actorId: string, motivo: string): Promise<string> {
  await tx.orderItem.update({
    where: { id: plan.itemId },
    data: { productId: plan.nuevo.productId, purchaseCost: plan.vista.costoPiezaDespues, stockCostSource: plan.nuevo.code },
  });
  // Combo desglosado: la pieza tiene su propia línea en la cotización (sin desglosar, la línea es del combo y no cambia).
  if (plan.quoteItemId) {
    const linea = await tx.quoteItem.findUnique({ where: { id: plan.quoteItemId }, select: { productId: true } });
    if (linea?.productId === plan.viejo.productId) {
      await tx.quoteItem.update({ where: { id: plan.quoteItemId }, data: { productId: plan.nuevo.productId } });
    }
  }
  await tx.inventoryMovement.create({
    data: { productId: plan.viejo.productId, type: "IN", change: plan.cantidad, note: `Vuelve al inventario: ${plan.orderCode} cambió la pieza`, createdById: actorId },
  });
  await tx.inventoryMovement.create({
    data: { productId: plan.nuevo.productId, type: "OUT", change: -plan.cantidad, note: `Salida por orden ${plan.orderCode}`, createdById: actorId },
  });
  const { vista } = plan;
  const text = `Cambió la pieza ${plan.viejo.nombre} (${plan.viejo.origen} ${pesos(vista.costoPiezaAntes)}) por ${plan.nuevo.nombre} (${
    plan.nuevo.origen
  } ${pesos(vista.costoPiezaDespues)}). Motivo: ${motivo}. Costo de productos: ${pesos(vista.costoVentaAntes)} → ${pesos(
    vista.costoVentaDespues,
  )}. Inventario: ${plan.inventario.map((x) => `${x.nombre} ${x.antes} → ${x.despues}`).join("; ")}. Precio y deuda sin cambio.`;
  await tx.orderNote.create({ data: { orderId: plan.orderId, text: text.slice(0, 1000), createdById: actorId } });
  return text;
}
