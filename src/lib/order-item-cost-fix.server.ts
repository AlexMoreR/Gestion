// «Corregir costo de compra» de un producto de fabricación ya confirmado (nov-2026). En UNA transacción:
// purchaseCost de la línea, el MISMO cargo a la proveedora (no uno nuevo), estado de pago de la línea,
// nota en la orden y bitácora con antes, después y motivo. Los pagos no se tocan. Reglas puras en
// order-item-cost-fix.ts. No es server action: la llama orders-actions.
import "server-only";
import { Prisma } from "@prisma/client";
import { getActivityActor, logActivityTx } from "@/lib/activity-log";
import { prisma } from "@/lib/prisma";
import { parseQuoteItemMeta } from "@/lib/quote-item-meta";
import { CancelItemBlockedError, formatCop } from "@/lib/sale-item-swap.server";
import { planearCorreccionCosto, type PlanCorreccionCosto } from "@/lib/order-item-cost-fix";

type Db = Prisma.TransactionClient | typeof prisma;

export type VistaCorreccionCosto = PlanCorreccionCosto & { producto: string; proveedora: string; entregada: boolean };

// Los cargos de «Agregar adicional» son aparte: el de compra es el que crea Fabricar.
const esCargoDeAdicional = (note: string | null) => (note ?? "").startsWith("Adicional:");

async function planDeCorreccion(db: Db, orderItemId: string, costoNuevo: number) {
  const item = await db.orderItem.findUnique({
    where: { id: orderItemId },
    select: {
      id: true,
      quantity: true,
      notes: true,
      fulfillmentMode: true,
      confirmedSupplierId: true,
      purchaseCost: true,
      supplierPaymentStatus: true,
      product: { select: { name: true, code: true } },
      confirmedSupplier: { select: { name: true } },
      order: { select: { id: true, code: true, type: true, status: true, sale: { select: { id: true, code: true, status: true } } } },
    },
  });
  if (!item) throw new CancelItemBlockedError("Producto no encontrado.");
  const supplierId = item.confirmedSupplierId;
  const [cargosDeLinea, movimientosOF] = await Promise.all([
    db.supplierLedgerEntry.findMany({
      where: { orderItemId: item.id, type: "CHARGE" },
      select: { id: true, amount: true, note: true },
      orderBy: { createdAt: "asc" },
    }),
    supplierId
      ? db.supplierLedgerEntry.findMany({ where: { orderId: item.order.id, supplierId }, select: { type: true, amount: true } })
      : Promise.resolve([]),
  ]);
  const suma = (tipo: "CHARGE" | "PAYMENT") =>
    movimientosOF.filter((m) => m.type === tipo).reduce((total, m) => total + Number(m.amount), 0);
  const plan = planearCorreccionCosto({
    orderType: item.order.type,
    orderStatus: item.order.status,
    saleStatus: item.order.sale?.status ?? null,
    fulfillmentMode: item.fulfillmentMode,
    confirmedSupplierId: supplierId,
    esCombo: Boolean(parseQuoteItemMeta(item.notes).comboKey),
    cantidad: item.quantity,
    costoActual: item.purchaseCost === null ? null : Number(item.purchaseCost),
    costoNuevo,
    cargosDeLinea: cargosDeLinea.filter((c) => !esCargoDeAdicional(c.note)).map((c) => ({ id: c.id, amount: Number(c.amount) })),
    cargadoOF: suma("CHARGE"),
    pagadoOF: suma("PAYMENT"),
  });
  if (!plan.ok) throw new CancelItemBlockedError(plan.error);
  const vista: VistaCorreccionCosto = {
    ...plan.value,
    producto: [item.product.code, item.product.name].filter(Boolean).join(" "),
    proveedora: item.confirmedSupplier?.name ?? "la proveedora",
    entregada: item.order.status === "COMPLETED",
  };
  return { item, vista };
}

/** Antes y después sin guardar nada: para el diálogo. */
export async function previsualizarCorreccionCosto(input: { orderItemId: string; costo: number }): Promise<VistaCorreccionCosto | { error: string }> {
  try {
    return (await planDeCorreccion(prisma, input.orderItemId, input.costo)).vista;
  } catch (error) {
    if (error instanceof CancelItemBlockedError) return { error: error.message };
    throw error;
  }
}

/** Corrige el costo. Devuelve el mensaje para la pantalla; un bloqueo sale como CancelItemBlockedError. */
export async function corregirCostoDeCompra(input: { orderItemId: string; costo: number; motivo: string }): Promise<string> {
  const actor = await getActivityActor();
  return prisma.$transaction(async (tx) => {
    // Candado por línea: dos correcciones a la vez no se pisan.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`costo-compra:${input.orderItemId}`}))`;
    const { item, vista } = await planDeCorreccion(tx, input.orderItemId, input.costo);

    await tx.orderItem.update({
      where: { id: item.id },
      data: {
        purchaseCost: new Prisma.Decimal(vista.costoDespues),
        // Lo pagado ya cubre lo cargado: pagada; si subió el costo y estaba pagada, vuelve a pendiente.
        ...(vista.quedaPagada
          ? { supplierPaymentStatus: "PAID" }
          : item.supplierPaymentStatus === "PAID"
            ? { supplierPaymentStatus: "PENDING" }
            : {}),
      },
    });
    await tx.supplierLedgerEntry.update({ where: { id: vista.cargoId }, data: { amount: new Prisma.Decimal(vista.cargoDespues) } });
    if (vista.quedaPagada && item.confirmedSupplierId) {
      // Igual que al registrar un pago que salda la OF: todos los productos de esa proveedora en la orden.
      await tx.orderItem.updateMany({
        where: { orderId: item.order.id, confirmedSupplierId: item.confirmedSupplierId },
        data: { supplierPaymentStatus: "PAID" },
      });
    }

    const texto = `Corrigió costo de compra de ${vista.producto}: ${formatCop(vista.costoAntes)} → ${formatCop(vista.costoDespues)} c/u (motivo: ${input.motivo})`;
    await tx.orderNote.create({ data: { orderId: item.order.id, text: texto, createdById: actor.id } });
    await logActivityTx(tx, actor, {
      action: "UPDATE",
      entityType: "ORDER",
      entityId: item.order.id,
      entityCode: item.order.code,
      summary: texto.slice(0, 500),
      before: { purchaseCost: vista.costoAntes, cargo: vista.cargoAntes, deudaProveedora: vista.deudaAntes },
      after: {
        purchaseCost: vista.costoDespues,
        cargo: vista.cargoDespues,
        deudaProveedora: vista.deudaDespues,
        motivo: input.motivo,
        orderItemId: item.id,
        cargoId: vista.cargoId,
      },
    });
    return `Costo corregido: ${formatCop(vista.costoAntes)} → ${formatCop(vista.costoDespues)} c/u. Deuda con ${vista.proveedora} en esta orden: ${formatCop(
      vista.deudaDespues,
    )}.`;
  });
}
