import { describe, expect, it } from "vitest";
import { BARBERIA_PATH, BARBERIA_PRODUCTS_PER_BLOCK, BARBERIA_SEO, buildBarberiaBlocks } from "./barberia-page";
import { categorySeoParagraphText, getCategorySeoContent } from "./category-seo-content";

const seo = BARBERIA_SEO;
const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
const hrefs = (paragraphs: typeof seo.paragraphs) =>
  paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

describe("página muebles para barbería", () => {
  it("título, H1 y descripción pedidos", () => {
    expect(BARBERIA_PATH).toBe("/muebles-para-barberia");
    // Título exacto pedido (65 caracteres, sobre el tope habitual de 60, como la página de uñas).
    expect(seo.title).toBe("Muebles para barbería: sillas, tocadores y lavacabezas | Magilus");
    expect(seo.h1).toBe("Muebles para barbería");
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.faq).toHaveLength(3);
  });

  it("texto de 200 a 300 palabras, 'fabricantes a nivel nacional', sin ciudades, cifras, plata ni 'gratis'", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(300);
    expect(body).toContain("fabricantes a nivel nacional");
    expect(body.toLowerCase()).toContain("muebles para barbería");
    const all = [seo.title, seo.description, body, ...seo.faq!.map((item) => item.answer)].join(" ");
    expect(all).not.toMatch(/\$|\d|gratis|garantía de|Cali|Bogotá/i);
  });

  it("los párrafos enlazan a las categorías de barbería", () => {
    expect(hrefs(seo.paragraphs)).toEqual([
      "/sillas-de-barberia",
      "/sillas-hidraulicas",
      "/tocadores-camerino",
      "/lavacabezas-fibra-de-vidrio",
      "/lavacabezas-en-porcelana",
      "/auxiliares-de-peluqueria",
    ]);
  });

  it("/sillas-de-barberia enlaza a la página", () => {
    expect(hrefs(getCategorySeoContent("sillas-de-barberia")!.paragraphs)).toContain(BARBERIA_PATH);
  });
});

describe("bloques de productos", () => {
  const p = (name: string, slug: string) => ({ name, category: { slug } });

  it("orden fijo, lavacabezas juntos, sin bloques vacíos ni categorías ajenas", () => {
    const blocks = buildBarberiaBlocks([
      p("Lavacabezas porcelana", "lavacabezas-en-porcelana"),
      p("SBV017", "sillas-de-barberia"),
      p("SBV013", "sillas-de-barberia"),
      p("Camilla", "camilla"),
      p("Lavacabezas fibra", "lavacabezas-fibra-de-vidrio"),
    ]);
    expect(blocks.map((b) => [b.key, b.href])).toEqual([
      ["sillas-de-barberia", "/sillas-de-barberia"],
      ["lavacabezas", "/lavacabezas-fibra-de-vidrio"],
    ]);
    expect(blocks[0].products.map((x) => x.name)).toEqual(["SBV013", "SBV017"]);
    expect(blocks[1].products).toHaveLength(2);
  });

  it(`máximo ${BARBERIA_PRODUCTS_PER_BLOCK} productos por bloque; sin productos, sin bloques`, () => {
    const many = Array.from({ length: 7 }, (_, i) => p(`Tocador ${i}`, "tocadores-camerino"));
    expect(buildBarberiaBlocks(many)[0].products).toHaveLength(BARBERIA_PRODUCTS_PER_BLOCK);
    expect(buildBarberiaBlocks([])).toEqual([]);
  });

  it("lavacabezas solo de porcelana enlaza a porcelana", () => {
    expect(buildBarberiaBlocks([p("L", "lavacabezas-en-porcelana")])[0].href).toBe("/lavacabezas-en-porcelana");
  });
});
