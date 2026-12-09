import { describe, expect, it } from "vitest";
import { buildBarberiaBlocks } from "./barberia-page";
import { categorySeoParagraphText } from "./category-seo-content";
import { PELUQUERIA_BLOCKS, PELUQUERIA_PATH, PELUQUERIA_SEO } from "./peluqueria-page";

const seo = PELUQUERIA_SEO;
const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

describe("página muebles para peluquería", () => {
  it("ruta, título, H1 y descripción pedidos", () => {
    expect(PELUQUERIA_PATH).toBe("/muebles-para-peluqueria");
    expect(seo.title.startsWith("Muebles para peluquería")).toBe(true);
    expect(seo.title.length).toBeLessThanOrEqual(65);
    expect(seo.h1).toBe("Muebles para peluquería");
    expect(seo.description.length).toBeGreaterThanOrEqual(140);
    expect(seo.description.length).toBeLessThanOrEqual(160);
    expect(seo.description).toContain("Envío gratis");
    expect(seo.faq).toHaveLength(3);
  });

  it("texto de 120 a 180 palabras, con sus palabras; sin cifras ni plata", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(180);
    for (const text of ["sillas", "lavacabezas", "tocador", "auxiliar", "recepción", "mobiliario para peluquería"]) {
      expect(body).toContain(text);
    }
    const all = [seo.title, seo.description, body, ...seo.faq!.flatMap((item) => [item.question, item.answer])].join(" ");
    expect(all).not.toMatch(/\$|\d/);
  });

  it("enlaza a cada categoría del sector y a las páginas hermanas", () => {
    for (const href of [
      "/sillas-hidraulicas",
      "/sillas-neumaticas",
      "/lavacabezas-fibra-de-vidrio",
      "/lavacabezas-en-porcelana",
      "/tocadores-camerino",
      "/auxiliares-de-peluqueria",
      "/recepciones",
      "/salas-de-espera",
      "/muebles-para-barberia",
      "/muebles-para-salon-de-belleza",
    ]) {
      expect(hrefs).toContain(href);
    }
  });
});

describe("bloques de productos de peluquería", () => {
  const p = (name: string, slug: string) => ({ name, category: { slug } });

  it("orden fijo, solo peluquería (sin uñas, spa ni barbería)", () => {
    const blocks = buildBarberiaBlocks(
      [
        p("Sala", "salas-de-espera"),
        p("Recepción", "recepciones"),
        p("Carrito", "auxiliares-de-peluqueria"),
        p("Mesa", "mesa-manicura"),
        p("Camilla", "camilla"),
        p("Lavacabezas", "lavacabezas-en-porcelana"),
        p("Tocador", "tocadores-camerino"),
        p("Hidráulica", "sillas-hidraulicas"),
        p("Barbero", "sillas-de-barberia"),
      ],
      PELUQUERIA_BLOCKS,
    );
    expect(blocks.map((b) => b.key)).toEqual([
      "sillas",
      "tocadores-camerino",
      "lavacabezas",
      "auxiliares-de-peluqueria",
      "recepciones",
      "salas-de-espera",
    ]);
    expect(blocks.flatMap((b) => b.products).map((x) => x.name)).not.toContain("Mesa");
  });
});
