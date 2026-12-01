import { describe, expect, it } from "vitest";
import { categorySeoParagraphText, getCategorySeoContent } from "./category-seo-content";

describe("textos SEO de /esmalteros", () => {
  const seo = getCategorySeoContent("esmalteros")!;
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("título de máximo 60 caracteres que termina en la marca", () => {
    expect(seo.title).toBe("Esmalteros de madera para uñas | Fabricantes | Magilus");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title.endsWith("| Magilus")).toBe(true);
  });

  it("descripción de máximo 155 caracteres con las búsquedas, tipos, envío y garantía", () => {
    expect(seo.description.length).toBeLessThanOrEqual(155);
    for (const word of [
      "esmalteros de madera",
      "esmaltero de pared",
      "esmalteros modernos",
      "de pie",
      "con cajones",
      "envío a toda Colombia",
      "garantía de 1 año",
    ]) {
      expect(seo.description.toLowerCase()).toContain(word.toLowerCase());
    }
  });

  it("frases exactas de Search Console en el primer y segundo párrafo", () => {
    const [p1, p2] = seo.paragraphs.map((p) => categorySeoParagraphText(p).toLowerCase());
    for (const word of ["esmalteros de madera", "esmaltero de pared", "esmalteros modernos"]) {
      expect(p1).toContain(word);
    }
    expect(p2).toContain("organizador de esmaltes de pared");
  });

  it("texto de 150 a 250 palabras con las búsquedas y los enlaces", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(150);
    expect(words).toBeLessThanOrEqual(250);
    for (const word of ["esmaltero", "esmaltero de pared", "organizador de esmaltes"]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(hrefs).toEqual(["/mesa-manicura", "/tarimas-pedicure"]);
    expect(seo.h1).toBe("Esmalteros para salón de uñas");
  });

  it("sin precios ni envío gratis", () => {
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix].join(" ").toLowerCase();
    expect(all).not.toMatch(/\$|precio|gratis/);
  });

  it("otras categorías no tienen texto fijo", () => {
    expect(getCategorySeoContent(undefined)).toBeNull();
    expect(getCategorySeoContent("__proto__")).toBeNull();
  });
});

describe("textos SEO de /lavacabezas-fibra-de-vidrio", () => {
  const seo = getCategorySeoContent("lavacabezas-fibra-de-vidrio")!;
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("título de máximo 60 caracteres que termina en la marca", () => {
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title.endsWith("| Magilus")).toBe(true);
  });

  it("descripción de máximo 155 caracteres con las búsquedas y las sedes", () => {
    expect(seo.description.length).toBeLessThanOrEqual(155);
    for (const word of ["lavacabezas", "fibra de vidrio", "peluquería", "Cali y Bogotá"]) {
      expect(seo.description.toLowerCase()).toContain(word.toLowerCase());
    }
  });

  it("texto de 150 a 250 palabras con las búsquedas, el enlace y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(150);
    expect(words).toBeLessThanOrEqual(250);
    for (const word of ["lavacabezas", "lavacabezas para peluquería", "lavacabezas en fibra de vidrio", "lavacabezas cali"]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(hrefs).toEqual(["/lavacabezas-en-porcelana"]);
    expect(seo.h1).toBe("Lavacabezas en fibra de vidrio para peluquería");
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("sin precios, envío gratis, garantías ni descuentos", () => {
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix].join(" ").toLowerCase();
    expect(all).not.toMatch(/\$|precio|gratis|garantía|descuento/);
  });
});

describe("textos SEO de /camilla", () => {
  const seo = getCategorySeoContent("camilla")!;
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("título de máximo 60 caracteres que termina en la marca", () => {
    expect(seo.title).toBe("Camillas para spa, masaje y pestañas | Fabricantes | Magilus");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title.endsWith("| Magilus")).toBe(true);
  });

  it("descripción de máximo 155 caracteres con las sedes", () => {
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.description).toContain("Cali y Bogotá");
  });

  it("texto de 150 a 250 palabras con las búsquedas, los enlaces y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(150);
    expect(words).toBeLessThanOrEqual(250);
    for (const word of [
      "camilla fija de madera",
      "camilla hidráulica",
      "camillas hidráulicas",
      "camilla curva",
      "camilla para pestañas",
      "garantía de 1 año",
    ]) {
      expect(body).toContain(word);
    }
    expect(hrefs).toEqual([
      "/camilla/camilla-fija-de-madera-con-cajones-cav11",
      "/camilla/camilla-hidraulica-cav16",
      "/camilla/camilla-curva-lashista-cav14",
      "/camilla-para-pestanas",
      "/combo-de-camillas",
    ]);
    expect(seo.h1).toBe("Camillas para spa, masaje y estética");
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("sin precios, envío gratis, contraentrega ni descuentos", () => {
    const all = [seo.title, seo.description, body].join(" ");
    expect(all).not.toMatch(/\$|precio|gratis|contraentrega|descuento/i);
  });
});

