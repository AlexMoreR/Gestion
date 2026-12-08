import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "../site-footer";
import { MesaManicuraLinea, NailSalonLinks, nailSalonLinksFor } from "./nail-salon-links";

const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

describe("NailSalonLinks", () => {
  it.each(["mesa-manicura", "esmalteros", "tarimas-pedicure", "butacos-mani-y-pedy"])(
    "en /%s muestra 3 enlaces, la guía y no se enlaza a sí misma",
    (slug) => {
      const html = renderToStaticMarkup(<NailSalonLinks currentSlug={slug} />);
      expect(html).toContain("Completa tu salón de uñas");
      expect(hrefs(html)).toHaveLength(4);
      expect(hrefs(html)).toContain("/guias/como-montar-un-salon-de-unas");
      expect(hrefs(html)).not.toContain(`/${slug}`);
    },
  );

  it("sin página actual (spa de uñas y fichas MMV) muestra los 4 y la guía", () => {
    const html = renderToStaticMarkup(<NailSalonLinks />);
    expect(hrefs(html)).toEqual([
      "/tarimas-pedicure",
      "/esmalteros",
      "/mesa-manicura",
      "/butacos-mani-y-pedy",
      "/guias/como-montar-un-salon-de-unas",
    ]);
    for (const text of [
      "tarima para pedicure",
      "esmalteros de madera",
      "mesa de manicura",
      "butacos para manicure y pedicure",
    ]) {
      expect(html).toContain(`>${text}</a>`);
    }
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<button");
  });

  it("en las fichas de mesa de manicura suma «Ver todas las mesas de manicura» y cruza a esmalteros y tarimas", () => {
    const html = renderToStaticMarkup(<NailSalonLinks currentSlug="mesa-manicura" verTodasMesas />);
    expect(html).toMatch(/href="\/mesa-manicura"[^>]*>Ver todas las mesas de manicura<\/a>/);
    expect(html).toMatch(/href="\/esmalteros"[^>]*>esmalteros de madera<\/a>/);
    expect(html).toMatch(/href="\/tarimas-pedicure"[^>]*>tarima para pedicure<\/a>/);
    // En las categorías no sale el enlace de vuelta.
    expect(renderToStaticMarkup(<NailSalonLinks currentSlug="esmalteros" />)).not.toContain("Ver todas las mesas");
  });

  it("la línea de «Busca tu categoría» y el pie enlazan a /mesa-manicura con «Mesa de manicura»", () => {
    const enlace = /href="\/mesa-manicura"[^>]*>Mesa de manicura<\/a>/;
    expect(renderToStaticMarkup(<MesaManicuraLinea />)).toMatch(enlace);
    const footer = renderToStaticMarkup(
      <SiteFooter brandName="Magilus" logoPath="/logo.png" whatsAppHref="https://wa.me/1" phoneDisplay="1" phoneHref="+571" />,
    );
    expect(footer).toMatch(enlace);
  });

  it("una categoría que no es de uñas deja los 4", () => {
    expect(nailSalonLinksFor("camilla")).toHaveLength(4);
  });
});
