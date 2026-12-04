import { describe, expect, it } from "vitest";
import { categorySeoParagraphText, getCategorySeoContent } from "./category-seo-content";
import { getProductSeoContent } from "./product-seo-content";
import { GUIA_CAMILLA_SPA, GUIA_CAMILLA_SPA_PATH } from "./guia-camilla-spa";

const g = GUIA_CAMILLA_SPA;
const allParagraphs = [...g.intro, ...g.sections.flatMap((s) => s.paragraphs)];
// Texto visible: H1, subtítulos y párrafos.
const visible = [g.h1, ...g.sections.map((s) => s.heading), ...allParagraphs.map(categorySeoParagraphText)].join(" ");
const hrefs = allParagraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

describe("guía cómo elegir una camilla para spa", () => {
  it("título exacto de la tarjeta y H1 igual", () => {
    expect(g.title).toBe("Cómo elegir una camilla para spa: fija, curva, tres cuerpos | Magilus");
    expect(g.h1).toBe(g.title);
    expect(g.description.length).toBeLessThanOrEqual(155);
    expect(g.path).toBe("/guias/como-elegir-camilla-para-spa");
  });

  it("texto visible de 500 a 700 palabras, sin cifras ni promesas", () => {
    const words = visible.match(/[\p{L}\d]+/gu) ?? [];
    expect(words.length).toBeGreaterThanOrEqual(500);
    expect(words.length).toBeLessThanOrEqual(700);
    expect(visible).not.toMatch(/\d|\$/);
    expect(visible).not.toMatch(/precio|garantía|gratis|descuento|días|semanas/i);
  });

  it("secciones pedidas: tipos, medidas y altura, tapizado y combo", () => {
    const headings = g.sections.map((s) => s.heading.toLowerCase());
    for (const h of ["tipos", "medidas y altura", "tapizado", "combo de camillas"]) {
      expect(headings.some((x) => x.includes(h))).toBe(true);
    }
    for (const type of ["camilla fija de madera", "camilla curva", "tres cuerpos", "camilla hidráulica"]) {
      expect(visible.toLowerCase()).toContain(type);
    }
  });

  it("enlaza a las categorías y a las fichas más vistas, que existen en el código", () => {
    for (const href of [
      "/camilla",
      "/combo-de-camillas",
      "/camilla-para-pestanas",
      "/camilla/camilla-fija-de-madera-con-cajones-cav11",
      "/camilla/camilla-hidraulica-cav16",
      "/camilla/camilla-curva-lashista-cav14",
    ]) {
      expect(hrefs).toContain(href);
    }
    for (const href of hrefs.filter((h) => h.startsWith("/camilla/"))) {
      expect(getProductSeoContent(href.replace("/camilla/", ""))).not.toBeNull();
    }
  });

  it("/camilla enlaza de vuelta a la guía", () => {
    const camilla = getCategorySeoContent("camilla")!;
    const links = camilla.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));
    expect(links).toContain(GUIA_CAMILLA_SPA_PATH);
  });
});
