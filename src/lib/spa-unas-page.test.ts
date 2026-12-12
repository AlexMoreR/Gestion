import { describe, expect, it } from "vitest";
import { categorySeoParagraphText, getCategorySeoContent } from "./category-seo-content";
import { SEDE_PAGES } from "./sede-pages";
import { buildSpaUnasBlocks, SPA_UNAS_PATH, SPA_UNAS_PRODUCTS_PER_BLOCK, SPA_UNAS_SEO } from "./spa-unas-page";

const seo = SPA_UNAS_SEO;
const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
const hrefs = (paragraphs: typeof seo.paragraphs) =>
  paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

describe("página muebles para spa de uñas", () => {
  it("título, H1 y descripción pedidos", () => {
    expect(SPA_UNAS_PATH).toBe("/muebles-para-spa-de-unas");
    // Título exacto pedido por el dueño (62 caracteres, 2 sobre el tope habitual de 60).
    expect(seo.title).toBe("Muebles para spa de uñas: mesas, poltronas y tarimas | Magilus");
    expect(seo.h1).toBe("Muebles para spa de uñas");
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.faq).toHaveLength(3);
  });

  it("texto de 200 a 300 palabras, con fabricantes a nivel nacional, sin cifras, plata ni 'gratis'", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(300);
    expect(body).toContain("fabricantes a nivel nacional");
    expect(body.toLowerCase()).toContain("muebles para spa de uñas");
    const all = [seo.title, seo.description, body, ...seo.faq!.map((item) => item.answer)].join(" ");
    expect(all).not.toMatch(/\$|\d|gratis|garantía de/i);
  });

  it("los párrafos enlazan a las categorías de uñas", () => {
    expect(hrefs(seo.paragraphs)).toEqual([
      "/mesa-manicura",
      "/poltronas-tipo-spa",
      "/tarimas-pedicure",
      "/butacos-mani-y-pedy",
      "/esmalteros",
    ]);
  });

  it("enlazan a la página: /mesa-manicura, /tarimas-pedicure y la sede de Bogotá", () => {
    for (const slug of ["mesa-manicura", "tarimas-pedicure"]) {
      expect(hrefs(getCategorySeoContent(slug)!.paragraphs)).toContain(SPA_UNAS_PATH);
    }
    expect(hrefs(SEDE_PAGES.bogota.paragraphs)).toContain(SPA_UNAS_PATH);
  });
});

describe("bloques de productos", () => {
  const p = (name: string, slug: string, categoryName = slug) => ({ name, category: { slug, name: categoryName } });

  it("orden fijo, combos por nombre con el slug de la base, sin bloques vacíos ni categorías ajenas", () => {
    const blocks = buildSpaUnasBlocks([
      p("Esmaltero pared", "esmalteros"),
      p("Combo mesa B", "combo-mesas-sillas", "COMBO MESAS Y SILLAS"),
      p("Mesa Z", "mesa-manicura"),
      p("Mesa A", "mesa-manicura"),
      p("Camilla", "camilla"),
      p("Combo camilla", "combo-de-camillas", "Combo de camillas"),
    ]);
    expect(blocks.map((b) => [b.key, b.href])).toEqual([
      ["mesa-manicura", "/mesa-manicura"],
      ["combos-mesa-y-sillas", "/combo-mesas-sillas"],
      ["esmalteros", "/esmalteros"],
    ]);
    expect(blocks[0].products.map((x) => x.name)).toEqual(["Mesa A", "Mesa Z"]);
  });

  it(`máximo ${SPA_UNAS_PRODUCTS_PER_BLOCK} productos por bloque; sin productos, sin bloques`, () => {
    const many = Array.from({ length: 7 }, (_, i) => p(`Tarima ${i}`, "tarimas-pedicure"));
    expect(buildSpaUnasBlocks(many)[0].products).toHaveLength(SPA_UNAS_PRODUCTS_PER_BLOCK);
    expect(buildSpaUnasBlocks([])).toEqual([]);
  });
});
