import { describe, expect, it } from "vitest";
import { seoIntroSentence } from "./seo-intro";

describe("seoIntroSentence", () => {
  it("devuelve la primera frase", () => {
    expect(seoIntroSentence([["Hola mundo. Segunda frase.", { text: "x", href: "/x" }]])).toBe("Hola mundo.");
  });
  it("sin punto devuelve el primer texto y sin texto vacío", () => {
    expect(seoIntroSentence([["Sin punto "]])).toBe("Sin punto");
    expect(seoIntroSentence([])).toBe("");
    expect(seoIntroSentence([[{ text: "x", href: "/x" }]])).toBe("");
  });
});
