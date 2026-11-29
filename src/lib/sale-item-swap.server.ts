// «Cambiar producto» de una venta en un solo paso (nov-2026): reactiva la orden si se pidió, agrega el
// producto nuevo, cancela el viejo con el motivo y recalcula total y saldo, todo en UNA transacción (si
// algo falla no queda nada a medias). Los abonos no se tocan. Aquí viven también las versiones `…Tx` de
// «Cancelar producto» y «Reactivar» (sus acciones en orders-actions.ts las usan). No es server action.
import "server-only";
import { Prisma, type OrderStatus } from "@prisma/client";
import { syncOrderStatusAfterProduction } from "@/app/actions/orders-actions";
import { getActivityActor, logActivityTx } from "@/lib/activity-log";
import { anularVarias, bloqueoPorAbonos } from "@/lib/anulaciones";
import { displayCode } from "@/lib/code-display";
import { lineaFuente, linesToRecolor, ofsConCambioDeColor } from "@/lib/color-change";
import { estadoAlReactivar, reactivateStockNote, stockToRetake } from "@/lib/order-cancellation";
import { prisma } from "@/lib/prisma";
import { parseQuoteItemMeta, stringifyQuoteItemMeta } from "@/lib/quote-item-meta";
import { agregarLineasTx, type DatosAgregar } from "@/lib/sale-add-lines.server";
import {
  AVISO_PRODUCTO_CANCELADO,
  bloqueoCancelarProducto,
  montoACancelar,
  saldoAFavor,
} from "@/lib/sale-item-cancel";
import { saleStatusForPaid } from "@/modules/ventas/domain/sale-paid-status";

type Actor = Awaited<ReturnType<typeof getActivityActor>>;

/** Un bloqueo que se lanza dentro de la transacción para deshacer todo; su texto va a la pantalla. */
export class CancelItemBlockedError extends Error {}

export const formatCop = (valor: number) => `$${Math.round(valor).toLocaleString("es-CO")}`;

export type ResultadoCancelar =
  | { error: string }
  | {
      error: null;
      producto: string;
      monto: number;
      nuevoTotal: number;
      aFavor: number;
      proveedoras: string[];
      /** El producto era parte de un combo de varias piezas (se puede cancelar solo la pieza). */
      esCombo: boolean;
      /** AvisoColorOF creados: se mandan por WhatsApp después de guardar (dispararAvisosCambioOF). */
      avisoIds: string[];
    };

/**
 * Cancela un producto de una venta (un combo, todas sus piezas). La línea no se borra sin copia: la de la
 * cotización y la de la orden quedan en RegistroAnulado con el motivo. Si estaba confirmada, se deshace
 * sola (stock vuelve al inventario; fabricación sin recibir anula su cargo con la proveedora y su
 * producción, y la OF muestra el aviso). Baja el total de la cotización, la venta y la orden; los abonos no
 * se tocan. Con `enCambio` no bloquea por ser el único producto y no deja nota ni bitácora propias.
 * Con `soloPieza` (pieza de un combo) se cancela solo esa pieza: la línea del combo en la cotización se
 * queda, baja lo que valía la pieza (su precio en la orden) y su descripción dice "Sin …".
 */
