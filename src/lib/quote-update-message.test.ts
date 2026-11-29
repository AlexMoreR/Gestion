import { describe, expect, it } from "vitest";
import { enlaceWhatsAppClienta, mensajeCotizacionActualizada } from "./quote-update-message";

const base = {
  code: "COT-00150",
  total: 1_200_000,
  abonado: 500_000,
  linkCotizacion: "https://magilus.com/cotizaciones/abc",
  linkFactura: "https://magilus.com/sales/xyz",
};

describe("mensajeCotizacionActualizada", () => {
  it("trae el nuevo total, lo abonado, el saldo y los dos links", () => {
    const texto = mensajeCotizacionActualizada(base);
    expect(texto).toContain("COT-150");
    expect(texto).toContain("Nuevo total: $1.200.000");
    expect(texto).toContain("Abonado: $500.000");
    expect(texto).toContain("Saldo pendiente: $700.000");
    expect(texto).toContain(base.linkCotizacion);
    expect(texto).toContain(base.linkFactura);
  });
  it("si el total queda por debajo de lo abonado, dice saldo a favor", () => {
    expect(mensajeCotizacionActualizada({ ...base, total: 400_000 })).toContain("Saldo a tu favor: $100.000");
  });
});

describe("enlaceWhatsAppClienta", () => {
  it("un celular de 10 dígitos lleva el 57 y el texto va codificado", () => {
    expect(enlaceWhatsAppClienta("300 111 2233", "Hola y más")).toBe("https://wa.me/573001112233?text=Hola%20y%20m%C3%A1s");
  });
  it("sin celular no hay enlace", () => {
    expect(enlaceWhatsAppClienta("", "x")).toBeNull();
    expect(enlaceWhatsAppClienta(null, "x")).toBeNull();
  });
});
