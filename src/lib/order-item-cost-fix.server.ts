// «Editar costos» de un producto de fabricación ya confirmado (nov-2026; reemplaza a «Corregir costo de compra»).
// En UNA transacción: purchaseCost de la línea, el MISMO cargo de compra a la proveedora, el cargo de cada adicional
// (se cambia, se crea o se anula con motivo), el costo guardado en cada adicional (el que ve la proveedora), estado de
// pago, nota en la orden y bitácora con antes, después y motivo. Nunca toca precios, la venta ni pagos.
// Reglas puras en order-item-cost-fix.ts. No es server action: la llama orders-actions.
import "server-only";
import { Prisma } from "@prisma/client";
import { getActivityActor, logActivityTx } from "@/lib/activity-log";
import { anularConMotivo } from "@/lib/anulaciones";
import { prisma } from "@/lib/prisma";
import { parseQuoteItemMeta, stringifyQuoteItemMeta } from "@/lib/quote-item-meta";
import { CancelItemBlockedError, formatCop } from "@/lib/sale-item-swap.server";
import { planearEditarCostos, type AdicionalDeLinea, type PlanEditarCostos } from "@/lib/order-item-cost-fix";
import { cargarPieza } from "@/lib/stock-source-change.server";

type Db = Prisma.TransactionClient;

export type EstadoCostos = {
  producto: string;
  proveedora: string;
  costoProducto: number;
  adicionales: { clave: string; descripcion: string; costo: number }[];
};

export type VistaEditarCostos = PlanEditarCostos & {
  producto: string;
  proveedora: string;
  entregada: boolean;
  /** La venta ya cuenta en Balances (y en comisiones). */
  cuenta: boolean;
  vendedora: string | null;
  gananciaAntes: number;
  gananciaDespues: number;
  comisionAntes: number;
  comisionDespues: number;
};

// Los cargos de «Agregar adicional» llevan esta nota; el de compra es el que crea Fabricar.
const PREFIJO_ADICIONAL = "Adicional: ";
const esCargoDeAdicional = (note: string | null) => (note ?? "").startsWith(PREFIJO_ADICIONAL);

async function leer(db: Db, orderItemId: string) {
  const item = await db.orderItem.findUnique({
    where: { id: orderItemId },
    select: {
      id: true,
      quantity: true,
      quoteItemId: true,
      fulfillmentMode: true,
      confirmedSupplierId: true,
      supplierPaymentStatus: true,
      product: { select: { name: true, code: true } },
      confirmedSupplier: { select: { name: true } },
      order: { select: { id: true, code: true, type: true, status: true, sale: { select: { id: true, code: true, status: true, quoteId: true } } } },
    },
  });
  if (!item) throw new CancelItemBlockedError("Producto no encontrado.");
  const supplierId = item.confirmedSupplierId;
  const [cargosDeLaLinea, movimientosOF, lineas] = await Promise.all([
    db.supplierLedgerEntry.findMany({
      where: { orderItemId: item.id, type: "CHARGE" },
      select: { id: true, amount: true, note: true, settledByEntries: { select: { id: true } } },
      orderBy: { createdAt: "asc" },
    }),
    supplierId
      ? db.supplierLedgerEntry.findMany({ where: { orderId: item.order.id, supplierId }, select: { type: true, amount: true } })
      : Promise.resolve([]),
    item.order.sale
      ? db.quoteItem.findMany({ where: { quoteId: item.order.sale.quoteId }, orderBy: { id: "asc" }, select: { id: true, notes: true } })
      : Promise.resolve([]),
  ]);

  // Adicionales de ESTA pieza (mismo criterio que adicionalesDePieza) y su cargo: por descripción, en orden.
  const libres = cargosDeLaLinea.filter((c) => esCargoDeAdicional(c.note));
  const adicionales: AdicionalDeLinea[] = [];
  for (const linea of lineas) {
    parseQuoteItemMeta(linea.notes).adicionales.forEach((a, posicion) => {
      const esDeEstaPieza = a.orderItemId ? a.orderItemId === item.id : linea.id === item.quoteItemId;
      if (!esDeEstaPieza) return;
      const i = libres.findIndex((c) => c.note === `${PREFIJO_ADICIONAL}${a.descripcion}`);
      const cargo = i >= 0 ? libres.splice(i, 1)[0] : null;
      adicionales.push({
        clave: `${linea.id}:${posicion}`,
        descripcion: a.descripcion,
        costo: a.costo,
        cargo: cargo ? { id: cargo.id, amount: Number(cargo.amount), abonosQueLoSaldan: cargo.settledByEntries.length } : null,
      });
    });
  }
  const suma = (tipo: "CHARGE" | "PAYMENT") =>
    movimientosOF.filter((m) => m.type === tipo).reduce((total, m) => total + Number(m.amount), 0);
  const cargosDeLinea = cargosDeLaLinea.filter((c) => !esCargoDeAdicional(c.note)).map((c) => ({ id: c.id, amount: Number(c.amount) }));
  return { item, lineas, adicionales, cargosDeLinea, cargadoOF: suma("CHARGE"), pagadoOF: suma("PAYMENT") };
}