export async function cancelarProductoTx(
  tx: Prisma.TransactionClient,
  actor: Actor,
  {
    orderId,
    orderItemId,
    motivo,
    createdById,
    enCambio = false,
    soloPieza = false,
  }: { orderId: string; orderItemId: string; motivo: string; createdById: string; enCambio?: boolean; soloPieza?: boolean },
): Promise<ResultadoCancelar> {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      code: true,
      type: true,
      status: true,
      subtotal: true,
      sale: {
        select: { id: true, code: true, status: true, quoteId: true, total: true, subtotal: true, downPaymentAmount: true },
      },
      items: {
        include: {
          product: { select: { name: true } },
          _count: { select: { photos: true, dispatchItems: true, reversals: true, returnItems: true } },
        },
      },
      manufacturingOrders: {
        select: { id: true, supplierId: true, receivedAt: true, supplier: { select: { name: true, displayName: true } } },
      },
      returns: { where: { closedAt: null, annulledAt: null }, select: { id: true } },
    },
  });
  if (!order) return { error: "Orden no encontrada." };
  const quoteItems = order.sale
    ? await tx.quoteItem.findMany({
        where: { quoteId: order.sale.quoteId },
        include: { product: { select: { name: true, isBundle: true } } },
      })
    : [];
  const lines = linesToRecolor(
    orderItemId,
    quoteItems.map((q) => ({ id: q.id, notes: q.notes, productName: q.product.name, isBundle: q.product.isBundle })),
    order.items,
  );
  const grupo = order.items.filter((o) => lines?.orderItemIds.includes(o.id));
  const lineasGrupo = quoteItems.filter((q) => lines?.quoteItemIds.includes(q.id));
  const esCombo = grupo.length > 1;
  // Solo esta pieza: la línea del combo en la cotización no se quita, se rebaja.
  const parcial = soloPieza && esCombo;
  const piezas = parcial ? grupo.filter((o) => o.id === orderItemId) : grupo;
  const lineasCotizacion = parcial ? [] : lineasGrupo;
  const lineaCombo = parcial ? (lineasGrupo.find((q) => q.product.isBundle) ?? lineasGrupo[0] ?? null) : null;
  const recibidas = new Set(order.manufacturingOrders.filter((of) => of.receivedAt).map((of) => of.supplierId));
  const bloqueo = bloqueoCancelarProducto({
    esVenta: order.type === "SALE",
    ordenEstado: order.status,
    ventaEstado: order.sale?.status ?? null,
    devolucionAbierta: order.returns.length > 0,
    piezasOrden: order.items.length,
    enCambio,
    piezas: piezas.map((o) => ({
      fulfillmentMode: o.fulfillmentMode,
      despachos: o._count.dispatchItems,
      devolucionesOReversas: o._count.reversals + o._count.returnItems,
      fotos: o._count.photos,
      supplierPaymentStatus: o.supplierPaymentStatus,
      ofRecibida: Boolean(o.confirmedSupplierId && recibidas.has(o.confirmedSupplierId)),
    })),
  });
  if (bloqueo || !order.sale) return { error: bloqueo ?? "Solo se cancelan productos de una orden de venta." };
  const sale = order.sale;
  const ids = piezas.map((o) => o.id);
  const pagosProveedora = await tx.supplierLedgerEntry.count({ where: { orderItemId: { in: ids }, type: "PAYMENT" } });
  if (pagosProveedora > 0) return { error: "Ya se le pagó a la proveedora por este producto: anula ese pago primero." };

  const meta = parseQuoteItemMeta(lineasCotizacion[0]?.notes ?? piezas[0].notes);
  const nombreCombo = parseQuoteItemMeta(lineasGrupo[0]?.notes ?? null).comboName || lineasGrupo[0]?.product.name || "combo";
  const producto = parcial
    ? `${piezas[0].product.name} (del ${nombreCombo})`
    : meta.comboName || lineasCotizacion[0]?.product.name || piezas[0].product.name;
  const monto = montoACancelar(lineasCotizacion, piezas);
  const nuevoTotal = Math.max(Math.round((Number(sale.total) - monto) * 100) / 100, 0);
  const pagado = Number(sale.downPaymentAmount);
  const anulacion = {
    motivo: `Canceló ${producto} de ${order.code}: ${motivo}`,
    usuarioId: actor.id,
    usuarioNombre: actor.name,
  };
  // OF a avisar: las de las piezas de fabricación confirmadas (antes de deshacer la confirmación).
  const ofIds = ofsConCambioDeColor(piezas, order.manufacturingOrders);

  // 1) Deshacer lo confirmado: stock vuelve al inventario; fabricación anula su producción y su cargo.
  for (const pieza of piezas) {
    if (pieza.fulfillmentMode === "STOCK") {
      if (pieza.confirmedAt) {
        await tx.inventoryMovement.create({
          data: {
            productId: pieza.productId,
            type: "IN",
            change: pieza.quantity,
            note: `Producto cancelado en ${order.code}: vuelve al inventario`,
            createdById,
          },
        });
      }
      continue;
    }
    const charges = await tx.supplierLedgerEntry.findMany({
      where: { orderItemId: pieza.id, type: "CHARGE", dispatchId: null, inventoryMovementId: null },
    });
    const settled = await tx.supplierLedgerEntry.count({
      where: { type: "PAYMENT", settlesEntryId: { in: charges.map((row) => row.id) } },
    });
    const blocked = bloqueoPorAbonos(settled);
    if (blocked) throw new CancelItemBlockedError(blocked);
    await anularVarias(tx, "ProductionJob", await tx.productionJob.findMany({ where: { orderItemId: pieza.id } }), anulacion);
    await anularVarias(tx, "SupplierLedgerEntry", charges, {
      ...anulacion,
      codigo: (row) => (row.code as string | null) ?? order.code,
    });
  }

  // 2) La línea de la orden y la de la cotización quedan copiadas con el motivo (y se quitan).
  await anularVarias(
    tx,
    "OrderItem",
    piezas.map(({ product, _count, ...fila }) => {
      void _count;
      return { ...fila, productName: product.name };
    }),
    { ...anulacion, codigo: () => order.code },
  );
  await anularVarias(
    tx,
    "QuoteItem",
    lineasCotizacion.map(({ product, ...fila }) => ({ ...fila, productName: product.name, saleCode: sale.code })),
    { ...anulacion, codigo: () => sale.code },
  );

  // Solo una pieza: la línea del combo baja lo que valía la pieza y su descripción lo dice; la copia en
  // Anulados (sin borrar la línea) es la que sale tachada en la cotización y la factura.
  if (lineaCombo) {
    const comboMeta = parseQuoteItemMeta(lineaCombo.notes);
    const nuevaLinea = Math.max(Math.round((Number(lineaCombo.lineTotal) - monto) * 100) / 100, 0);
    await tx.quoteItem.update({
      where: { id: lineaCombo.id },
      data: {
        lineTotal: new Prisma.Decimal(nuevaLinea),
        unitPrice: new Prisma.Decimal(Math.round((nuevaLinea / Math.max(lineaCombo.quantity, 1)) * 100) / 100),
        notes: stringifyQuoteItemMeta({
          ...comboMeta,
          description: `${comboMeta.description || nombreCombo} · Sin ${piezas[0].product.name} (cancelado)`.slice(0, 1000),
        }),
      },
    });
    await tx.registroAnulado.create({
      data: {
        tabla: "QuoteItem",
        registroId: lineaCombo.id,
        codigo: sale.code,
        monto,
        datos: { id: piezas[0].id, productName: producto, quantity: piezas[0].quantity, notes: null, piezaDeCombo: lineaCombo.id },
        motivo: anulacion.motivo,
        origen: "PANTALLA",
        anuladoPorId: actor.id,
      },
    });
  }

  // 3) Totales: cotización, venta y orden bajan lo que valía el producto; el estado sale de lo pagado.
  if (lineasCotizacion.length > 0 || lineaCombo) {
    await tx.quote.update({
      where: { id: sale.quoteId },
      data: { subtotal: { decrement: monto }, total: { decrement: monto } },
    });
  }
  await tx.sale.update({
    where: { id: sale.id },
    data: {
      total: new Prisma.Decimal(nuevoTotal),
      subtotal: new Prisma.Decimal(Math.max(Number(sale.subtotal) - monto, 0)),
      status: saleStatusForPaid(pagado, nuevoTotal, sale.status),
    },
  });
  await tx.order.update({
    where: { id: order.id },
    data: {
      total: new Prisma.Decimal(nuevoTotal),
      subtotal: new Prisma.Decimal(Math.max(Number(order.subtotal) - monto, 0)),
    },
  });

  // 4) Estado de la orden: sin producción vuelve a Liberada; si lo que queda ya está hecho, Lista para despacho.
  if (order.status === "IN_PRODUCTION" && (await tx.productionJob.count({ where: { orderId: order.id } })) === 0) {
    await tx.order.update({ where: { id: order.id }, data: { status: "RELEASED" } });
    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: "IN_PRODUCTION",
        toStatus: "RELEASED",
        note: `Producto cancelado: ${producto}`,
        changedById: createdById,
      },
    });
  } else {
    await syncOrderStatusAfterProduction(tx, order.id, createdById);
  }

  // 5) Aviso a la proveedora en su OF, nota de la orden y bitácora.
  const avisos =
    ofIds.length > 0
      ? await tx.avisoColorOF.createManyAndReturn({
          data: ofIds.map((manufacturingOrderId) => ({
            manufacturingOrderId,
            producto,
            colorViejo: meta.color.trim() || "sin color",
            colorNuevo: AVISO_PRODUCTO_CANCELADO,
            creadoPorId: actor.id,
          })),
          select: { id: true },
        })
      : [];
  const aFavor = saldoAFavor(pagado, nuevoTotal);
  const text = `Canceló ${producto} (${formatCop(monto)}). Motivo: ${motivo}. Total de la venta: ${formatCop(nuevoTotal)}${
    aFavor > 0 ? ` · saldo a favor de la clienta: ${formatCop(aFavor)}` : ""
  }`;
  if (!enCambio) {
    await tx.orderNote.create({ data: { orderId: order.id, text, createdById: actor.id } });
    await logActivityTx(tx, actor, {
      action: "UPDATE",
      entityType: "ORDER",
      entityId: order.id,
      entityCode: order.code,
      summary: `${text} (${sale.code})`,
      before: {
        ventaTotal: Number(sale.total),
        ventaEstado: sale.status,
        orderItemIds: ids,
        quoteItemIds: lineasCotizacion.map((q) => q.id),
      },
      after: { ventaTotal: nuevoTotal, monto, motivo: motivo, avisoOFs: ofIds },
    });
  }
  const proveedoras = order.manufacturingOrders
    .filter((of) => ofIds.includes(of.id))
    .map((of) => of.supplier.displayName || of.supplier.name);
  return { error: null, producto, monto, nuevoTotal, aFavor, proveedoras, esCombo, avisoIds: avisos.map((aviso) => aviso.id) };
}

