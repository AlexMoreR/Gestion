import { describe, expect, it } from "vitest";
import {
  SPA_MASAJES_PATH,
  SPA_MASAJES_PRODUCTS_PER_BLOCK,
  SPA_MASAJES_SEO,
  buildSpaMasajesBlocks,
} from "./spa-masajes-page";
import { categorySeoParagraphText } from "./category-seo-content";

const seo = SPA_MASAJES_SEO;
const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

describe("página muebles para spa", () => {
  it("dirección, título, H1 y descripción pedidos", () => {
    expect(SPA_MASAJES_PATH).toBe("/muebles-para-spa");
    expect(seo.title).toBe("Muebles para spa y estética | Magilus");
    expect(seo.h1).toBe("Muebles para spa y estética");
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.faq).toHaveLength(3);
  });

  it("texto de 200 a 300 palabras con las frases buscadas, sin cifras, plata, envíos, garantías ni ciudades", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(300);
    expect(body.toLowerCase()).toContain("muebles para spa");
    expect(body.toLowerCase()).toContain("muebles para spa de masajes");
    const all = [seo.description, body, ...seo.faq!.flatMap((item) => [item.question, item.answer])].join(" ");
    expect(all).not.toMatch(/\$|\d|gratis|envío|garantía|Cali|Bogotá/i);
  });

  it("los párrafos enlazan a las categorías pedidas", () => {
    expect(hrefs).toEqual([
      "/camilla",
      "/camilla-para-pestanas",
      "/combo-de-camillas",
      "/auxiliares-de-estetica",
      "/salas-de-espera",
      "/recepciones",
    ]);
  });
});

describe("bloques de productos", () => {
  const p = (name: string, slug: string) => ({ name, category: { slug } });

  it("orden fijo, sin bloques vacíos ni categorías ajenas", () => {
    const blocks = buildSpaMasajesBlocks([
      p("Auxiliar", "auxiliares-de-estetica"),
      p("Camilla B", "camilla"),
      p("Silla", "sillas-de-barberia"),
      p("Camilla A", "camilla"),
    ]);
    expect(blocks.map((b) => [b.title, b.href])).toEqual([
      ["Camillas para spa y masaje", "/camilla"],
      ["Auxiliares de estética", "/auxiliares-de-estetica"],
    ]);
    expect(blocks[0].products.map((x) => x.name)).toEqual(["Camilla A", "Camilla B"]);
    expect(blocks[1].products).toHaveLength(1);
  });

  it(`máximo ${SPA_MASAJES_PRODUCTS_PER_BLOCK} productos por bloque; sin productos, sin bloques`, () => {
    const many = Array.from({ length: 7 }, (_, i) => p(`Combo ${i}`, "combo-de-camillas"));
    expect(buildSpaMasajesBlocks(many)[0].products).toHaveLength(SPA_MASAJES_PRODUCTS_PER_BLOCK);
    expect(buildSpaMasajesBlocks([])).toEqual([]);
  });
});