const nombreDe = (item: Awaited<ReturnType<typeof leer>>["item"]) => [item.product.code, item.product.name].filter(Boolean).join(" ");

/** Lo que tiene hoy el producto, para llenar el cuadro. */
export async function estadoDeCostos(orderItemId: string): Promise<EstadoCostos | { error: string }> {
  try {
    const { item, adicionales, cargosDeLinea } = await leer(prisma, orderItemId);
    const cantidad = Math.max(item.quantity, 1);
    return {
      producto: nombreDe(item),
      proveedora: item.confirmedSupplier?.name ?? "la proveedora",
      costoProducto: cargosDeLinea.length === 1 ? Math.round((cargosDeLinea[0].amount / cantidad) * 100) / 100 : 0,
      adicionales: adicionales.map(({ clave, descripcion, cargo, costo }) => ({ clave, descripcion, costo: cargo?.amount ?? costo })),
    };
  } catch (error) {
    if (error instanceof CancelItemBlockedError) return { error: error.message };
    throw error;
  }
}

async function planDeCostos(db: Db, input: { orderItemId: string; costo: number; adicionales: Record<string, number> }) {
  const datos = await leer(db, input.orderItemId);
  const { item } = datos;
  const plan = planearEditarCostos({
    orderType: item.order.type,
    orderStatus: item.order.status,
    saleStatus: item.order.sale?.status ?? null,
    fulfillmentMode: item.fulfillmentMode,
    confirmedSupplierId: item.confirmedSupplierId,
    cantidad: item.quantity,
    cargosDeLinea: datos.cargosDeLinea,
    adicionales: datos.adicionales,
    costoNuevo: input.costo,
    costosAdicionales: input.adicionales,
    cargadoOF: datos.cargadoOF,
    pagadoOF: datos.pagadoOF,
  });
  if (!plan.ok) throw new CancelItemBlockedError(plan.error);
  const venta = await cargarPieza(db, item.id, false);
  if ("error" in venta) throw new CancelItemBlockedError(venta.error as string);
  const g = venta.vista(plan.value.purchaseCostDespues);
  const vista: VistaEditarCostos = {
    ...plan.value,
    producto: nombreDe(item),
    proveedora: item.confirmedSupplier?.name ?? "la proveedora",
    entregada: item.order.status === "COMPLETED",
    cuenta: venta.cuenta,
    vendedora: venta.vendedora,
    gananciaAntes: g.gananciaAntes,
    gananciaDespues: g.gananciaDespues,
    comisionAntes: g.comisionAntes,
    comisionDespues: g.comisionDespues,
  };
  return { ...datos, vista };
}

/** Antes y después sin guardar nada: para el cuadro. */
export async function previsualizarCostos(input: {
  orderItemId: string;
  costo: number;
  adicionales: Record<string, number>;
}): Promise<VistaEditarCostos | { error: string }> {
  try {
    return (await planDeCostos(prisma, input)).vista;
  } catch (error) {
    if (error instanceof CancelItemBlockedError) return { error: error.message };
    throw error;
  }
}

