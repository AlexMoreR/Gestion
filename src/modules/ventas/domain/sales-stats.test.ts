import { describe, expect, it } from "vitest";
import { agruparVentas, periodosComparables, sumarDiasClave, variacionPct } from "./sales-stats";

// Mediodía en Colombia de un día AAAA-MM-DD.
const dia = (d: string) => new Date(`${d}T12:00:00-05:00`);

describe("periodosComparables", () => {
  it("noviembre 1–28 contra octubre 1–28", () => {
    expect(periodosComparables("2026-11-28")).toEqual({
      actual: { desde: "2026-11-01", hasta: "2026-11-28" },
      anterior: { desde: "2026-10-01", hasta: "2026-10-28" },
    });
  });
  it("31 de marzo contra febrero completo; enero contra diciembre del año anterior", () => {
    expect(periodosComparables("2026-03-31").anterior).toEqual({ desde: "2026-02-01", hasta: "2026-02-28" });
    expect(periodosComparables("2027-01-15").anterior).toEqual({ desde: "2026-12-01", hasta: "2026-12-15" });
  });
});

describe("variacionPct", () => {
  it("sube, baja y sin base", () => {
    expect(variacionPct(1_100, 1_000)).toBe(10);
    expect(variacionPct(940, 1_000)).toBe(-6);
    expect(variacionPct(500, 0)).toBeNull();
  });
});

describe("agruparVentas", () => {
  const ventas = [
    { fecha: dia("2026-11-28"), monto: 989_000 },
    { fecha: dia("2026-11-28"), monto: 1_089_000 },
    { fecha: dia("2026-11-01"), monto: 949_000 },
    { fecha: dia("2026-10-15"), monto: 500_000 },
  ];

  it("diario: 28 barras que terminan hoy", () => {
    const barras = agruparVentas(ventas, "diario", "2026-11-28");
    expect(barras).toHaveLength(28);
    expect(barras[0].clave).toBe("2026-11-01");
    expect(barras[27]).toEqual({ clave: "2026-11-28", etiqueta: "nov 28", total: 2_078_000, cantidad: 2 });
    expect(barras[0].total).toBe(949_000);
  });

  it("semanal: 12 bloques de 7 días; mensual: 12 meses", () => {
    const semanas = agruparVentas(ventas, "semanal", "2026-11-28");
    expect(semanas).toHaveLength(12);
    expect(semanas[11]).toMatchObject({ clave: "2026-11-28", etiqueta: "nov 22", total: 2_078_000 });
    expect(semanas.reduce((s, b) => s + b.cantidad, 0)).toBe(4);
    const meses = agruparVentas(ventas, "mensual", "2026-11-28");
    expect(meses.map((m) => m.clave).slice(-2)).toEqual(["2026-10", "2026-11"]);
    expect(meses[11]).toMatchObject({ total: 3_027_000, cantidad: 3 });
  });

  it("sumarDiasClave cruza meses", () => {
    expect(sumarDiasClave("2026-11-01", -1)).toBe("2026-10-31");
  });
});
