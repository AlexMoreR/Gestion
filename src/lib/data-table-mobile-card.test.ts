import { describe, expect, it } from "vitest";
import { pickMobileCardColumns } from "./data-table-mobile-card";

describe("pickMobileCardColumns", () => {
  it("sin mobileCard: primera columna de título, status de etiqueta, hasta 3 datos y el menú", () => {
    expect(pickMobileCardColumns(["cliente", "status", "documento", "telefono", "ciudad", "alta", "acciones"])).toEqual({
      title: "cliente",
      badge: "status",
      fields: ["documento", "telefono", "ciudad"],
      menu: "acciones",
    });
    expect(pickMobileCardColumns(["nombre", "monto", "actions"])).toEqual({
      title: "nombre",
      badge: null,
      fields: ["monto"],
      menu: "actions",
    });
  });

  it("con mobileCard: salen las columnas pedidas (las que no existen se ignoran)", () => {
    expect(
      pickMobileCardColumns(["code", "clientName", "status", "total", "createdAt", "acciones"], {
        title: "clientName",
        fields: ["total", "createdAt", "noExiste"],
      }),
    ).toEqual({ title: "clientName", badge: "status", fields: ["total", "createdAt"], menu: "acciones" });
  });
});
