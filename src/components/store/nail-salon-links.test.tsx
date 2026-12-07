import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NailSalonLinks, nailSalonLinksFor } from "./nail-salon-links";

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

  it("una categoría que no es de uñas deja los 4", () => {
    expect(nailSalonLinksFor("camilla")).toHaveLength(4);
  });
});
