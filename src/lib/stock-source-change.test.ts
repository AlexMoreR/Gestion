import { describe, expect, it } from "vitest";
import { comision, costoEnCompra, piezasDelPuesto, vistaCompraStock } from "./stock-source-change";

describe("stock-source-change", () => {
  it("ORD-119: el diván pasa de la COM-11 (235.000) a la COM-12 (220.000)", () => {
    const vista = vistaCompraStock({
      valorVenta: 1_089_000,
      fletes: 105_000,
      lineas: [
        { id: "carrito", cantidad: 1, costoUnitario: 100_000 },
        { id: "escalera", cantidad: 1, costoUnitario: 45_000 },
        { id: "divan", cantidad: 1, costoUnitario: 235_000 },
        { id: "butaco", cantidad: 1, costoUnitario: 220_000 },
      ],
      itemId: "divan",
      costoNuevo: 220_000,
      tasa: 0.15,
    });
    expect(vista).toEqual({
      costoPiezaAntes: 235_000,
      costoPiezaDespues: 220_000,
      costoVentaAntes: 600_000,
      costoVentaDespues: 585_000,
      gananciaAntes: 384_000,
      gananciaDespues: 399_000,
      comisionAntes: 57_600,
      comisionDespues: 59_850,
    });
  });

  it("la cantidad de la línea multiplica el costo", () => {
    const vista = vistaCompraStock({ valorVenta: 1000, fletes: 0, lineas: [{ id: "a", cantidad: 2, costoUnitario: 100 }], itemId: "a", costoNuevo: 150, tasa: 0.1 });
    expect(vista.costoVentaDespues).toBe(300);
    expect(vista.gananciaDespues).toBe(700);
  });

  it("ganancia negativa no genera comisión", () => {
    expect(comision(-5000, 0.15)).toBe(0);
  });

  it("costo en la compra: promedio de las líneas con costo", () => {
    expect(costoEnCompra([{ quantity: 6, purchaseCost: 220_000 }])).toBe(220_000);
    expect(costoEnCompra([{ quantity: 1, purchaseCost: 100 }, { quantity: 3, purchaseCost: 200 }, { quantity: 2, purchaseCost: null }])).toBe(175);
    expect(costoEnCompra([{ quantity: 2, purchaseCost: null }])).toBeNull();
  });
});

describe("piezasDelPuesto", () => {
  const puesto = { childId: "BMV016", alternates: [{ productId: "BMV003" }] };
  it("el cuadrado (alterna) se cambia por el corazón (principal) y al revés", () => {
    expect(piezasDelPuesto(puesto, "BMV003")).toEqual(["BMV016"]);
    expect(piezasDelPuesto(puesto, "BMV016")).toEqual(["BMV003"]);
  });
  it("una pieza que no es de ese puesto no tiene opciones", () => {
    expect(piezasDelPuesto(puesto, "CAV002")).toEqual([]);
  });
});
