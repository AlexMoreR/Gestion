import { describe, expect, it } from "vitest";
import {
  batchDispatchBlocker,
  batchPaymentError,
  batchPaymentNote,
  batchPaymentTotals,
  type BatchDispatchState,
} from "./dispatch-batch-payment";

const lines = [
  { dispatchId: "a", amount: 205_500 },
  { dispatchId: "b", amount: 205_500 },
  { dispatchId: "c", amount: 154_200 },
];

const ok: BatchDispatchState = {
  deliveryType: "SHIPPING",
  status: "SHIPPED",
  orderStatus: "DISPATCHED",
  shippingCost: null,
  paidLegs: 0,
  carrierSupplierId: "rayo",
};

describe("pago de varias guías", () => {
  it("el caso de Ingrid cuadra: 565.200 = 205.500 + 205.500 + 154.200", () => {
    expect(batchPaymentError({ total: 565_200, lines })).toBeNull();
    expect(batchPaymentTotals(565_200, lines)).toEqual({ sum: 565_200, difference: 0 });
    expect(batchPaymentNote({ dispatchCodes: ["DSP-1", "DSP-2", "DSP-3"], total: 565_200, sum: 565_200 })).not.toMatch(
      /Ajuste/,
    );
  });

  it("si sobra o falta plata no se reparte: queda como ajuste en la nota", () => {
    expect(batchPaymentTotals(570_000, lines).difference).toBe(4_800);
    expect(batchPaymentNote({ dispatchCodes: ["DSP-1"], total: 570_000, sum: 565_200 })).toMatch(/se pagó \$4\.800 de más/);
    expect(batchPaymentNote({ dispatchCodes: ["DSP-1"], total: 560_000, sum: 565_200 })).toMatch(/faltaron \$5\.200/);
  });

  it("la nota no nombra órdenes (el revisor la marcaría como pago sin orden)", () => {
    expect(batchPaymentNote({ dispatchCodes: ["DSP-00012"], total: 1, sum: 1 })).not.toMatch(/ORD-/);
  });

  it("rechaza datos malos", () => {
    expect(batchPaymentError({ total: 1, lines: [] })).toMatch(/al menos una/);
    expect(batchPaymentError({ total: 1, lines: [lines[0], lines[0]] })).toMatch(/repetida/);
    expect(batchPaymentError({ total: 1, lines: [{ dispatchId: "a", amount: 0 }] })).toMatch(/valor de cada guía/);
    expect(batchPaymentError({ total: 0, lines })).toMatch(/total/);
  });

  it("solo entran envíos sin costo, vivos y de la misma transportadora (o sin transportadora)", () => {
    expect(batchDispatchBlocker(ok, "rayo")).toBeNull();
    expect(batchDispatchBlocker({ ...ok, carrierSupplierId: null, shippingCost: 0 }, "rayo")).toBeNull();
    expect(batchDispatchBlocker({ ...ok, shippingCost: 205_500 }, "rayo")).toMatch(/ya tiene/);
    expect(batchDispatchBlocker({ ...ok, paidLegs: 1 }, "rayo")).toMatch(/ya tiene/);
    expect(batchDispatchBlocker({ ...ok, carrierSupplierId: "olt" }, "rayo")).toMatch(/otra transportadora/);
    expect(batchDispatchBlocker({ ...ok, status: "CANCELLED" }, "rayo")).toMatch(/cancelado/);
    expect(batchDispatchBlocker({ ...ok, orderStatus: "CANCELLED" }, "rayo")).toMatch(/cancelado/);
    expect(batchDispatchBlocker({ ...ok, deliveryType: "PICKUP" }, "rayo")).toMatch(/transportadora/);
  });
});
