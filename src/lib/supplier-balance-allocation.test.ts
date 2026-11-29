import { describe, expect, it } from "vitest";
import { repartirAbono } from "./supplier-balance-allocation";

describe("repartirAbono", () => {
  it("ORD-123: 800.000 sobre un combo de 1.030.000 → abono parcial de 800.000 (falta 230.000)", () => {
    const r = repartirAbono([{ id: "combo", monto: 1_030_000, pagado: false }], 800_000);
    expect([...r.pagados]).toEqual([]);
    expect(r.parcial).toEqual({ id: "combo", monto: 800_000 });
  });

  it("ORD-116: 1.740.000 cubre escalera y butaco y deja 240.000 abonados al siguiente", () => {
    const r = repartirAbono(
      [
        { id: "divan", monto: 1_320_000, pagado: false },
        { id: "carrito", monto: 660_000, pagado: false },
        { id: "escalera", monto: 240_000, pagado: false },
        { id: "butaco", monto: 1_260_000, pagado: false },
      ],
      1_740_000,
    );
    // Igual que antes: lo que alcanza completo queda pagado en orden.
    expect([...r.pagados]).toEqual(["divan", "escalera"]);
    expect(r.parcial).toEqual({ id: "carrito", monto: 180_000 });
  });

  it("los ya pagados no reciben abono; sin sobrante no hay parcial", () => {
    const r = repartirAbono(
      [
        { id: "a", monto: 100, pagado: true },
        { id: "b", monto: 200, pagado: false },
      ],
      200,
    );
    expect([...r.pagados]).toEqual(["b"]);
    expect(r.parcial).toBeNull();
    expect(repartirAbono([{ id: "a", monto: 100, pagado: false }], 0).parcial).toBeNull();
  });
});