/**
 * Reactiva una orden de venta cancelada: vuelve al estado de antes de la última cancelación y saca otra vez
 * del stock lo que la cancelación repuso. No toca la venta, los abonos ni Balances.
 */
export type VistaCancelar = {
  producto: string;
  totalAntes: number;
  totalDespues: number;
  pagado: number;
  saldoAntes: number;
  saldoDespues: number;
  aFavor: number;
  esCombo: boolean;
  proveedoras: { nombre: string; deudaAntes: number; deudaDespues: number }[];
  inventario: { nombre: string; antes: number; despues: number }[];
};

/** Lleva la vista previa fuera de la transacción: al lanzarla, Prisma deshace todo lo escrito. */
class VistaPrevia extends Error {
  constructor(readonly resultado: VistaCancelar | { error: string }) {
    super("vista previa");
  }
}

async function fotoDeLaOrden(tx: Prisma.TransactionClient, orderId: string, productIds: string[], supplierIds: string[]) {
  const [order, deudas, stock] = await Promise.all([
    tx.order.findUnique({ where: { id: orderId }, select: { sale: { select: { total: true, downPaymentAmount: true } } } }),
    tx.supplierLedgerEntry.groupBy({ by: ["supplierId", "type"], where: { supplierId: { in: supplierIds } }, _sum: { amount: true } }),
    tx.inventoryMovement.groupBy({ by: ["productId"], where: { productId: { in: productIds } }, _sum: { change: true } }),
  ]);
  const deuda = (sid: string) =>
    deudas.filter((d) => d.supplierId === sid).reduce((s, d) => s + (d.type === "CHARGE" ? 1 : -1) * Number(d._sum.amount ?? 0), 0);
  return {
    total: Number(order?.sale?.total ?? 0),
    pagado: Number(order?.sale?.downPaymentAmount ?? 0),
    deuda: new Map(supplierIds.map((sid) => [sid, deuda(sid)])),
    stock: new Map(productIds.map((pid) => [pid, stock.find((x) => x.productId === pid)?._sum.change ?? 0])),
  };
}

