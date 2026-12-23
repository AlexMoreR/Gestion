import { describe, expect, it } from "vitest";
import { categorySeoParagraphText } from "./category-seo-content";
import { GUIA_ESMALTERO as g } from "./guia-esmaltero";
import { GUIA_SALON_UNAS } from "./guia-salon-unas";

const visible = [
  g.h1,
  ...g.sections.map((s) => s.heading),
  ...[...g.intro, ...g.sections.flatMap((s) => s.paragraphs), g.closing].map(categorySeoParagraphText),
  ...g.faq.flatMap((f) => [f.question, f.answer]),
].join(" ");

describe("guía cómo elegir un esmaltero", () => {
  it("título, H1, ruta y preguntas pedidas", () => {
    expect(g.path).toBe("/guias/como-elegir-un-esmaltero");
    expect(g.title).toBe("Cómo elegir un esmaltero para tu salón de uñas | Magilus");
    expect(g.h1).toBe("Cómo elegir un esmaltero para tu salón de uñas");
    expect(g.faq).toHaveLength(6);
  });

  it("dice fabricantes a nivel nacional y nunca aliados ni proveedoras ni precios", () => {
    expect(visible).toContain("fabricantes a nivel nacional");
    expect(visible).not.toMatch(/aliad|proveedora|\$/i);
  });

  it("la guía del salón de uñas enlaza a esta guía", () => {
    const hrefs = GUIA_SALON_UNAS.sections
      .flatMap((s) => s.paragraphs)
      .flat()
      .flatMap((s) => (typeof s === "string" ? [] : [s.href]));
    expect(hrefs).toContain(g.path);
  });
});
