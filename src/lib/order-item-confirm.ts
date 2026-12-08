// Confirma el proveedor y el costo de compra de un item de fabricacion, crea el
// cargo en la cuenta del proveedor y lo manda a produccion. La usa el boton
// "Fabricar" (adminConfirmOrderItemAction) y la usaran las automatizaciones
// (combo de camillas). No es server action: vive fuera de los archivos
// "use server" para que no quede expuesta al navegador.
import "server-only";
import type { Prisma } from "@prisma/client";
import { buildProductionJobCode, parseProductionJobCodeNumber } from "@/lib/orders";
import { parseQuoteItemMeta } from "@/lib/quote-item-meta";

export type ConfirmOrderItemSupplierInput = {
  orderItemId: string;
  supplierId: string;
  // Costo de compra POR UNIDAD del item; el cargo es unitCost x cantidad.
  unitCost: number;
  actorId: string;
  // Combo Camillas: la proveedora ya se verifico contra el combo (ProductSupplier del
  // combo), pero la orden trae las piezas, que pueden no tenerla como proveedora.
  omitirChequeoProveedor?: boolean;
};

export type ConfirmOrderItemSupplierResult =
  | { ok: true; orderId: string }
  | {
      ok: false;
      motivo: "item_no_encontrado" | "orden_cancelada" | "orden_cerrada" | "proveedor_no_pertenece" | "costo_requerido";
    };

// Debe correr dentro de una transaccion (tx): si devuelve ok:false no escribio nada.
export async function confirmOrderItemSupplier(
  tx: Prisma.TransactionClient,
  input: ConfirmOrderItemSupplierInput,
): Promise<ConfirmOrderItemSupplierResult> {
  const orderItem = await tx.orderItem.findUnique({
    where: { id: input.orderItemId },
    include: {
      order: { select: { id: true, code: true, status: true, saleId: true } },
      product: { select: { suppliers: { select: { supplierId: true } } } },
      productionJobs: { select: { id: true } },
    },
  });

  if (!orderItem) {
    return { ok: false, motivo: "item_no_encontrado" };
  }

  if (orderItem.order.status === "CANCELLED") {
    return { ok: false, motivo: "orden_cancelada" };
  }
  if (orderItem.order.status === "COMPLETED") {
    return { ok: false, motivo: "orden_cerrada" };
  }

  // Sin proveedora en el catálogo (p. ej. un combo, decisión del dueño 8-dic-2026): se elige a
  // mano cualquier proveedora activa de fábrica y se escribe un solo precio, que no puede ser 0.
  const eleccionManual = input.omitirChequeoProveedor !== true && orderItem.product.suppliers.length === 0;
  let proveedoraManual: string | null = null;
  if (eleccionManual) {
    const supplier = await tx.supplier.findFirst({
      where: { id: input.supplierId, isActive: true, type: "MANUFACTURER" },
      select: { name: true },
    });
    if (!supplier) {
      return { ok: false, motivo: "proveedor_no_pertenece" };
    }
    if (!(Number(input.unitCost) > 0)) {
      return { ok: false, motivo: "costo_requerido" };
    }
    proveedoraManual = supplier.name;
  } else if (
    input.omitirChequeoProveedor !== true &&
    !orderItem.product.suppliers.some((entry) => entry.supplierId === input.supplierId)
  ) {
    return { ok: false, motivo: "proveedor_no_pertenece" };
  }

  const meta = parseQuoteItemMeta(orderItem.notes);
  const jobNotes = [meta.description, meta.color ? `Color: ${meta.color}` : ""]
    .filter(Boolean)
    .join(" - ");

  // El cargo (saldo) al proveedor se genera al confirmar la compra/fabricacion,
  // una sola vez por item. Antes se generaba al recoger.
  const chargeAmount = Number(input.unitCost) * orderItem.quantity;
  const shouldCharge = orderItem.supplierPaymentStatus === null && chargeAmount > 0;

  await tx.orderItem.update({
    where: { id: orderItem.id },
    data: {
      confirmedSupplierId: input.supplierId,
      purchaseCost: input.unitCost,
      confirmedAt: new Date(),
      ...(shouldCharge ? { supplierPaymentStatus: "PENDING" } : {}),
    },
  });

  if (proveedoraManual) {
    // Queda en las notas de la orden con quién lo hizo (createdById).
    await tx.orderNote.create({
      data: {
        orderId: orderItem.order.id,
        text: `Proveedora y costo elegidos a mano (sin proveedora en catálogo): ${proveedoraManual}, $${Number(input.unitCost).toLocaleString("es-CO")} por unidad.`,
        createdById: input.actorId,
      },
    });
  }

  if (shouldCharge) {
    await tx.supplierLedgerEntry.create({
      data: {
        supplierId: input.supplierId,
        type: "CHARGE",
        amount: chargeAmount,
        note: `Compra item - Orden ${orderItem.order.code}`,
        saleId: orderItem.order.saleId,
        orderId: orderItem.order.id,
        orderItemId: orderItem.id,
        createdById: input.actorId,
      },
    });
  }

  // Al confirmar (Fabricar) se envia el item a produccion, una sola vez.
  if (orderItem.productionJobs.length === 0) {
    const lastJob = await tx.productionJob.findFirst({
      select: { code: true },
      orderBy: { code: "desc" },
    });
    const baseCodeNumber = lastJob ? parseProductionJobCodeNumber(lastJob.code) : 0;

    let code = "";
    for (let offset = 0; offset < 30; offset += 1) {
      const candidate = buildProductionJobCode(baseCodeNumber + 1 + offset);
      const exists = await tx.productionJob.findUnique({
        where: { code: candidate },
        select: { id: true },
      });
      if (!exists) {
        code = candidate;
        break;
      }
    }
    if (!code) {
      throw new Error("No se pudo asignar codigo de produccion");
    }

    await tx.productionJob.create({
      data: {
        code,
        orderId: orderItem.order.id,
        orderItemId: orderItem.id,
        status: "IN_PROGRESS",
        quantity: orderItem.quantity,
        notes: jobNotes || null,
        startedAt: new Date(),
        createdById: input.actorId,
      },
    });

    if (orderItem.order.status === "DRAFT" || orderItem.order.status === "RELEASED") {
      await tx.order.update({
        where: { id: orderItem.order.id },
        data: { status: "IN_PRODUCTION" },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: orderItem.order.id,
          fromStatus: orderItem.order.status,
          toStatus: "IN_PRODUCTION",
          note: "Item confirmado y enviado a produccion",
          changedById: input.actorId,
        },
      });
    }
  }

  return { ok: true, orderId: orderItem.order.id };
}
