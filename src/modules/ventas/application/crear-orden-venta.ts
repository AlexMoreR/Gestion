// Toda venta nueva nace con su orden de venta (SALE), en la misma transaccion que la venta:
// sin orden no se manda a fabricar ni a despachar (caso SAL-133). La usan la venta desde
// cotizacion, la venta directa y el script scripts/ordenes-faltantes.ts.
// Si la venta trae el Combo Camillas, la orden la crea crearOrdenCombo (con la OF de Laura) y
// su alerta avisa si no pudo: aca no se toca, para no tapar esa alerta.
import "server-only";
import type { Prisma } from "@prisma/client";
import { createSaleOrder } from "@/lib/sale-order";
import { planearOrdenCombo } from "./crear-orden-combo";

// Debe correr dentro de la transaccion de la venta. Devuelve el codigo de la orden creada, o null
// si no hacia falta (combo o ya tenia). Si no se puede crear, lanza: la venta no queda sin orden.
export async function crearOrdenSiHaceFalta(
  tx: Prisma.TransactionClient,
  saleId: string,
  actorId: string,
): Promise<string | null> {
  const planeado = await planearOrdenCombo(tx, saleId, null);
  if (!planeado || planeado.yaTieneOrden || planeado.plan.accion !== "nada") return null;
  const orden = await createSaleOrder(tx, { saleId, actorId });
  if (!orden.ok) throw new Error(`No se pudo crear la orden de la venta (${orden.motivo})`);
  return orden.orderCode;
}