/**
 * Antes y después de «Cancelar producto» sin guardar nada: corre la misma cancelarProductoTx dentro de una
 * transacción, toma la foto y la deshace. Así la vista previa no puede diferir de lo que se guardaría.
 */
export async function previsualizarCancelacion(
  actor: Actor,
  input: { orderId: string; orderItemId: string; createdById: string; soloPieza?: boolean },
): Promise<VistaCancelar | { error: string }> {
  try {
    await prisma.$transaction(async (tx) => {
      const items = await tx.orderItem.findMany({ where: { orderId: input.orderId }, select: { productId: true, product: { select: { name: true } } } });
      const cargos = await tx.supplierLedgerEntry.findMany({
        where: { orderId: input.orderId },
        select: { supplierId: true, supplier: { select: { name: true, displayName: true } } },
        distinct: ["supplierId"],
      });
      const productIds = [...new Set(items.map((i) => i.productId))];
      const supplierIds = cargos.map((c) => c.supplierId);
      const antes = await fotoDeLaOrden(tx, input.orderId, productIds, supplierIds);
      const r = await cancelarProductoTx(tx, actor, { ...input, motivo: "vista previa" });
      if (r.error !== null) throw new VistaPrevia({ error: r.error });
      const despues = await fotoDeLaOrden(tx, input.orderId, productIds, supplierIds);
      throw new VistaPrevia({
        producto: r.producto,
        totalAntes: antes.total,
        totalDespues: despues.total,
        pagado: antes.pagado,
        saldoAntes: Math.max(antes.total - antes.pagado, 0),
        saldoDespues: Math.max(despues.total - despues.pagado, 0),
        aFavor: r.aFavor,
        esCombo: r.esCombo,
        proveedoras: cargos
          .map((c) => ({ nombre: c.supplier.displayName || c.supplier.name, deudaAntes: antes.deuda.get(c.supplierId) ?? 0, deudaDespues: despues.deuda.get(c.supplierId) ?? 0 }))
          .filter((p) => p.deudaAntes !== p.deudaDespues),
        inventario: productIds
          .map((pid) => ({ nombre: items.find((i) => i.productId === pid)!.product.name, antes: antes.stock.get(pid) ?? 0, despues: despues.stock.get(pid) ?? 0 }))
          .filter((x) => x.antes !== x.despues),
      });
    });
  } catch (error) {
    if (error instanceof VistaPrevia) return error.resultado;
    if (error instanceof CancelItemBlockedError) return { error: error.message };
    throw error;
  }
  return { error: "No se pudo calcular la vista previa." };
}

