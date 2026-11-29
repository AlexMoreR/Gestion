import { describe, expect, it } from "vitest";
import { getOrderDisplayState } from "./orders";

describe("getOrderDisplayState", () => {
  it("COMPLETED con 1 producto reversado → Entregado parcial en ámbar", () => {
    const state = getOrderDisplayState("COMPLETED", { deliveryType: "SHIPPING", status: "DELIVERED" }, 1);
    expect(state.label).toBe("Entregada parcial – 1 sin entregar");
    expect(state.className).toContain("amber");
  });
  it("COMPLETED sin reversas → Entregada", () => {
    expect(getOrderDisplayState("COMPLETED", { deliveryType: "SHIPPING", status: "DELIVERED" }, 0).label).toBe(
      "Entregada",
    );
    expect(getOrderDisplayState("COMPLETED", null).label).toBe("Entregada");
  });
  it("DISPATCHED por envío sigue igual que antes", () => {
    expect(getOrderDisplayState("DISPATCHED", { deliveryType: "SHIPPING", status: "SHIPPED" }, 2).label).toBe(
      "Enviada",
    );
  });
});
