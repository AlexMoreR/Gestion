import { describe, expect, it } from "vitest";
import { categorySeoParagraphText, getCategorySeoContent } from "./category-seo-content";
import { getProductSeoContent } from "./product-seo-content";
import { SPA_UNAS_PATH } from "./spa-unas-page";
import { GUIA_SALON_UNAS } from "./guia-salon-unas";

const g = GUIA_SALON_UNAS;
const allParagraphs = [...g.intro, ...g.sections.flatMap((s) => s.paragraphs), g.closing];
// Texto visible: H1, subtítulos, párrafos y preguntas frecuentes.
const visible = [
  g.h1,
  ...g.sections.map((s) => s.heading),
  ...allParagraphs.map(categorySeoParagraphText),
  ...g.faq.flatMap((f) => [f.question, f.answer]),
].join(" ");
const hrefs = allParagraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

describe("guía cómo montar un salón de uñas", () => {
  it("título de la tarjeta, H1 igual y descripción dentro del largo de Google", () => {
    expect(g.title).toBe("Cómo montar un salón de uñas: muebles que necesitas | Magilus");
    expect(g.h1).toBe(g.title);
    expect(g.description.length).toBeLessThanOrEqual(155);
    expect(g.path).toBe("/guias/como-montar-un-salon-de-unas");
  });

  it("al menos 500 palabras visibles, sin cifras ni promesas", () => {
    const words = visible.match(/[\p{L}\d]+/gu) ?? [];
    expect(words.length).toBeGreaterThanOrEqual(500);
    expect(visible).not.toMatch(/\d|\$/);
    expect(visible).not.toMatch(/precio|garantía|gratis|descuento/i);
  });

  it("nombra los muebles pedidos", () => {
    const text = visible.toLowerCase();
    for (const mueble of ["mesa de manicura", "esmaltero", "tarima", "butaco", "auxiliar", "sala de espera"]) {
      expect(text).toContain(mueble);
    }
  });

  it("enlaza a las categorías de uñas, a spa de uñas y a las fichas MMV, que existen en el código", () => {
    for (const href of [
      "/mesa-manicura",
      "/esmalteros",
      "/tarimas-pedicure",
      "/butacos-mani-y-pedy",
      SPA_UNAS_PATH,
      "/mesa-manicura/mesa-manicura-mmv10",
      "/mesa-manicura/mesa-manicura-mmv004",
    ]) {
      expect(hrefs).toContain(href);
    }
    for (const href of hrefs) {
      if (href === SPA_UNAS_PATH || href.startsWith("/guias/")) continue;
      const [category, product] = href.slice(1).split("/");
      expect(getCategorySeoContent(category)).not.toBeNull();
      if (product) expect(getProductSeoContent(product)).not.toBeNull();
    }
  });
});
