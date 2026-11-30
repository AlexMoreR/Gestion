import { describe, expect, it } from "vitest";
import { planearEditarCostos, validarCostoAdicional, validarCostoProducto, validarMotivoCosto, type DatosEditarCostos } from "./order-item-cost-fix";

// Caso ORD-114: camilla de Juan Carlos a 370.000 que se compró a 340.000, con 340.000 pagados.
const base: DatosEditarCostos = {
  orderType: "SALE",
  orderStatus: "IN_PRODUCTION",
  saleStatus: "INVOICED",
  fulfillmentMode: "MANUFACTURE",
  confirmedSupplierId: "jc",
  cantidad: 1,
  cargosDeLinea: [{ id: "c1", amount: 370_000 }],
  adicionales: [],
  costoNuevo: 340_000,
  costosAdicionales: {},
  cargadoOF: 370_000,
  pagadoOF: 340_000,
};

describe("validar", () => {
  it("motivo de 3 letras, producto mayor a 0, adicional desde 0", () => {
    expect(validarMotivoCosto("ok").ok).toBe(false);
    expect(validarMotivoCosto(" ya venía ")).toEqual({ ok: true, value: "ya venía" });
    expect(validarCostoProducto("0").ok).toBe(false);
    expect(validarCostoProducto("340000")).toEqual({ ok: true, value: 340_000 });
    expect(validarCostoAdicional("")).toEqual({ ok: true, value: 0 });
    expect(validarCostoAdicional("-1").ok).toBe(false);
  });
});

describe("planearEditarCostos", () => {
  it("producto 370.000 → 340.000: deuda 30.000 → 0, ganancia +30.000, queda pagada", () => {
    const r = planearEditarCostos(base);
    expect(r).toMatchObject({
      ok: true,
      value: { costoAntes: 370_000, costoDespues: 340_000, cargoDespues: 340_000, deudaAntes: 30_000, deudaDespues: 0, cambioGanancia: 30_000, quedaPagada: true },
    });
  });

  it("ORD-114 silla: quitar el costo de la base cromada anula su cargo y deja la línea en 240.000", () => {
    const r = planearEditarCostos({
      ...base,
      confirmedSupplierId: "laura",
      cargosDeLinea: [{ id: "silla", amount: 240_000 }],
      adicionales: [{ clave: "q1:0", descripcion: "Base Cromada", costo: 30_000, cargo: { id: "ad", amount: 30_000, abonosQueLoSaldan: 0 } }],
      costoNuevo: 240_000,
      costosAdicionales: { "q1:0": 0 },
      cargadoOF: 420_000,
      pagadoOF: 390_000,
    });
    if (!r.ok) throw new Error(r.error);
    expect(r.value.adicionales).toEqual([{ clave: "q1:0", descripcion: "Base Cromada", antes: 30_000, despues: 0, accion: "anular", cargoId: "ad" }]);
    expect(r.value).toMatchObject({ cargoAntes: 270_000, cargoDespues: 240_000, purchaseCostDespues: 240_000, deudaDespues: 0, cambioGanancia: 30_000 });
  });

  it("un adicional sin cargo que recibe costo crea su cargo", () => {
    const r = planearEditarCostos({
      ...base,
      costoNuevo: 370_000,
      adicionales: [{ clave: "q1:0", descripcion: "Brazos", costo: 0, cargo: null }],
      costosAdicionales: { "q1:0": 20_000 },
      pagadoOF: 0,
    });
    if (!r.ok) throw new Error(r.error);
    expect(r.value.adicionales[0].accion).toBe("crear");
    expect(r.value).toMatchObject({ cargoDespues: 390_000, purchaseCostDespues: 390_000, cambioGanancia: -20_000 });
  });

  it("bloqueos: sin cambios, más pagado, cargo de adicional con abono, stock o cancelada", () => {
    expect(planearEditarCostos({ ...base, costoNuevo: 370_000 })).toEqual({ ok: false, error: "No cambiaste ningún costo." });
    expect(planearEditarCostos({ ...base, costoNuevo: 300_000 }).ok).toBe(false);
    const conAbono = planearEditarCostos({
      ...base,
      adicionales: [{ clave: "a", descripcion: "Base", costo: 30_000, cargo: { id: "x", amount: 30_000, abonosQueLoSaldan: 1 } }],
      costosAdicionales: { a: 0 },
    });
    expect(conAbono).toMatchObject({ ok: false, error: expect.stringMatching(/abono/) });
    expect(planearEditarCostos({ ...base, fulfillmentMode: "STOCK" }).ok).toBe(false);
    expect(planearEditarCostos({ ...base, saleStatus: "CANCELLED" }).ok).toBe(false);
  });
});