export async function reactivarOrdenTx(
  tx: Prisma.TransactionClient,
  actor: Actor,
  { orderId, motivo, changedById }: { orderId: string; motivo: string; changedById: string },
): Promise<{ error: string } | { error: null; toStatus: OrderStatus; retaken: Map<string, number> }> {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      type: true,
      status: true,
      code: true,
      sale: { select: { status: true } },
      history: { select: { fromStatus: true, toStatus: true, createdAt: true } },
    },
  });
  if (!order) return { error: "Orden no encontrada" };
  if (order.type !== "SALE" || order.status !== "CANCELLED") {
    return { error: "Solo se reactiva una orden de venta cancelada." };
  }
  if (!order.sale || order.sale.status === "CANCELLED") {
    return { error: "La venta está cancelada: la orden no se puede reactivar." };
  }

  const toStatus = estadoAlReactivar(order.history) as OrderStatus;
  const retakeNotes = [`Reversa por cancelacion de orden ${order.code}`, reactivateStockNote(order.code)];

  // El estado se cambia solo si sigue CANCELLED: dos clics a la vez no sacan el stock dos veces.
  const updated = await tx.order.updateMany({
    where: { id: order.id, status: "CANCELLED" },
    data: { status: toStatus },
  });
  if (updated.count === 0) return { error: "La orden ya no está cancelada." };

  await tx.orderStatusHistory.create({
    data: { orderId: order.id, fromStatus: "CANCELLED", toStatus, note: `Reactivada. Motivo: ${motivo}`, changedById },
  });

  const movements = await tx.inventoryMovement.findMany({
    where: { note: { in: retakeNotes } },
    select: { productId: true, change: true, note: true },
  });
  const retaken = stockToRetake(movements, order.code);
  if (retaken.size > 0) {
    await tx.inventoryMovement.createMany({
      data: Array.from(retaken.entries()).map(([productId, quantity]) => ({
        productId,
        type: "OUT" as const,
        change: -quantity,
        note: reactivateStockNote(order.code),
        createdById: changedById,
      })),
    });
  }

  await logActivityTx(tx, actor, {
    action: "UPDATE",
    entityType: "ORDER",
    entityId: order.id,
    entityCode: order.code,
    summary: `Reactivó la orden ${order.code}. Motivo: ${motivo}`,
    before: { status: "CANCELLED" },
    after: { status: toStatus, motivo, stockSacado: Object.fromEntries(retaken) },
  });
  return { error: null, toStatus, retaken };
}

