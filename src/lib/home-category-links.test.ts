import { describe, expect, it } from "vitest";
import { HOME_CATEGORY_LINKS, HOME_HERO_SUBTITLE, pickHomeHeroProduct } from "./home-category-links";

describe("enlaces del inicio (SEO)", () => {
  it("conservan exactamente los mismos href y textos ancla de las líneas «¿Tienes…?»", () => {
    expect(HOME_CATEGORY_LINKS.map(({ href, text }) => [href, text])).toEqual([
      ["/camilla-para-pestanas", "camillas para pestañas"],
      ["/muebles-para-spa-de-unas", "muebles para spa de uñas"],
      ["/mesa-manicura", "mesas de manicura"],
      ["/muebles-para-barberia", "muebles para barbería"],
      ["/muebles-para-spa", "muebles para spa"],
      ["/muebles-para-salon-de-belleza", "muebles para salón de belleza"],
      ["/muebles-para-peluqueria", "muebles para peluquería"],
    ]);
  });

  it("el subtítulo dice fabricantes a nivel nacional y no nombra ciudades", () => {
    expect(HOME_HERO_SUBTITLE).toContain("Fabricantes a nivel nacional");
    expect(HOME_HERO_SUBTITLE).not.toMatch(/Cali|Bogot/);
  });
});

describe("foto de arriba del inicio", () => {
  const silla = { code: "SIL001", thumbnailUrl: "/uploads/products/silla.webp" };
  const mesa = { code: "MES001", thumbnailUrl: "/uploads/products/mesa.webp" };

  it("elige el Combo Camillas (CMB005) si tiene foto", () => {
    const combo = { code: "cmb005", thumbnailUrl: "/uploads/products/combo.webp" };
    expect(pickHomeHeroProduct([silla, combo, mesa])).toBe(combo);
  });

  it("si el combo no tiene foto, elige el primer producto con foto", () => {
    const comboSinFoto = { code: "CMB005", thumbnailUrl: " " };
    expect(pickHomeHeroProduct([comboSinFoto, { code: "X", thumbnailUrl: null }, mesa, silla])).toBe(mesa);
  });

  it("si ninguno tiene foto, no devuelve producto", () => {
    expect(pickHomeHeroProduct([{ code: "CMB005", thumbnailUrl: "" }, { code: "X", thumbnailUrl: null }])).toBeNull();
    expect(pickHomeHeroProduct([])).toBeNull();
  });
});
