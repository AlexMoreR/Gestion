import { describe, expect, it } from "vitest";
import { categorySeoParagraphText } from "./category-seo-content";
import { isLashCamilla, LASH_CAMILLAS_SEO, pickLashCamillas } from "./lash-camillas-page";

const camilla = { slug: "camilla" };

describe("página camilla para pestañas", () => {
  it("toma las camillas para pestañas y deja fuera lo demás", () => {
    expect(isLashCamilla({ slug: "camilla-curva-lashista-cav14", name: "Camilla curva lashista", category: camilla })).toBe(true);
    expect(isLashCamilla({ slug: "camilla-hidraulica-cav16", name: "Camilla hidráulica", category: camilla })).toBe(true);
    expect(isLashCamilla({ slug: "x", name: "Combo Camilla Lashista", category: { slug: "combo-de-camillas" } })).toBe(true);
    expect(isLashCamilla({ slug: "y", name: "Camilla fija de madera", category: camilla })).toBe(false);
    // Un auxiliar con "lashista" en el nombre no es camilla.
    expect(isLashCamilla({ slug: "z", name: "Carrito lashista", category: { slug: "auxiliares-de-peluqueria" } })).toBe(false);
  });

  it("pone la CAV14 primero y el resto por nombre", () => {
    const list = pickLashCamillas([
      { slug: "b", name: "Combo Camilla Lashista", category: { slug: "combo-de-camillas" } },
      { slug: "camilla-hidraulica-cav16", name: "Camilla hidráulica", category: camilla },
      { slug: "camilla-curva-lashista-cav14", name: "Camilla curva lashista", category: camilla },
      { slug: "c", name: "Camilla fija", category: camilla },
    ]);
    expect(list.map((p) => p.slug)).toEqual(["camilla-curva-lashista-cav14", "camilla-hidraulica-cav16", "b"]);
  });

  it("textos dentro del largo de Google, sin precios escritos a mano", () => {
    expect(LASH_CAMILLAS_SEO.description.length).toBeLessThanOrEqual(155);
    expect(LASH_CAMILLAS_SEO.title.length).toBeLessThanOrEqual(60);
    const text = LASH_CAMILLAS_SEO.paragraphs.map(categorySeoParagraphText).join(" ") + LASH_CAMILLAS_SEO.description;
    expect(text).not.toMatch(/\$|\d{3}\.\d{3}|toda colombia/i);
    expect(text).toContain("envío gratis a ciudades principales");
  });

  it("la CAV14 se enlaza como 'camilla curva lashista' y la colección se compara con /camilla y combos", () => {
    const links = LASH_CAMILLAS_SEO.paragraphs.flat().filter((s) => typeof s !== "string");
    expect(links).toEqual([
      { text: "camilla curva lashista", href: "/camilla/camilla-curva-lashista-cav14" },
      { text: "camillas", href: "/camilla" },
      { text: "combo de camillas", href: "/combo-de-camillas" },
    ]);
  });

  it("descripción, H1 y primer párrafo con las búsquedas del mapa v2", () => {
    const { description, descriptionWithPrice, h1, paragraphs } = LASH_CAMILLAS_SEO;
    expect(descriptionWithPrice!.replace("{desde}", "$1.234.000").length).toBeLessThanOrEqual(155);
    const both = `${description} ${descriptionWithPrice}`;
    for (const word of ["camilla pestañas curva", "camilla curva lashista", "silla camilla para pestañas", "cama lashista curva"]) {
      expect(both.toLowerCase()).toContain(word);
    }
    expect(h1.toLowerCase()).toContain("camilla curva para pestañas");
    const p1 = categorySeoParagraphText(paragraphs[0]);
    expect(p1).toContain("camilla lashista");
    expect(p1).toContain("silla camilla");
  });

  it("texto de 150 a 250 palabras, en singular y plural, y 3 preguntas: medidas, acabados y garantía", () => {
    const body = LASH_CAMILLAS_SEO.paragraphs.map(categorySeoParagraphText).join(" ");
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(150);
    expect(words).toBeLessThanOrEqual(250);
    expect(body).toContain("camillas para pestañas");
    const faq = LASH_CAMILLAS_SEO.faq!;
    expect(faq).toHaveLength(3);
    expect(faq[0].question).toContain("medidas");
    expect(faq[0].answer).toContain("ficha");
    expect(faq[1].question).toContain("acabados");
    expect(faq[1].answer).toContain("asesora");
    expect(faq[2].answer).toContain("1 año");
  });
});
