// «Corregir costo de compra» de un producto de fabricación ya confirmado (nov-2026, ORD-114 / OF-60).
// Aquí solo reglas puras: validar, bloqueos y el antes y después. La escritura está en
// order-item-cost-fix.server.ts. Se edita el MISMO cargo de la línea (nunca uno nuevo) y no se tocan pagos.

export const MOTIVO_COSTO_MIN = 3;
export const COSTO_COMPRA_MAX = 20_000_000;

type Resultado<T> = { ok: true; value: T } | { ok: false; error: string };

const redondear = (valor: number) => Math.round(valor * 100) / 100;

export function validarCorreccionCosto(input: { costo: unknown; motivo: unknown }): Resultado<{ costo: number; motivo: string }> {
  const motivo = typeof input.motivo === "string" ? input.motivo.trim() : "";
  if (motivo.length < MOTIVO_COSTO_MIN) return { ok: false, error: "Escribe el motivo de la corrección (mínimo 3 letras)." };
  const costo = Number(typeof input.costo === "string" ? input.costo.trim() : input.costo);
  if (!Number.isFinite(costo) || costo <= 0 || costo > COSTO_COMPRA_MAX) {
    return { ok: false, error: "El costo por unidad debe ser mayor a 0 y hasta $20.000.000." };
  }
  return { ok: true, value: { costo: redondear(costo), motivo: motivo.slice(0, 300) } };
}

export type DatosCorreccionCosto = {
  orderType: string;
  orderStatus: string;
  saleStatus: string | null;
  fulfillmentMode: string;
  confirmedSupplierId: string | null;
  /** La línea es pieza de un combo (fuera de alcance). */
  esCombo: boolean;
  cantidad: number;
  costoActual: number | null;
  costoNuevo: number;
  /** Cargos «de compra» de esta línea (sin los de adicionales): debe haber exactamente uno. */
  cargosDeLinea: { id: string; amount: number }[];
  /** Todo lo cargado y lo pagado a esa proveedora en esa orden (la deuda de la OF). */
  cargadoOF: number;
  pagadoOF: number;
};

export type PlanCorreccionCosto = {
  cargoId: string;
  costoAntes: number;
  costoDespues: number;
  cargoAntes: number;
  cargoDespues: number;
  /** Lo que se le debe a la proveedora en esta orden. */
  deudaAntes: number;
  deudaDespues: number;
  /** Cuánto cambia la ganancia de la venta (positivo = sube). */
  cambioGanancia: number;
  /** Con lo pagado ya cubre lo cargado: la línea queda pagada. */
  quedaPagada: boolean;
};

/** El plan o por qué no se puede (sin tocar nada). */
export function planearCorreccionCosto(d: DatosCorreccionCosto): Resultado<PlanCorreccionCosto> {
  const no = (error: string) => ({ ok: false as const, error });
  if (d.orderType !== "SALE" || !d.saleStatus) return no("Solo se corrige el costo en una orden de venta.");
  if (d.orderStatus === "CANCELLED" || d.saleStatus === "CANCELLED") return no("La orden está cancelada: no se corrige el costo.");
  if (d.fulfillmentMode !== "MANUFACTURE") return no("Solo se corrige el costo de un producto de fabricación (no de stock).");
  if (!d.confirmedSupplierId || d.costoActual === null) return no("El producto aún no está confirmado con una proveedora.");
  if (d.esCombo) return no("Las piezas de un combo no se corrigen aquí: corrígelo desde la cuenta de la proveedora.");
  if (d.cargosDeLinea.length !== 1) {
    return no(
      d.cargosDeLinea.length === 0
        ? "Ese producto no tiene cargo a la proveedora: no hay nada que corregir."
        : "Ese producto tiene más de un cargo a la proveedora: corrígelo desde la cuenta de la proveedora.",
    );
  }
  if (redondear(d.costoNuevo) === redondear(d.costoActual)) return no("El costo nuevo es igual al actual.");

  const cantidad = Math.max(d.cantidad, 1);
  const cambio = redondear((d.costoNuevo - d.costoActual) * cantidad);
  const cargo = d.cargosDeLinea[0];
  const cargoDespues = redondear(cargo.amount + cambio);
  if (cargoDespues <= 0) return no("Con ese costo el cargo a la proveedora quedaría en 0 o menos.");
  const cargadoDespues = redondear(d.cargadoOF + cambio);
  if (d.pagadoOF > cargadoDespues) {
    return no(
      `A la proveedora ya se le pagaron $${Math.round(d.pagadoOF).toLocaleString("es-CO")} en esta orden: más que lo que quedaría cargado. No se cambió nada.`,
    );
  }
  return {
    ok: true,
    value: {
      cargoId: cargo.id,
      costoAntes: d.costoActual,
      costoDespues: d.costoNuevo,
      cargoAntes: cargo.amount,
      cargoDespues,
      deudaAntes: redondear(d.cargadoOF - d.pagadoOF),
      deudaDespues: redondear(cargadoDespues - d.pagadoOF),
      cambioGanancia: -cambio,
      quedaPagada: d.pagadoOF >= cargadoDespues,
    },
  };
}
