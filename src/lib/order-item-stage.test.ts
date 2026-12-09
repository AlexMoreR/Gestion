import { describe, expect, it } from "vitest";
import { itemPrincipal, stageOf } from "./order-item-stage";

const base = {
  isConfirmed: false,
  isRecogido: false,
  isDespachado: false,
  isDeliveryReversed: false,
  requiresManufacturing: true,
};
const item = (id: string, extra: Partial<typeof base> = {}) => ({ id, ...base, ...extra });

describe("itemPrincipal", () => {
  it("sin confirmar de fabricación da Fabricar; de stock, Confirmar", () => {
    expect(itemPrincipal([item("a")], false)).toMatchObject({ accion: "fabricar", item: { id: "a" } });
    expect(itemPrincipal([item("a", { requiresManufacturing: false })], false)?.accion).toBe("confirmar");
  });

  it("confirmado sin recoger da Recoger; recogido da Despachar", () => {
    expect(itemPrincipal([item("a", { isConfirmed: true })], false)?.accion).toBe("recoger");
    expect(itemPrincipal([item("a", { isConfirmed: true, isRecogido: true })], false)?.accion).toBe("despachar");
  });

  it("escoge el primer pendiente de la lista, saltando lo despachado", () => {
    const listo = item("a", { isConfirmed: true, isRecogido: true, isDespachado: true });
    const res = itemPrincipal([listo, item("b", { isConfirmed: true }), item("c")], false);
    expect(res).toMatchObject({ accion: "recoger", item: { id: "b" } });
  });

  it("todo despachado o la orden cancelada: ninguna acción", () => {
    const listo = item("a", { isConfirmed: true, isRecogido: true, isDespachado: true });
    expect(itemPrincipal([listo], false)).toBeNull();
    expect(itemPrincipal([item("a")], true)).toBeNull();
    expect(itemPrincipal([], false)).toBeNull();
  });

  it("entrega reversada sin nada pendiente da Registrar entrega", () => {
    const reversado = item("a", { isConfirmed: true, isRecogido: true, isDespachado: true, isDeliveryReversed: true });
    expect(itemPrincipal([reversado], false)?.accion).toBe("entregar");
  });

  it("stageOf sigue la regla de la tabla", () => {
    expect(stageOf(item("a"))).toBe("fabricar");
    expect(stageOf(item("a", { isConfirmed: true, isRecogido: true, isDespachado: true }))).toBe("done");
  });
});