/** OF (sin recibir o recibidas) con la proveedora donde ya está el producto (un combo, sus piezas). */
export async function ofsDelProducto(orderItemId: string): Promise<{ code: string; proveedora: string }[]> {
  const item = await prisma.orderItem.findUnique({
    where: { id: orderItemId },
    select: {
      order: {
        select: {
          items: { include: { product: { select: { name: true } } } },
          sale: { select: { quoteId: true } },
          manufacturingOrders: { select: { id: true, code: true, supplierId: true, supplier: { select: { name: true, displayName: true } } } },
        },
      },
    },
  });
  if (!item) return [];
  const order = item.order;
  const quoteItems = order.sale
    ? await prisma.quoteItem.findMany({ where: { quoteId: order.sale.quoteId }, include: { product: { select: { name: true, isBundle: true } } } })
    : [];
  const lines = linesToRecolor(
    orderItemId,
    quoteItems.map((q) => ({ id: q.id, notes: q.notes, productName: q.product.name, isBundle: q.product.isBundle })),
    order.items,
  );
  const piezas = order.items.filter((o) => lines?.orderItemIds.includes(o.id));
  const ids = ofsConCambioDeColor(piezas, order.manufacturingOrders);
  return order.manufacturingOrders
    .filter((of) => ids.includes(of.id))
    .map((of) => ({ code: of.code, proveedora: of.supplier.displayName || of.supplier.name }));
}

/**
 * Los tres pasos en orden y en una sola transacción. Devuelve el mensaje para la pantalla; un bloqueo
 * (orden entregada, producto despachado, OF recibida...) deshace todo y sale como CancelItemBlockedError.
 */
export async function cambiarProductoDeVenta(input: {
  agregar: Omit<DatosAgregar, "sale">;
  saleId: string;
  orderItemId: string;
  motivo: string;
  reactivar: boolean;
  createdById: string;
}): Promise<{ mensaje: string; avisoIds: string[] }> {
  const actor = await getActivityActor();
  return prisma.$transaction(async (tx) => {
    const item = await tx.orderItem.findUnique({
      where: { id: input.orderItemId },
      select: { order: { select: { id: true, code: true, status: true, saleId: true } } },
    });
    const order = item?.order;
    if (!order || order.saleId !== input.saleId) throw new CancelItemBlockedError("Ese producto no es de esta venta.");

    // 1) Reactivar la orden, si estaba cancelada (sin la casilla no se llega aquí: lo revisa faltaEnCambio).
    if (order.status === "CANCELLED") {
      if (!input.reactivar) throw new CancelItemBlockedError("La orden está cancelada: marca «Reactivar la orden».");
      const reactivada = await reactivarOrdenTx(tx, actor, {
        orderId: order.id,
        motivo: `Cambio de producto: ${input.motivo}`,
        changedById: input.createdById,
      });
      if (reactivada.error !== null) throw new CancelItemBlockedError(reactivada.error);
    }

    // 2) Agregar el nuevo (con la venta leída dentro de la transacción).
    const sale = await tx.sale.findUniqueOrThrow({
      where: { id: input.saleId },
      select: {
        id: true,
        code: true,
        status: true,
        total: true,
        subtotal: true,
        downPaymentAmount: true,
        order: { select: { id: true, code: true, status: true, subtotal: true } },
      },
    });
    if (sale.status === "CANCELLED") throw new CancelItemBlockedError("La venta está cancelada.");
    const agregado = await agregarLineasTx(tx, actor, { ...input.agregar, sale }, { registrar: false });

    // 3) Cancelar el viejo con el motivo (stock, cargo a la proveedora, aviso en la OF, RegistroAnulado).
    const cancelado = await cancelarProductoTx(tx, actor, {
      orderId: order.id,
      orderItemId: input.orderItemId,
      motivo: input.motivo,
      createdById: input.createdById,
      enCambio: true,
    });
    if (cancelado.error !== null) throw new CancelItemBlockedError(cancelado.error);

    // 4) Una sola nota y una sola entrada en la bitácora, con el total y el saldo que quedan.
    const pagado = Number(sale.downPaymentAmount);
    const total = cancelado.nuevoTotal;
    const saldo = Math.round((total - pagado) * 100) / 100;
    const nuevo = agregado.nombres.join(", ");
    const saldoTexto = saldo >= 0 ? `Saldo: ${formatCop(saldo)}` : `Saldo a favor de la clienta: ${formatCop(-saldo)}`;
    const texto = `Cambió ${cancelado.producto} por ${nuevo}. Motivo: ${input.motivo}. Total: ${formatCop(total)} · ${saldoTexto}`;
    await tx.orderNote.create({ data: { orderId: order.id, text: texto, createdById: actor.id } });
    await logActivityTx(tx, actor, {
      action: "UPDATE",
      entityType: "ORDER",
      entityId: order.id,
      entityCode: order.code,
      summary: `${texto} (${sale.code})`,
      before: { ventaTotal: Number(sale.total), ventaEstado: sale.status, ordenEstado: order.status, orderItemId: input.orderItemId },
      after: {
        ventaTotal: total,
        pagado,
        saldo,
        agregado: agregado.monto,
        cancelado: cancelado.monto,
        motivo: input.motivo,
        reactivada: order.status === "CANCELLED",
      },
    });
    const avisar = cancelado.proveedoras.length ? `. Avísale a ${cancelado.proveedoras.join(" y ")} en la pestaña Fabricación` : "";
    const mensaje = `Se cambió ${cancelado.producto} por ${nuevo} en ${displayCode(order.code)}. Total: ${formatCop(total)} · ${saldoTexto}${avisar}.`;
    return { mensaje, avisoIds: cancelado.avisoIds };
  }, { timeout: 30_000 }); // tres pasos en una transacción: más que los 5 s de siempre
}

