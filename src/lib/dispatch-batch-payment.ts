// Pago de varias guías con un solo comprobante (pedido de Ingrid, 4-dic-2026; decisión de
// Alexander, 8-dic-2026): cada orden recibe EXACTAMENTE el valor que se puso para su guía y la
// cuenta sale con UN solo pago por el total transferido. Si el total no da igual a la suma de las
// guías, la diferencia NO se reparte: queda como ajuste visible en la cuenta de la transportadora.

export type BatchPaymentLine = { dispatchId: string; amount: number };

export const MAX_BATCH_DISPATCHES = 40;

export type BatchDispatchState = {
  deliveryType: string;
  status: string;
  orderStatus: string;
  shippingCost: number | null;
  /** Tramos del despacho que ya tienen pago al transportador. */
  paidLegs: number;
  carrierSupplierId: string | null;
};

/** Error de los datos del formulario (o null si sirven). Pesos enteros, mayores a 0. */
export function batchPaymentError(input: { total: number; lines: BatchPaymentLine[] }): string | null {
  if (input.lines.length === 0) {
    return "Elige al menos una guía";
  }
  if (input.lines.length > MAX_BATCH_DISPATCHES) {
    return `Máximo ${MAX_BATCH_DISPATCHES} guías por pago`;
  }
  if (new Set(input.lines.map((line) => line.dispatchId)).size !== input.lines.length) {
    return "Hay una guía repetida";
  }
  if (input.lines.some((line) => !Number.isInteger(line.amount) || line.amount <= 0)) {
    return "Pon el valor de cada guía elegida (mayor a 0)";
  }
  if (!Number.isInteger(input.total) || input.total <= 0) {
    return "Pon el total que se pagó";
  }
  return null;
}

/** Suma de las guías y diferencia con lo pagado (positiva = se pagó de más). */
export function batchPaymentTotals(total: number, lines: BatchPaymentLine[]): { sum: number; difference: number } {
  const sum = lines.reduce((acc, line) => acc + line.amount, 0);
  return { sum, difference: total - sum };
}

/** Por qué un despacho no entra en el pago por lote (o null si entra). */
export function batchDispatchBlocker(dispatch: BatchDispatchState, carrierSupplierId: string): string | null {
  if (dispatch.deliveryType !== "SHIPPING") {
    return "no es envío por transportadora";
  }
  if (dispatch.status === "CANCELLED" || dispatch.status === "RETURNED" || dispatch.orderStatus === "CANCELLED") {
    return "está cancelado o devuelto";
  }
  // Una guía que ya tiene su costo pagado no se vuelve a cobrar (no se reemplaza ni se suma).
  if ((dispatch.shippingCost ?? 0) > 0 || dispatch.paidLegs > 0) {
    return "ya tiene su costo de envío registrado";
  }
  if (dispatch.carrierSupplierId && dispatch.carrierSupplierId !== carrierSupplierId) {
    return "es de otra transportadora";
  }
  return null;
}

function pesos(value: number): string {
  return `$${Math.abs(value).toLocaleString("es-CO")}`;
}

/** Texto del ajuste para que Ingrid lo revise (vacío si cuadra). */
export function batchDifferenceText(difference: number): string {
  if (difference === 0) {
    return "";
  }
  return difference > 0
    ? `Ajuste por revisar: se pagó ${pesos(difference)} de más`
    : `Ajuste por revisar: faltaron ${pesos(difference)} por pagar`;
}

/**
 * Nota del pago único. Sin códigos de orden: el revisor diario marca como "pago sin orden" los
 * pagos sueltos que nombran una orden, y este pago va a varias a propósito.
 */
export function batchPaymentNote(input: { dispatchCodes: string[]; total: number; sum: number }): string {
  const difference = input.total - input.sum;
  const base = `Pago de ${input.dispatchCodes.length} guía(s) con un solo comprobante: ${input.dispatchCodes.join(", ")}. Guías suman ${pesos(input.sum)}, pagado ${pesos(input.total)}`;
  const ajuste = batchDifferenceText(difference);
  return ajuste ? `${base}. ${ajuste}` : base;
}
