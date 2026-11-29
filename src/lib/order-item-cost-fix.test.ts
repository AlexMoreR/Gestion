import { describe, expect, it } from "vitest";
import { planearCorreccionCosto, validarCorreccionCosto, type DatosCorreccionCosto } from "./order-item-cost-fix";

// El caso de la ORD-114: camilla a 370.000, se compró a 340.000 y ya se pagaron 340.000.
const base = (cambios: Partial<DatosCorreccionCosto> = {}): DatosCorreccionCosto => ({
  orderType: "SALE",
  orderStatus: "IN_PRODUCTION",
  saleStatus: "ACTIVE",
  fulfillmentMode: "MANUFACTURE",
  confirmedSupplierId: "p20",
  esCombo: false,
  cantidad: 1,
  costoActual: 370_000,
  costoNuevo: 340_000,
  cargosDeLinea: [{ id: "c1", amount: 370_000 }],
  cargadoOF: 370_000,
  pagadoOF: 340_000,
  ...cambios,
});

describe("validarCorreccionCosto", () => {
  it("exige motivo de 3 letras o más", () => {
    expect(validarCorreccionCosto({ costo: "340000", motivo: " ab " })).toMatchObject({ ok: false, error: expect.stringMatching(/motivo/) });
    expect(validarCorreccionCosto({ costo: "340000", motivo: "Se compró a 340" })).toEqual({
      ok: true,
      value: { costo: 340_000, motivo: "Se compró a 340" },
    });
  });

  it("rechaza costo vacío, 0, negativo o no numérico", () => {
    for (const costo of ["", "0", "-5", "abc", "30000000"]) {
      expect(validarCorreccionCosto({ costo, motivo: "motivo" }).ok).toBe(false);
    }
  });
});

describe("planearCorreccionCosto", () => {
  it("370.000 → 340.000: el mismo cargo baja a 340.000 y la deuda pasa de 30.000 a 0", () => {
    const plan = planearCorreccionCosto(base());
    expect(plan).toEqual({
      ok: true,
      value: {
        cargoId: "c1",
        costoAntes: 370_000,
        costoDespues: 340_000,
        cargoAntes: 370_000,
        cargoDespues: 340_000,
        deudaAntes: 30_000,
        deudaDespues: 0,
        cambioGanancia: 30_000,
        quedaPagada: true,
      },
    });
  });

  it("con cantidad 2 el cargo cambia por las dos unidades", () => {
    const plan = planearCorreccionCosto(base({ cantidad: 2, cargosDeLinea: [{ id: "c1", amount: 740_000 }], cargadoOF: 740_000, pagadoOF: 0 }));
    expect(plan.ok && plan.value).toMatchObject({ cargoDespues: 680_000, deudaDespues: 680_000, cambioGanancia: 60_000, quedaPagada: false });
  });

  it("costo igual al actual no hace nada", () => {
    expect(planearCorreccionCosto(base({ costoNuevo: 370_000 }))).toMatchObject({ ok: false, error: expect.stringMatching(/igual/) });
  });

  it("si ya se pagó más de lo que quedaría cargado, se bloquea", () => {
    const plan = planearCorreccionCosto(base({ costoNuevo: 300_000 }));
    expect(plan).toMatchObject({ ok: false, error: expect.stringMatching(/ya se le pagaron \$340\.000/) });
  });

  it("pagado en parte por debajo del monto nuevo: se puede", () => {
    const plan = planearCorreccionCosto(base({ pagadoOF: 200_000 }));
    expect(plan.ok && plan.value).toMatchObject({ deudaAntes: 170_000, deudaDespues: 140_000, quedaPagada: false });
  });

  it("orden o venta cancelada, stock, sin confirmar o combo: se bloquea", () => {
    expect(planearCorreccionCosto(base({ orderStatus: "CANCELLED" })).ok).toBe(false);
    expect(planearCorreccionCosto(base({ saleStatus: "CANCELLED" })).ok).toBe(false);
    expect(planearCorreccionCosto(base({ orderType: "PURCHASE", saleStatus: null })).ok).toBe(false);
    expect(planearCorreccionCosto(base({ fulfillmentMode: "STOCK" })).ok).toBe(false);
    expect(planearCorreccionCosto(base({ confirmedSupplierId: null })).ok).toBe(false);
    expect(planearCorreccionCosto(base({ esCombo: true })).ok).toBe(false);
  });

  it("sin cargo o con dos cargos de compra no adivina cuál editar", () => {
    expect(planearCorreccionCosto(base({ cargosDeLinea: [] }))).toMatchObject({ ok: false, error: expect.stringMatching(/no tiene cargo/) });
    expect(
      planearCorreccionCosto(base({ cargosDeLinea: [{ id: "a", amount: 1 }, { id: "b", amount: 2 }] })),
    ).toMatchObject({ ok: false, error: expect.stringMatching(/más de un cargo/) });
  });

  it("entregada (COMPLETED) sí se permite", () => {
    expect(planearCorreccionCosto(base({ orderStatus: "COMPLETED" })).ok).toBe(true);
  });
});
