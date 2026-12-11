import { describe, expect, it } from "vitest";
import { HOME_CATEGORY_LINKS, HOME_HERO_SUBTITLE } from "./home-category-links";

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
