import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NailSalonLinks, nailSalonLinksFor } from "./nail-salon-links";

const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

describe("NailSalonLinks", () => {
  it.each(["mesa-manicura", "esmalteros", "tarimas-pedicure", "butacos-mani-y-pedy"])(
    "en /%s muestra 3 enlaces y no se enlaza a sí misma",
    (slug) => {
      const html = renderToStaticMarkup(<NailSalonLinks currentSlug={slug} />);
      expect(html).toContain("Completa tu salón de uñas");
      expect(hrefs(html)).toHaveLength(3);
      expect(hrefs(html)).not.toContain(`/${slug}`);
    },
  );

  it("sin página actual (spa de uñas) muestra los 4 con sus textos y rutas", () => {
    const html = renderToStaticMarkup(<NailSalonLinks />);
    expect(hrefs(html)).toEqual(["/tarimas-pedicure", "/esmalteros", "/mesa-manicura", "/butacos-mani-y-pedy"]);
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