describe("textos SEO de /combo-de-camillas", () => {
  const seo = getCategorySeoContent("combo-de-camillas")!;
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("título de máximo 60 caracteres que termina en la marca", () => {
    expect(seo.title).toBe("Combo de camillas para spa y pestañas | Magilus");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title.endsWith("| Magilus")).toBe(true);
  });

  it("descripción de máximo 155 caracteres con las búsquedas y las sedes", () => {
    expect(seo.description.length).toBeLessThanOrEqual(155);
    for (const word of ["combo de camillas", "spa", "pestañas", "Cali y Bogotá"]) {
      expect(seo.description.toLowerCase()).toContain(word.toLowerCase());
    }
  });

  it("texto de 150 a 250 palabras con las búsquedas, el enlace y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(150);
    expect(words).toBeLessThanOrEqual(250);
    for (const word of ["combo de camillas", "combo camilla", "camilla con silla y carrito", "camilla lashista"]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(hrefs).toEqual(["/camilla"]);
    expect(seo.h1).toBe("Combos de camillas para spa, masaje y pestañas");
    expect(seo.altSuffix).toBe("combo de camilla para spa");
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("sin precios, envío gratis, contraentrega, garantías ni descuentos", () => {
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix].join(" ");
    expect(all).not.toMatch(/\$|precio|gratis|contraentrega|garant[ií]a|descuento/i);
  });
});

describe("textos SEO de /tarimas-pedicure", () => {
  const seo = getCategorySeoContent("tarimas-pedicure")!;
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("título y descripción dentro del largo de Google", () => {
    expect(seo.title).toBe("Tarimas pedicure de fábrica, envío a toda Colombia | Magilus");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.description.length).toBeLessThanOrEqual(155);
  });

  it("texto de 120 a 180 palabras con las búsquedas, los enlaces y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(180);
    for (const word of ["tarima para pedicure", "tarima de pedicure", "tarima pedicure spa"]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(hrefs).toEqual(["/mesa-manicura", "/butacos-mani-y-pedy", "/esmalteros"]);
    expect(seo.h1).toBe("Tarimas para pedicure");
    expect(seo.altSuffix).toBe("tarima para pedicure");
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("sin precios, envío gratis ni descuentos", () => {
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix].join(" ").toLowerCase();
    expect(all).not.toMatch(/\$|precio|gratis|descuento/);
  });
});

describe("textos SEO de /mesa-manicura", () => {
  const seo = getCategorySeoContent("mesa-manicura")!;
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("título y descripción dentro del largo de Google", () => {
    expect(seo.title).toBe("Mesa de manicura de fábrica, envío a toda Colombia | Magilus");
    expect(seo.title.startsWith("Mesa de manicura")).toBe(true);
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.h1).toBe("Mesas de manicura");
  });

  it("texto de 120 a 200 palabras con las búsquedas, los enlaces y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(200);
    for (const word of ["mesa de manicura", "mesa manicura", "mesa para manicure", "mesa manicurista"]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(hrefs).toEqual(["/mesa-manicura/mesa-manicura-mmv10", "/esmalteros", "/tarimas-pedicure"]);
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("sin precios, envío gratis ni descuentos", () => {
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix].join(" ").toLowerCase();
    expect(all).not.toMatch(/\$|precio|gratis|descuento/);
  });
});

describe("textos SEO de /auxiliares-de-peluqueria", () => {
  const seo = getCategorySeoContent("auxiliares-de-peluqueria")!;
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("existe el texto fijo", () => {
    expect(seo).not.toBeNull();
  });

  it("título y descripción dentro del largo de Google", () => {
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title).toMatch(/^Auxiliar de (peluquería|barbería)/);
    expect(seo.title.endsWith("| Magilus")).toBe(true);
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.description).toContain("Cali y Bogotá");
  });

  it("texto de 120 a 200 palabras con las búsquedas, los enlaces y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(200);
    for (const word of ["auxiliar de barbería", "auxiliar de peluquería", "carrito auxiliar", "escalerilla"]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(hrefs).toEqual(["/camilla", "/combo-de-camillas"]);
    expect(seo.h1).toBe("Auxiliar de barbería y peluquería");
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("sin precios, envío gratis ni descuentos", () => {
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix].join(" ").toLowerCase();
    expect(all).not.toMatch(/\$|precio|gratis|descuento/);
  });
});
