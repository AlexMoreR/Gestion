// «Editar costos» de un producto de fabricación ya confirmado (nov-2026; reemplaza a «Corregir costo de compra»).
// Cambia el costo del producto y el de cada adicional (o lo quita: costo 0). Solo costos: el precio al cliente y la
// venta nunca cambian. Aquí solo reglas puras: validar, bloqueos y el antes y después. La escritura está en
// order-item-cost-fix.server.ts. El producto edita el MISMO cargo de la línea; un adicional edita el suyo, lo crea si
// no tenía o lo anula (con motivo) si queda en 0. No se tocan pagos.

export const MOTIVO_COSTO_MIN = 3;
export const COSTO_COMPRA_MAX = 20_000_000;

type Resultado<T> = { ok: true; value: T } | { ok: false; error: string };

const redondear = (valor: number) => Math.round(valor * 100) / 100;

const numero = (raw: unknown) => Number(typeof raw === "string" ? raw.trim() : raw);

export function validarMotivoCosto(raw: unknown): Resultado<string> {
  const motivo = typeof raw === "string" ? raw.trim() : "";
  if (motivo.length < MOTIVO_COSTO_MIN) return { ok: false, error: "Escribe el motivo del cambio (mínimo 3 letras)." };
  return { ok: true, value: motivo.slice(0, 300) };
}

/** Costo del producto por unidad: mayor a 0. */
export function validarCostoProducto(raw: unknown): Resultado<number> {
  const costo = numero(raw);
  if (!Number.isFinite(costo) || costo <= 0 || costo > COSTO_COMPRA_MAX) {
    return { ok: false, error: "El costo del producto por unidad debe ser mayor a 0 y hasta $20.000.000." };
  }
  return { ok: true, value: redondear(costo) };
}

/** Costo de un adicional (de la línea completa): 0 = quitarlo. */
export function validarCostoAdicional(raw: unknown): Resultado<number> {
  const costo = raw === "" || raw === null || raw === undefined ? 0 : numero(raw);
  if (!Number.isFinite(costo) || costo < 0 || costo > COSTO_COMPRA_MAX) return { ok: false, error: "El costo de un adicional no es válido." };
  return { ok: true, value: redondear(costo) };
}

export type AdicionalDeLinea = {
  /** `<quoteItemId>:<posición en su lista>`: así se ubica en las notas de la cotización. */
  clave: string;
  descripcion: string;
  /** Costo guardado en el adicional (lo que ve la proveedora en su OF). */
  costo: number;
  /** Su cargo a la proveedora (nota «Adicional: …» en esta línea), si tiene. */
  cargo: { id: string; amount: number; abonosQueLoSaldan: number } | null;
};

export type DatosEditarCostos = {
  orderType: string;
  orderStatus: string;
  saleStatus: string | null;
  fulfillmentMode: string;
  confirmedSupplierId: string | null;
  cantidad: number;
  /** Cargos «de compra» de esta línea (sin los de adicionales): debe haber exactamente uno. */
  cargosDeLinea: { id: string; amount: number }[];
  adicionales: AdicionalDeLinea[];
  /** Nuevo costo del producto por unidad (sin adicionales). */
  costoNuevo: number;
  /** Nuevo costo de cada adicional por su clave; el que no viene queda igual. */
  costosAdicionales: Record<string, number>;
  /** Todo lo cargado y lo pagado a esa proveedora en esa orden (la deuda de la OF). */
  cargadoOF: number;
  pagadoOF: number;
};

export type CambioAdicional = {
  clave: string;
  descripcion: string;
  antes: number;
  despues: number;
  /** Qué pasa con su cargo a la proveedora. */
  accion: "igual" | "cambiar" | "crear" | "anular";
  cargoId: string | null;
};

export type PlanEditarCostos = {
  cargoId: string;
  costoAntes: number;
  costoDespues: number;
  adicionales: CambioAdicional[];
  /** Lo cargado a la proveedora por esta línea (producto + adicionales). */
  cargoAntes: number;
  cargoDespues: number;
  /** purchaseCost nuevo por unidad: producto + adicionales / cantidad (la base de la ganancia). */
  purchaseCostDespues: number;
  deudaAntes: number;
  deudaDespues: number;
  /** Cuánto cambia la ganancia de la venta (positivo = sube). */
  cambioGanancia: number;
  quedaPagada: boolean;
};