/** Guarda los costos. Devuelve el mensaje para la pantalla; un bloqueo sale como CancelItemBlockedError. */
export async function editarCostos(input: {
  orderItemId: string;
  costo: number;
  adicionales: Record<string, number>;
  motivo: string;
}): Promise<string> {
  const actor = await getActivityActor();
  return prisma.$transaction(async (tx) => {
    // Candado por línea: dos cambios a la vez no se pisan.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`costo-compra:${input.orderItemId}`}))`;
    const { item, lineas, vista } = await planDeCostos(tx, input);
    const supplierId = item.confirmedSupplierId as string;
    const cantidad = Math.max(item.quantity, 1);

    await tx.orderItem.update({
      where: { id: item.id },
      data: {
        purchaseCost: new Prisma.Decimal(vista.purchaseCostDespues),
        // Lo pagado cubre lo cargado: pagada; si subió y estaba pagada, vuelve a pendiente.
        ...(vista.quedaPagada
          ? { supplierPaymentStatus: "PAID" }
          : item.supplierPaymentStatus === "PAID"
            ? { supplierPaymentStatus: "PENDING" }
            : {}),
      },
    });
    if (vista.costoDespues !== vista.costoAntes) {
      await tx.supplierLedgerEntry.update({
        where: { id: vista.cargoId },
        data: { amount: new Prisma.Decimal(Math.round(vista.costoDespues * cantidad * 100) / 100) },
      });
    }

    for (const a of vista.adicionales) {
      if (a.accion === "cambiar" && a.cargoId) {
        await tx.supplierLedgerEntry.update({ where: { id: a.cargoId }, data: { amount: new Prisma.Decimal(a.despues) } });
      } else if (a.accion === "crear") {
        await tx.supplierLedgerEntry.create({
          data: {
            supplierId,
            type: "CHARGE",
            amount: new Prisma.Decimal(a.despues),
            note: `${PREFIJO_ADICIONAL}${a.descripcion}`,
            saleId: item.order.sale?.id ?? null,
            orderId: item.order.id,
            orderItemId: item.id,
            createdById: actor.id,
          },
        });
      } else if (a.accion === "anular" && a.cargoId) {
        const fila = await tx.supplierLedgerEntry.findUniqueOrThrow({ where: { id: a.cargoId } });
        await anularConMotivo(tx, {
          tabla: "SupplierLedgerEntry",
          registro: fila,
          codigo: item.order.code,
          monto: fila.amount,
          motivo: `Quitó el costo de «${a.descripcion}»: ${input.motivo}`,
          usuarioId: actor.id,
          usuarioNombre: actor.name,
          que: "un cargo de un adicional",
        });
      }
    }

    // El costo guardado en cada adicional (lo que ve la proveedora en su OF): solo los que cambiaron.
    const porLinea = new Map<string, Map<number, number>>();
    for (const a of vista.adicionales) {
      if (a.antes === a.despues) continue;
      const [lineaId, posicion] = a.clave.split(":");
      if (!porLinea.has(lineaId)) porLinea.set(lineaId, new Map());
      porLinea.get(lineaId)?.set(Number(posicion), a.despues);
    }
    for (const [lineaId, cambios] of porLinea) {
      const linea = lineas.find((l) => l.id === lineaId);
      if (!linea) continue;
      const meta = parseQuoteItemMeta(linea.notes);
      meta.adicionales = meta.adicionales.map((a, i) => (cambios.has(i) ? { ...a, costo: cambios.get(i) as number } : a));
      await tx.quoteItem.update({ where: { id: lineaId }, data: { notes: stringifyQuoteItemMeta(meta) } });
    }

    if (vista.quedaPagada) {
      // Igual que al registrar un pago que salda la OF: todos los productos de esa proveedora en la orden.
      await tx.orderItem.updateMany({ where: { orderId: item.order.id, confirmedSupplierId: supplierId }, data: { supplierPaymentStatus: "PAID" } });
    }

    const partes = [
      vista.costoDespues !== vista.costoAntes ? `producto ${formatCop(vista.costoAntes)} → ${formatCop(vista.costoDespues)} c/u` : "",
      ...vista.adicionales.filter((a) => a.antes !== a.despues).map((a) => `${a.descripcion} ${formatCop(a.antes)} → ${formatCop(a.despues)}`),
    ].filter(Boolean);
    const texto = `Editó costos de ${vista.producto}: ${partes.join("; ")}. Cargo a ${vista.proveedora} ${formatCop(vista.cargoAntes)} → ${formatCop(
      vista.cargoDespues,
    )} (motivo: ${input.motivo})`;
    await tx.orderNote.create({ data: { orderId: item.order.id, text: texto.slice(0, 1000), createdById: actor.id } });
    await logActivityTx(tx, actor, {
      action: "UPDATE",
      entityType: "ORDER",
      entityId: item.order.id,
      entityCode: item.order.code,
      summary: texto.slice(0, 500),
      before: {
        purchaseCost: vista.costoAntes,
        cargo: vista.cargoAntes,
        deudaProveedora: vista.deudaAntes,
        ganancia: vista.gananciaAntes,
        adicionales: vista.adicionales.map((a) => ({ descripcion: a.descripcion, costo: a.antes })),
      },
      after: {
        purchaseCost: vista.costoDespues,
        cargo: vista.cargoDespues,
        deudaProveedora: vista.deudaDespues,
        ganancia: vista.gananciaDespues,
        adicionales: vista.adicionales.map((a) => ({ descripcion: a.descripcion, costo: a.despues, accion: a.accion })),
        motivo: input.motivo,
        orderItemId: item.id,
      },
    });
    return `Costos guardados. Cargo a ${vista.proveedora}: ${formatCop(vista.cargoAntes)} → ${formatCop(vista.cargoDespues)}. Deuda en esta orden: ${formatCop(
      vista.deudaDespues,
    )}.`;
  });
}