type LineaCot = { id: string; notes: string | null; product: { name: string; isBundle: boolean } };

/** La primera pieza de la orden que sale de esa línea de la cotización (un combo sin desglosar, sus piezas). */
function piezaDeLinea(quoteItemId: string, lineas: LineaCot[], piezas: { id: string; quoteItemId: string | null; notes: string | null }[]) {
  const cot = lineas.map((q) => ({ id: q.id, notes: q.notes, productName: q.product.name, isBundle: q.product.isBundle }));
  return piezas.find((o) => lineaFuente(o, cot)?.id === quoteItemId) ?? null;
}

/** Editor de una cotización con venta: por cada línea, las OF con la proveedora donde ya está. */
export async function ofsPorLineaDeCotizacion(quoteId: string): Promise<Map<string, { code: string; proveedora: string }[]>> {
  const quote = await prisma.quote.findUnique({
    where: { id: quoteId },
    select: {
      items: { select: { id: true, notes: true, product: { select: { name: true, isBundle: true } } } },
      sale: { select: { order: { select: { items: { select: { id: true, quoteItemId: true, notes: true } } } } } },
    },
  });
  const resultado = new Map<string, { code: string; proveedora: string }[]>();
  const piezas = quote?.sale?.order?.items ?? [];
  for (const linea of quote?.items ?? []) {
    const pieza = piezaDeLinea(linea.id, quote!.items, piezas);
    if (pieza) resultado.set(linea.id, await ofsDelProducto(pieza.id));
  }
  return resultado;
}

const resumenLineas = (lineas: { quantity: number; unitPrice: unknown; lineTotal: unknown; notes: string | null; product: { name: string } }[]) =>
  lineas.map((q) => {
    const meta = parseQuoteItemMeta(q.notes);
    return {
      producto: meta.comboName ? `${meta.comboName} · ${q.product.name}` : q.product.name,
      cantidad: q.quantity,
      precio: Number(q.unitPrice),
      total: Number(q.lineTotal),
      color: meta.color,
    };
  });

/**
 * Editar una cotización que ya es venta (nov-2026), en UNA transacción: cancela en la orden cada línea quitada o
 * cambiada (como «Cancelar producto»: stock, cargo a la proveedora, aviso en la OF, Anulados) y agrega las nuevas.
 * Los abonos no se tocan: el estado de la venta sale de lo pagado y lo que sobre queda como saldo a favor.
 * Cancela primero y agrega después: así un combo nuevo igual al viejo no se confunde con él en la orden.
 */
