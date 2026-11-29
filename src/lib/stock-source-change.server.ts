// «Sale de: COM-12» en Editar orden: lectura (compras por producto, vista previa) y escritura (solo el costo
// de la pieza). Reglas puras en stock-source-change.ts. No toca deuda, inventario, venta ni abonos.
import "server-only";
import type { Prisma } from "@prisma/client";
import { displayCode, stripCodeZeros } from "@/lib/code-display";
import { colombiaMonthKey } from "@/lib/colombia-time";
import { computeItemUnitCost } from "@/lib/order-item-cost";
import { costoEnCompra, TASA_COMISION, vistaCompraStock, type VistaCompraStock } from "@/lib/stock-source-change";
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
  const item = await db.orderItem.findUnique({
    where: { id: orderItemId },
    select: {
      id: true,
      productId: true,
      fulfillmentMode: true,
      confirmedAt: true,
      stockCostSource: true,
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
  if (!item) return { error: "Producto no encontrado." };
  const { order } = item;
  const sale = order.sale;
  if (order.type !== "SALE" || !sale) return { error: "Solo se cambia en una orden de venta." };
  if (order.status === "CANCELLED" || sale.status === "CANCELLED") return { error: "La venta está cancelada." };
  if (item.fulfillmentMode !== "STOCK" || !item.confirmedAt) return { error: "Este producto no ha salido de stock." };

  const compra = (await comprasPorProducto(db, [item.productId]))[item.productId]?.find((c) => c.id === compraId);
  if (!compra) return { error: "Esa compra no trae este producto." };
  if (item.stockCostSource === compra.code) return { error: "Ya sale de esa compra." };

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
  const fijas = vendedor ? await loadFixedCommissionRates()(mes, anio) : {};
  const tasa = vendedor ? (fijas[vendedor.id] ?? TASA_COMISION) : 0;

  return {
    orderId: order.id,
    orderCode: order.code,
    itemId: item.id,
    producto: item.product.name,
    origenAntes: item.stockCostSource ? stripCodeZeros(item.stockCostSource) : "sin dato",
    compra,
    vendedora: vendedor ? vendedor.name || vendedor.email : null,
    cuenta,
    vista: vistaCompraStock({
      valorVenta: Number(sale.total),
      fletes: sale.shippingCosts.reduce((s, f) => s + Number(f.amount), 0),
      lineas,
      itemId: item.id,
      costoNuevo: compra.costo,
      tasa,
    }),
  };
}

/** Escribe el plan: solo el costo y el origen de la pieza, más la nota en la orden. Devuelve el texto de la nota. */
export async function aplicarCompraStock(tx: Db, plan: PlanCompraStock, actorId: string, motivo: string): Promise<string> {
  await tx.orderItem.update({
    where: { id: plan.itemId },
    data: { purchaseCost: plan.compra.costo, stockCostSource: plan.compra.code },
  });
  const pesos = (v: number) => `$${Math.round(v).toLocaleString("es-CO")}`;
  const { vista } = plan;
  const text = `Cambió de qué compra sale ${plan.producto}: ${stripCodeZeros(plan.origenAntes)} ${pesos(vista.costoPiezaAntes)} → ${
    plan.compra.etiqueta.split(" · ")[0]
  } ${pesos(vista.costoPiezaDespues)}. Motivo: ${motivo}. Costo de productos: ${pesos(vista.costoVentaAntes)} → ${pesos(
    vista.costoVentaDespues,
  )}. Deuda e inventario sin cambio.`;
  await tx.orderNote.create({ data: { orderId: plan.orderId, text: text.slice(0, 1000), createdById: actorId } });
  return text;
}
