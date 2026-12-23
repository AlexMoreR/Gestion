import { describe, expect, it, vi } from "vitest";

// Sin base: el sitemap lee productos y categorías; con listas vacías quedan solo las páginas fijas.
vi.mock("@/lib/prisma", () => ({
  prisma: { product: { findMany: async () => [] }, category: { findMany: async () => [] } },
}));

describe("sitemap", () => {
  it("lista la guía de camillas para spa", async () => {
    const { default: sitemap } = await import("./sitemap");
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls.some((url) => url.endsWith("/guias/como-elegir-camilla-para-spa"))).toBe(true);
  });

  it("lista la guía de medidas de tarima para pedicure", async () => {
    const { default: sitemap } = await import("./sitemap");
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls.some((url) => url.endsWith("/guias/medidas-de-tarima-para-pedicure"))).toBe(true);
  });

  it("lista la guía cómo montar un salón de uñas", async () => {
    const { default: sitemap } = await import("./sitemap");
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls.some((url) => url.endsWith("/guias/como-montar-un-salon-de-unas"))).toBe(true);
  });

  it("lista la guía cómo elegir un esmaltero", async () => {
    const { default: sitemap } = await import("./sitemap");
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls.some((url) => url.endsWith("/guias/como-elegir-un-esmaltero"))).toBe(true);
  });

  it("lista la guía cómo elegir una silla hidráulica", async () => {
    const { default: sitemap } = await import("./sitemap");
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls.some((url) => url.endsWith("/guias/como-elegir-una-silla-hidraulica-para-peluqueria"))).toBe(true);
  });
});
