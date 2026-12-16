import { describe, expect, it } from "vitest";
import { categorySeoParagraphText } from "./category-seo-content";
import { GUIA_CAMILLA_PESTANAS as g } from "./guia-camilla-pestanas";

const paragraphs = [...g.intro, ...g.sections.flatMap((s) => s.paragraphs), g.closing];
const visible = [
  g.h1,
  ...g.sections.map((s) => s.heading),
  ...paragraphs.map(categorySeoParagraphText),
  ...g.faq.flatMap((f) => [f.question, f.answer]),
].join(" ");
const hrefs = paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

describe("guía cómo elegir una camilla para pestañas", () => {
  it("título, meta y H1 exactos", () => {
    expect(g.title).toBe("Cómo elegir una camilla para pestañas (lashista): guía práctica | Magilus");
    expect(g.h1).toBe("Cómo elegir una camilla para pestañas");
    expect(g.path).toBe("/guias/como-elegir-camilla-para-pestanas");
  });

  it("enlaces salientes pedidos", () => {
    for (const h of [
      "/camilla-para-pestanas",
      "/camilla/camilla-curva-lashista-cav14",
      "/combo-de-camillas/camilla-curva-silla-neumatica-cmb02",
      "/camilla",
      "/cobertura",
    ]) {
      expect(hrefs).toContain(h);
    }
  });

  it("sin precios, plazos numéricos, aliados ni proveedoras", () => {
    expect(visible).not.toMatch(/\$|aliad|proveedor|\d+\s*(días|semanas)/i);
    expect(visible).toContain("fabricantes a nivel nacional");
  });
});