export async function editarLineasDeVenta(input: {
  quoteId: string;
  quoteCode: string;
  saleId: string;
  quitadasIds: string[];
  lineas: DatosAgregar["lineas"];
  datosCotizacion: DatosAgregar["datosCotizacion"];
  motivo: string;
  createdById: string;
}): Promise<{ mensaje: string; avisoIds: string[] }> {
  const actor = await getActivityActor();
  const leerVenta = (tx: Prisma.TransactionClient) =>
    tx.sale.findUniqueOrThrow({
      where: { id: input.saleId },
      select: {
        id: true,
        code: true,
        status: true,
        total: true,
        subtotal: true,
        downPaymentAmount: true,
        order: { select: { id: true, code: true, status: true, subtotal: true } },
      },
    });
  const leerLineas = (tx: Prisma.TransactionClient) =>
    tx.quoteItem.findMany({ where: { quoteId: input.quoteId }, include: { product: { select: { name: true, isBundle: true } } } });

  return prisma.$transaction(async (tx) => {
    const venta = await leerVenta(tx);
    if (venta.status === "CANCELLED") throw new CancelItemBlockedError("La venta está cancelada: no se puede editar.");
    const order = venta.order;
    if (order?.status === "COMPLETED") {
      throw new CancelItemBlockedError(`La orden ${displayCode(order.code)} ya se entregó: no se puede editar.`);
    }
    const antes = await leerLineas(tx);
    await tx.quote.update({ where: { id: input.quoteId }, data: input.datosCotizacion });

    // 1) Cancelar lo quitado (un combo se cancela una sola vez: las demás líneas suyas ya no están).
    const quitados: string[] = [];
    const avisoIds: string[] = [];
    const proveedoras = new Set<string>();
    for (const quoteItemId of input.quitadasIds) {
      const lineas = await leerLineas(tx);
      const linea = lineas.find((q) => q.id === quoteItemId);
      if (!linea) continue;
      const nombre = parseQuoteItemMeta(linea.notes).comboName || linea.product.name;
      const piezas = order ? await tx.orderItem.findMany({ where: { orderId: order.id }, select: { id: true, quoteItemId: true, notes: true } }) : [];
      const pieza = piezaDeLinea(quoteItemId, lineas, piezas);
      if (!order || !pieza) {
        throw new CancelItemBlockedError(`${nombre} no está en la orden: no se puede quitar desde aquí.`);
      }
      const cancelado = await cancelarProductoTx(tx, actor, {
        orderId: order.id,
        orderItemId: pieza.id,
        motivo: input.motivo,
        createdById: input.createdById,
        enCambio: true,
      });
      if (cancelado.error !== null) throw new CancelItemBlockedError(`${nombre}: ${cancelado.error}`);
      quitados.push(cancelado.producto);
      avisoIds.push(...cancelado.avisoIds);
      cancelado.proveedoras.forEach((p) => proveedoras.add(p));
    }

    // 2) Agregar lo nuevo, con la venta como quedó después de cancelar.
    const agregado =
      input.lineas.length > 0
        ? await agregarLineasTx(
            tx,
            actor,
            { quoteId: input.quoteId, quoteCode: input.quoteCode, sale: await leerVenta(tx), lineas: input.lineas, datosCotizacion: {} },
            { registrar: false },
          )
        : null;

    // 3) Una sola nota y una sola entrada en la bitácora, con el total de antes y el de ahora.
    const final = await leerVenta(tx);
    const totalAntes = Number(venta.total);
    const total = Number(final.total);
    const pagado = Number(final.downPaymentAmount);
    const saldo = Math.round((total - pagado) * 100) / 100;
    const saldoTexto = saldo >= 0 ? `Saldo ${formatCop(saldo)}` : `Saldo a favor de la clienta ${formatCop(-saldo)}`;
    const partes = [
      `Editó la cotización ${displayCode(input.quoteCode)}.`,
      quitados.length ? `Motivo: ${input.motivo}.` : "",
      quitados.length ? `Quitó: ${quitados.join(", ")}.` : "",
      agregado ? `Agregó: ${agregado.nombres.join(", ")}.` : "",
      `Total: antes ${formatCop(totalAntes)} → ahora ${formatCop(total)} · Abonado ${formatCop(pagado)} · ${saldoTexto}`,
    ];
    const texto = partes.filter(Boolean).join(" ");
    if (order) await tx.orderNote.create({ data: { orderId: order.id, text: texto, createdById: actor.id } });
    await logActivityTx(tx, actor, {
      action: "UPDATE",
      entityType: "QUOTE",
      entityId: input.quoteId,
      entityCode: input.quoteCode,
      summary: `${texto} (${venta.code}${order ? ` · ${order.code}` : ""})`,
      before: { ventaTotal: totalAntes, ventaEstado: venta.status, lineas: resumenLineas(antes) },
      after: {
        ventaTotal: total,
        ventaEstado: final.status,
        pagado,
        saldo,
        motivo: quitados.length ? input.motivo : null,
        lineas: resumenLineas(await leerLineas(tx)),
      },
    });
    const avisar = proveedoras.size ? `. Avísale a ${[...proveedoras].join(" y ")} en la pestaña Fabricación` : "";
    const mensaje = `Se editó la cotización ${displayCode(input.quoteCode)}. Total: ${formatCop(total)} · ${saldoTexto}${avisar}.`;
    return { mensaje, avisoIds };
  }, { timeout: 30_000 }); // varios pasos en una transacción: más que los 5 s de siempre
}
