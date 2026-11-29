// «Sale de: COM-12» en Editar orden (nov-2026): cambiar de qué compra sale una pieza que ya salió de
// stock, aunque la orden esté cerrada. Solo cambia el costo de esa pieza (purchaseCost + stockCostSource):
// no toca la deuda con la proveedora, el inventario, la venta ni los abonos. Reglas puras; la lectura y
// la escritura están en stock-source-change.server.ts.
import { costoTotal, gananciaVenta, type LineaCosto } from "./order-item-mode-change";

/** Tasa de comisión por defecto desde oct-2026 (15 %); la fija pactada por persona la reemplaza. */
export const TASA_COMISION = 0.15;

export const comision = (ganancia: number, tasa: number) => Math.round(Math.max(ganancia, 0) * tasa * 100) / 100;

/** Costo por unidad de un producto en una compra: promedio de sus líneas con costo (sin flete). null si no tiene. */
export function costoEnCompra(lineas: { quantity: number; purchaseCost: number | null }[]): number | null {
  const conCosto = lineas.filter((l) => l.purchaseCost !== null && l.quantity > 0);
  const unidades = conCosto.reduce((s, l) => s + l.quantity, 0);
  if (unidades === 0) return null;
  return Math.round((conCosto.reduce((s, l) => s + (l.purchaseCost as number) * l.quantity, 0) / unidades) * 100) / 100;
}

export type VistaCompraStock = {
  costoPiezaAntes: number;
  costoPiezaDespues: number;
  costoVentaAntes: number;
  costoVentaDespues: number;
  gananciaAntes: number;
  gananciaDespues: number;
  comisionAntes: number;
  comisionDespues: number;
};

/** Antes y después de cambiar el costo de una línea (las demás quedan igual). */
export function vistaCompraStock(input: {
  valorVenta: number;
  fletes: number;
  lineas: (LineaCosto & { id: string })[];
  itemId: string;
  costoNuevo: number;
  tasa: number;
}): VistaCompraStock {
  const pieza = input.lineas.find((l) => l.id === input.itemId);
  const despues = input.lineas.map((l) => (l.id === input.itemId ? { ...l, costoUnitario: input.costoNuevo } : l));
  const costoVentaAntes = costoTotal(input.lineas);
  const costoVentaDespues = costoTotal(despues);
  const gananciaAntes = gananciaVenta(input.valorVenta, costoVentaAntes, input.fletes);
  const gananciaDespues = gananciaVenta(input.valorVenta, costoVentaDespues, input.fletes);
  return {
    costoPiezaAntes: pieza?.costoUnitario ?? 0,
    costoPiezaDespues: input.costoNuevo,
    costoVentaAntes,
    costoVentaDespues,
    gananciaAntes,
    gananciaDespues,
    comisionAntes: comision(gananciaAntes, input.tasa),
    comisionDespues: comision(gananciaDespues, input.tasa),
  };
}

// ── «Cambiar pieza» de un combo (nov-2026): la pieza de stock se cambia por otra de las que el combo acepta en ese
// puesto (la principal y sus alternas, ej. butaco BMV003 ↔ BMV016). La vieja vuelve al inventario y sale la nueva.

/** Piezas por las que se puede cambiar `actual`: las del mismo puesto del combo, sin la actual. */
export function piezasDelPuesto(puesto: { childId: string; alternates: { productId: string }[] }, actual: string): string[] {
  const ids = [puesto.childId, ...puesto.alternates.map((a) => a.productId)];
  if (!ids.includes(actual)) return [];
  return [...new Set(ids)].filter((id) => id !== actual);
}
