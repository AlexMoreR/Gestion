import { describe, expect, it } from "vitest";
import { BARBERIA_PRODUCTS_PER_BLOCK, buildBarberiaBlocks } from "./barberia-page";
import { categorySeoParagraphText } from "./category-seo-content";
import { SALON_BELLEZA_BLOCKS, SALON_BELLEZA_PATH, SALON_BELLEZA_SEO } from "./salon-belleza-page";

const seo = SALON_BELLEZA_SEO;
const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

describe("página muebles para salón de belleza", () => {
  it("ruta, título, H1 y descripción pedidos", () => {
    expect(SALON_BELLEZA_PATH).toBe("/muebles-para-salon-de-belleza");
    expect(seo.title).toBe("Muebles para salón de belleza: peluquería, uñas y spa | Magilus");
    expect(seo.h1).toBe("Muebles para salón de belleza: peluquería, uñas y spa");
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.faq).toHaveLength(3);
  });

  it("texto de 200 a 300 palabras, con Cali, Bogotá y las palabras clave; sin cifras, plata, 'gratis' ni 'garantía'", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(300);
    for (const text of ["Cali", "Bogotá", "muebles para salón de belleza", "mobiliario para salón de belleza"]) {
      expect(body).toContain(text);
    }
    expect(body).toContain("muebles para peluquería");
    const all = [seo.title, seo.description, body, ...seo.faq!.flatMap((item) => [item.question, item.answer])].join(" ");
    expect(all).not.toMatch(/\$|\d|gratis|garantía/i);
  });

  it("enlaza a cada categoría y a las páginas de sector que existen", () => {
    for (const href of [
      "/sillas-hidraulicas",
      "/sillas-neumaticas",
      "/tocadores-camerino",
      "/lavacabezas-fibra-de-vidrio",
      "/lavacabezas-en-porcelana",
      "/mesa-manicura",
      "/camilla",
      "/recepciones",
      "/salas-de-espera",
      "/muebles-para-barberia",
      "/muebles-para-spa-de-unas",
    ]) {
      expect(hrefs).toContain(href);
    }
  });
});

describe("bloques de productos del salón", () => {
  const p = (name: string, slug: string) => ({ name, category: { slug } });
  const build = (products: ReturnType<typeof p>[]) => buildBarberiaBlocks(products, SALON_BELLEZA_BLOCKS);

  it("orden fijo, sillas y lavacabezas juntas, sin bloques vacíos ni categorías ajenas", () => {
    const blocks = build([
      p("Sala", "salas-de-espera"),
      p("Recepción", "recepciones"),
      p("Camilla", "camilla"),
      p("Mesa", "mesa-manicura"),
      p("Lavacabezas porcelana", "lavacabezas-en-porcelana"),
      p("Lavacabezas fibra", "lavacabezas-fibra-de-vidrio"),
      p("Tocador", "tocadores-camerino"),
      p("Neumática", "sillas-neumaticas"),
      p("Hidráulica", "sillas-hidraulicas"),
      p("SBV013", "sillas-de-barberia"),
    ]);
    expect(blocks.map((b) => b.key)).toEqual([
      "sillas",
      "tocadores-camerino",
      "lavacabezas",
      "mesa-manicura",
      "camilla",
      "recepciones",
      "salas-de-espera",
    ]);
    expect(blocks[0].products.map((x) => x.name)).toEqual(["Hidráulica", "Neumática"]);
    expect(blocks[2].products).toHaveLength(2);
    expect(blocks.flatMap((b) => b.products).some((x) => x.name === "SBV013")).toBe(false);
  });

  it(`un bloque sin productos no sale; máximo ${BARBERIA_PRODUCTS_PER_BLOCK} por bloque`, () => {
    const blocks = build([...Array.from({ length: 7 }, (_, i) => p(`Camilla ${i}`, "camilla")), p("X", "sillas-de-barberia")]);
    expect(blocks.map((b) => b.key)).toEqual(["camilla"]);
    expect(blocks[0].products).toHaveLength(BARBERIA_PRODUCTS_PER_BLOCK);
    expect(build([])).toEqual([]);
  });

  it("solo neumáticas enlaza a neumáticas", () => {
    expect(build([p("N", "sillas-neumaticas")])[0].href).toBe("/sillas-neumaticas");
  });
});