/** El plan o por qué no se puede (sin tocar nada). */
export function planearEditarCostos(d: DatosEditarCostos): Resultado<PlanEditarCostos> {
  const no = (error: string) => ({ ok: false as const, error });
  if (d.orderType !== "SALE" || !d.saleStatus) return no("Solo se editan costos en una orden de venta.");
  if (d.orderStatus === "CANCELLED" || d.saleStatus === "CANCELLED") return no("La orden está cancelada: no se editan costos.");
  if (d.fulfillmentMode !== "MANUFACTURE") return no("Solo se editan costos de un producto de fabricación (el de stock sale de su compra).");
  if (!d.confirmedSupplierId) return no("El producto aún no está confirmado con una proveedora.");
  if (d.cargosDeLinea.length !== 1) {
    return no(
      d.cargosDeLinea.length === 0
        ? "Ese producto no tiene cargo a la proveedora: no hay costo que editar."
        : "Ese producto tiene más de un cargo a la proveedora: corrígelo desde la cuenta de la proveedora.",
    );
  }
  const cantidad = Math.max(d.cantidad, 1);
  const cargo = d.cargosDeLinea[0];
  const costoAntes = redondear(cargo.amount / cantidad);

  const adicionales: CambioAdicional[] = [];
  for (const a of d.adicionales) {
    const despues = d.costosAdicionales[a.clave] ?? a.costo;
    const enCargo = a.cargo?.amount ?? 0;
    const accion: CambioAdicional["accion"] = a.cargo
      ? despues === 0
        ? "anular"
        : redondear(despues) === redondear(enCargo)
          ? "igual"
          : "cambiar"
      : despues > 0
        ? "crear"
        : "igual";
    if (accion === "anular" && a.cargo && a.cargo.abonosQueLoSaldan > 0) {
      return no(`El cargo de «${a.descripcion}» ya tiene un abono que lo salda: primero anula ese abono.`);
    }
    adicionales.push({ clave: a.clave, descripcion: a.descripcion, antes: a.costo, despues, accion, cargoId: a.cargo?.id ?? null });
  }

  const cambioProducto = redondear((d.costoNuevo - costoAntes) * cantidad);
  const cambioAdicionales = redondear(
    adicionales.reduce((total, a) => total + (a.despues - (d.adicionales.find((x) => x.clave === a.clave)?.cargo?.amount ?? 0)), 0),
  );
  const sinCambios = cambioProducto === 0 && adicionales.every((a) => a.accion === "igual" && a.antes === a.despues);
  if (sinCambios) return no("No cambiaste ningún costo.");

  const cargoAdicionalesAntes = d.adicionales.reduce((total, a) => total + (a.cargo?.amount ?? 0), 0);
  const cargoAdicionalesDespues = adicionales.reduce((total, a) => total + a.despues, 0);
  const cambio = redondear(cambioProducto + cambioAdicionales);
  const cargadoDespues = redondear(d.cargadoOF + cambio);
  if (d.pagadoOF > cargadoDespues + 0.5) {
    return no(
      `A la proveedora ya se le pagaron $${Math.round(d.pagadoOF).toLocaleString("es-CO")} en esta orden: más que lo que quedaría cargado. No se cambió nada.`,
    );
  }
  return {
    ok: true,
    value: {
      cargoId: cargo.id,
      costoAntes,
      costoDespues: d.costoNuevo,
      adicionales,
      cargoAntes: redondear(cargo.amount + cargoAdicionalesAntes),
      cargoDespues: redondear(d.costoNuevo * cantidad + cargoAdicionalesDespues),
      purchaseCostDespues: redondear(d.costoNuevo + cargoAdicionalesDespues / cantidad),
      deudaAntes: redondear(d.cargadoOF - d.pagadoOF),
      deudaDespues: redondear(cargadoDespues - d.pagadoOF),
      cambioGanancia: -cambio,
      quedaPagada: d.pagadoOF >= cargadoDespues - 0.5,
    },
  };
}
