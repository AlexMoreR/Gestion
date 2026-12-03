import { describe, expect, it } from "vitest";
import { categorySeoParagraphText } from "./category-seo-content";
import { FACTORY_POINTS } from "./factory-points";
import { FREE_SHIPPING_CONDITION, SEDE_PAGES } from "./sede-pages";

const pages = Object.values(SEDE_PAGES);

function bodyText(page: (typeof pages)[number]) {
  return page.paragraphs.map(categorySeoParagraphText).join(" ");
}

function words(text: string) {
  return text.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
}

describe("páginas de sede (Cali y Bogotá)", () => {
  it("título y descripción dentro del largo de Google", () => {
    for (const page of pages) {
      expect(page.title.length).toBeLessThanOrEqual(60);
      expect(page.description.length).toBeLessThanOrEqual(155);
    }
  });

  it("cada cuerpo tiene entre 200 y 350 palabras", () => {
    for (const page of pages) {
      const count = words(bodyText(page)).length;
      expect(count).toBeGreaterThanOrEqual(200);
      expect(count).toBeLessThanOrEqual(350);
    }
  });

  it("las dos páginas no se parecen (menos de la mitad del vocabulario en común)", () => {
    const [cali, bogota] = [SEDE_PAGES.cali, SEDE_PAGES.bogota].map((page) => new Set(words(bodyText(page))));
    const shared = [...cali].filter((word) => bogota.has(word)).length;
    const union = new Set([...cali, ...bogota]).size;
    expect(shared / union).toBeLessThan(0.5);
    expect(SEDE_PAGES.cali.title).not.toBe(SEDE_PAGES.bogota.title);
    expect(SEDE_PAGES.cali.description).not.toBe(SEDE_PAGES.bogota.description);
  });

  it("nunca dice 'gratis' sin la condición de pago", () => {
    for (const page of pages) {
      const units = [
        page.title,
        page.description,
        ...page.paragraphs.map(categorySeoParagraphText),
        ...page.faq.map((item) => `${item.question} ${item.answer}`),
      ];
      for (const unit of units.filter((text) => /gratis/i.test(text))) {
        expect(unit).toContain(FREE_SHIPPING_CONDITION);
      }
    }
  });

  it("sin datos no confirmados ni promesas viejas", () => {
    for (const page of pages) {
      const text = [bodyText(page), page.description, ...page.faq.map((item) => item.answer)].join(" ");
      expect(text).not.toMatch(/m[aá]s vendid|3 d[ií]as|contraentrega|vis[ií]tanos|toda colombia|ciudades principales|\$/i);
    }
  });

  it("cada página es de su sede y enlaza solo dentro del sitio", () => {
    expect(SEDE_PAGES.cali.point.path).toBe("/muebles-peluqueria-cali");
    expect(SEDE_PAGES.bogota.point.path).toBe("/muebles-peluqueria-bogota");
    expect(FACTORY_POINTS.map((point) => point.path)).toEqual([SEDE_PAGES.cali.point.path, SEDE_PAGES.bogota.point.path]);
    for (const page of pages) {
      expect(page.h1).toContain(page.point.city);
      const links = page.paragraphs
        .flat()
        .filter((segment): segment is { text: string; href: string } => typeof segment !== "string");
      expect(links.length).toBeGreaterThan(0);
      for (const link of links) {
        expect(link.href).toMatch(/^\/[a-z0-9/-]+$/);
      }
    }
  });
});
