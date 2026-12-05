import { describe, expect, it } from "vitest";
import { categorySeoParagraphText, getCategorySeoContent } from "./category-seo-content";
import { getProductSeoContent } from "./product-seo-content";
import { GUIA_TARIMA_PEDICURE, GUIA_TARIMA_PEDICURE_PATH, tarimaFichaLinks } from "./guia-tarima-pedicure";

const g = GUIA_TARIMA_PEDICURE;
const allParagraphs = [...g.intro, ...g.sections.flatMap((s) => s.paragraphs), g.closing];
// Texto visible: H1, subtítulos, párrafos y preguntas frecuentes.
const visible = [
  g.h1,
  ...g.sections.map((s) => s.heading),
  ...allParagraphs.map(categorySeoParagraphText),
  ...g.faq.flatMap((f) => [f.question, f.answer]),
].join(" ");
const hrefs = allParagraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

describe("guía medidas de tarima para pedicure", () => {
  it("título del plan, H1 igual y descripción dentro del largo de Google", () => {
    expect(g.title).toBe("Medidas de tarima para pedicure: alto, ancho y fondo | Magilus");
    expect(g.h1).toBe(g.title);
    expect(g.description.length).toBeLessThanOrEqual(155);
    expect(g.path).toBe("/guias/medidas-de-tarima-para-pedicure");
  });

  it("sin cifras ni promesas: las medidas se leen en cada ficha", () => {
    expect(visible).not.toMatch(/\d|\$/);
    expect(visible).not.toMatch(/precio|garantía|gratis|descuento/i);
    expect(visible).toContain("Las medidas exactas de cada modelo están en su ficha técnica");
    const words = visible.match(/[\p{L}\d]+/gu) ?? [];
    expect(words.length).toBeGreaterThanOrEqual(500);
  });

  it("secciones pedidas: medidas, altura según clienta y sillón, madera, tarima más butaco y preguntas", () => {
    const headings = g.sections.map((s) => s.heading.toLowerCase());
    for (const h of ["medidas", "altura según la clienta y el sillón", "madera", "tarima más butaco"]) {
      expect(headings.some((x) => x.includes(h))).toBe(true);
    }
    for (const word of ["alto", "ancho", "fondo"]) expect(visible).toContain(word);
    expect(g.faq.length).toBeGreaterThanOrEqual(3);
  });

  it("enlaza a la categoría de tarimas y a los butacos", () => {
    expect(hrefs).toContain("/tarimas-pedicure");
    expect(hrefs).toContain("/butacos-mani-y-pedy");
    for (const href of hrefs) expect(getCategorySeoContent(href.slice(1))).not.toBeNull();
  });

  it("las fichas TPV usan el slug real de la base, en orden de código, sin otros productos", () => {
    const cat = { slug: "tarimas-pedicure" };
    const links = tarimaFichaLinks([
      { id: "c3", slug: "tarima-tres-tpv03", name: "Tarima tres", code: "TPV003", category: cat },
      { id: "c1", slug: "tarima-para-pedicure-tpv01", name: "Tarima uno", code: "TPV001", category: cat },
      { id: "c9", slug: "butaco-x", name: "Butaco", code: "BTV001", category: cat },
      { id: "c4", slug: null, name: "Tarima sin slug", code: "TPV014", category: cat },
    ]);
    expect(links).toEqual([
      { text: "Tarima uno", href: "/tarimas-pedicure/tarima-para-pedicure-tpv01" },
      { text: "Tarima tres", href: "/tarimas-pedicure/tarima-tres-tpv03" },
      // Sin slug guardado, la misma ruta que arma la tienda (nombre-código-id).
      { text: "Tarima sin slug", href: "/tarimas-pedicure/tarima-sin-slug-tpv014-c4" },
    ]);
    // La única ficha TPV con texto fijo en el código existe con ese slug.
    expect(getProductSeoContent("tarima-para-pedicure-tpv01")).not.toBeNull();
  });

  it("/tarimas-pedicure enlaza de vuelta a la guía", () => {
    const seo = getCategorySeoContent("tarimas-pedicure")!;
    const links = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));
    expect(links).toContain(GUIA_TARIMA_PEDICURE_PATH);
  });
});
