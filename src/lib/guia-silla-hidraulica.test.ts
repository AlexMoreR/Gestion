import { describe, expect, it } from "vitest";
import { categorySeoParagraphText, getCategorySeoContent } from "./category-seo-content";
import { GUIA_SILLA_HIDRAULICA, GUIA_SILLA_HIDRAULICA_PATH, sillaFichaLinks } from "./guia-silla-hidraulica";

const g = GUIA_SILLA_HIDRAULICA;
const allParagraphs = [...g.intro, ...g.sections.flatMap((s) => s.paragraphs), g.closing];
// Texto visible: H1, subtítulos, párrafos y preguntas frecuentes.
const visible = [
  g.h1,
  ...g.sections.map((s) => s.heading),
  ...allParagraphs.map(categorySeoParagraphText),
  ...g.faq.flatMap((f) => [f.question, f.answer]),
].join(" ");
const hrefs = allParagraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

describe("guía cómo elegir una silla hidráulica para peluquería", () => {
  it("ruta, H1 con la búsqueda, título propio y descripción dentro del largo de Google", () => {
    expect(g.path).toBe("/guias/como-elegir-una-silla-hidraulica-para-peluqueria");
    expect(g.h1).toBe("Cómo elegir una silla hidráulica para peluquería");
    expect(g.title).not.toBe(getCategorySeoContent("sillas-hidraulicas")!.title);
    expect(g.description.length).toBeLessThanOrEqual(155);
  });

  it("texto visible de 600 a 800 palabras", () => {
    const words = visible.match(/[\p{L}\d]+/gu) ?? [];
    expect(words.length).toBeGreaterThanOrEqual(600);
    expect(words.length).toBeLessThanOrEqual(800);
  });

  it("sin cifras ni promesas", () => {
    expect(visible).not.toMatch(/\d|\$/);
    expect(visible).not.toMatch(/precio|garantía|gratis|descuento/i);
  });

  it("secciones pedidas: qué es, asiento y base, altura y giro, usos y errores", () => {
    const headings = g.sections.map((s) => s.heading.toLowerCase());
    for (const h of ["qué es", "asiento y la base", "altura y giro", "peluquería, barbería y estética", "errores"]) {
      expect(headings.some((x) => x.includes(h))).toBe(true);
    }
    expect(g.faq.length).toBeGreaterThanOrEqual(3);
  });

  it("enlaza a /sillas-hidraulicas y /sillas-de-barberia, y cada categoría existe", () => {
    expect(hrefs).toContain("/sillas-hidraulicas");
    expect(hrefs).toContain("/sillas-de-barberia");
    for (const href of hrefs) expect(getCategorySeoContent(href.slice(1))).not.toBeNull();
  });

  it("las fichas usan el slug real de la base, en orden de código y máximo 6", () => {
    const cat = { slug: "sillas-hidraulicas" };
    const products = Array.from({ length: 8 }, (_, i) => ({
      id: `c${i}`,
      slug: `silla-${8 - i}` as string | null,
      name: `Silla ${8 - i}`,
      code: `HIDRAU0${8 - i}`,
      category: cat,
    }));
    products.push({ id: "cx", slug: null, name: "Silla sin slug", code: "HIDRAU00", category: cat });
    const links = sillaFichaLinks(products);
    expect(links).toHaveLength(6);
    // Sin slug guardado, la misma ruta que arma la tienda (nombre-código-id).
    expect(links[0]).toEqual({ text: "Silla sin slug", href: "/sillas-hidraulicas/silla-sin-slug-hidrau00-cx" });
    expect(links[1]).toEqual({ text: "Silla 1", href: "/sillas-hidraulicas/silla-1" });
    expect(sillaFichaLinks([])).toEqual([]);
  });

  it("/sillas-hidraulicas enlaza de vuelta a la guía", () => {
    const seo = getCategorySeoContent("sillas-hidraulicas")!;
    const links = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));
    expect(links).toContain(GUIA_SILLA_HIDRAULICA_PATH);
  });
});
