import { describe, expect, it } from "vitest";
import {
  type CategorySeoContent,
  categoryFaqJsonLd,
  categorySeoParagraphText,
  fillCategorySeoPrice,
  getCategorySeoContent,
  hasFixedSeoMeta,
} from "./category-seo-content";
import { LASH_CAMILLAS_SEO } from "./lash-camillas-page";
import { getProductSeoContent } from "./product-seo-content";

// Las categorías con título y descripción fijos (no las que usan los automáticos).
function seoConMeta(slug: string): CategorySeoContent {
  const seo = getCategorySeoContent(slug);
  if (!seo || !hasFixedSeoMeta(seo)) throw new Error(`${slug} no tiene título fijo`);
  return seo;
}

describe("textos SEO de /esmalteros", () => {
  const seo = seoConMeta("esmalteros");
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  // Tarjeta tqpkuwqc: título sin precio con el singular, "uñas", "madera", "pared" y el envío gratis.
  it("título de máximo 60 caracteres, sin precio, que termina en la marca", () => {
    expect(seo.title).toBe("Esmaltero de uñas de madera y pared, envío gratis | Magilus");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title.endsWith("| Magilus")).toBe(true);
    expect(seo.titleWithPrice).toBeUndefined();
    expect(fillCategorySeoPrice(seo, "$1.234.000").title).toBe(seo.title);
    expect(seo.title).not.toMatch(/\$|desde/);
  });

  it("descripción con y sin precio: máximo 155 caracteres con el singular, los tipos y el envío gratis", () => {
    const price = "$1.234.000";
    const conPrecio = fillCategorySeoPrice(seo, price).description;
    const sinPrecio = fillCategorySeoPrice(seo, null).description;
    expect(sinPrecio).toBe(seo.description);
    expect(conPrecio).toContain(price);
    expect(sinPrecio).not.toMatch(/\$|desde/);
    for (const text of [conPrecio, sinPrecio]) {
      expect(text.length).toBeLessThanOrEqual(155);
      for (const word of [
        "esmaltero de uñas",
        "esmalteros de madera",
        "esmalteros de pared",
        "de pie",
        "con cajones",
        "envío gratis",
      ]) {
        expect(text.toLowerCase()).toContain(word);
      }
    }
    expect(sinPrecio.toLowerCase()).toContain("garantía de 1 año");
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
    for (const word of ["esmaltero de madera", "esmaltero de pared", "esmaltero de uñas", "organizador de esmaltes"]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(hrefs).toEqual(["/mesa-manicura", "/tarimas-pedicure"]);
    expect(seo.h1).toBe("Esmaltero de madera: de pared, de pie y de uñas");
    expect(seo.h1.toLowerCase()).toContain("esmaltero de madera");
  });

  it("sin precios escritos a mano y sin prometer envío a toda Colombia", () => {
    const all = [seo.title, seo.description, seo.descriptionWithPrice, seo.h1, body, seo.altSuffix].join(" ").toLowerCase();
    expect(all).not.toMatch(/\$|descuento|toda colombia/);
    expect(body).toContain("Enviamos gratis");
    expect(seo.faq).toHaveLength(5);
  });

  it("descripción con precio: las tres búsquedas y cabe en Google", () => {
    expect(seo.descriptionWithPrice!.length).toBeLessThanOrEqual(155);
    for (const text of [seo.description, seo.descriptionWithPrice!]) {
      for (const word of ["esmalteros de madera", "esmalteros de pared", "esmaltero de uñas"]) {
        expect(text.toLowerCase()).toContain(word);
      }
    }
  });

  it("tres secciones H2 de 100 a 140 palabras, con enlace a /mesa-manicura y a /esmalteros, sin cifras", () => {
    const secciones = seo.secciones ?? [];
    expect(secciones.map((s) => s.titulo.toLowerCase())).toEqual([
      "esmalteros de madera",
      "esmalteros de pared",
      "esmaltero de uñas",
    ]);
    for (const seccion of secciones) {
      expect(seccion.parrafos.length).toBeGreaterThan(0);
      for (const paragraph of seccion.parrafos) {
        const words = categorySeoParagraphText(paragraph).split(/\s+/).filter(Boolean).length;
        expect(words).toBeGreaterThanOrEqual(100);
        expect(words).toBeLessThanOrEqual(140);
      }
      const links = seccion.parrafos.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));
      expect(links).toContain("/mesa-manicura");
      expect(links.some((href) => href === "/esmalteros" || href.startsWith("/esmalteros/"))).toBe(true);
      const text = seccion.parrafos.map(categorySeoParagraphText).join(" ").toLowerCase();
      expect(text).not.toMatch(/\$|\d|descuento|toda colombia|gratis/);
    }
  });

  it("las categorías sin secciones no las traen", () => {
    for (const slug of ["lavacabezas-fibra-de-vidrio", "mesa-manicura", "tarimas-pedicure", "camilla"]) {
      expect(getCategorySeoContent(slug)?.secciones).toBeUndefined();
    }
  });

  it("otras categorías no tienen texto fijo", () => {
    expect(getCategorySeoContent(undefined)).toBeNull();
    expect(getCategorySeoContent("__proto__")).toBeNull();
  });
});

describe("textos SEO de /lavacabezas-fibra-de-vidrio", () => {
  const seo = seoConMeta("lavacabezas-fibra-de-vidrio");
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("título que empieza por la búsqueda, dice envío gratis y termina en la marca", () => {
    expect(seo.title.startsWith("Lavacabezas de fibra de vidrio")).toBe(true);
    expect(seo.title).toContain("Envío gratis");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title.endsWith("| Magilus")).toBe(true);
  });

  it("descripción de máximo 155 caracteres con material, color y las sedes", () => {
    expect(seo.description.length).toBeLessThanOrEqual(155);
    for (const word of ["fibra de vidrio", "color", "Cali y Bogotá"]) {
      expect(seo.description).toContain(word);
    }
  });

  it("texto de 150 a 250 palabras con las búsquedas, los enlaces y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(150);
    expect(words).toBeLessThanOrEqual(250);
    for (const word of [
      "lavacabezas para peluquería",
      "lavacabezas capitonado",
      "lavacabezas para barbería",
      "lavacabezas en fibra de vidrio",
    ]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(body.toLowerCase()).not.toContain("capitoneado");
    expect(hrefs).toEqual(["/sillas-de-barberia", "/cobertura", "/lavacabezas-en-porcelana"]);
    expect(seo.h1).toBe("Lavacabezas de fibra de vidrio para peluquería");
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("sin precios ni descuentos; el envío gratis sin límite de zona", () => {
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix].join(" ").toLowerCase();
    expect(all).not.toMatch(/\$|precio|descuento|toda colombia/);
    for (const text of [seo.description, body]) {
      const frase = "envío gratis";
      for (const m of text.matchAll(/envío gratis/gi)) {
        expect(text.slice(m.index, m.index + frase.length).toLowerCase()).toBe(frase);
      }
    }
    expect(seo.altSuffix).toBe("lavacabezas de fibra de vidrio para peluquería");
  });
});

describe("textos SEO de /lavacabezas-en-porcelana", () => {
  const seo = seoConMeta("lavacabezas-en-porcelana");
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("título de máximo 60 caracteres que termina en la marca", () => {
    expect(seo.title).toBe("Lavacabezas para peluquería en porcelana | Magilus");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title.endsWith("| Magilus")).toBe(true);
  });

  it("descripción de máximo 155 caracteres con las búsquedas y las sedes", () => {
    expect(seo.description.length).toBeLessThanOrEqual(155);
    for (const word of ["lavacabezas", "porcelana", "peluquería", "Cali y Bogotá"]) {
      expect(seo.description.toLowerCase()).toContain(word.toLowerCase());
    }
  });

  it("texto de 150 a 250 palabras con las búsquedas, el enlace cruzado y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(150);
    expect(words).toBeLessThanOrEqual(250);
    for (const word of ["lavacabezas para peluquería", "lavacabezas en porcelana", "fibra de vidrio", "poceta"]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(hrefs).toEqual(["/lavacabezas-fibra-de-vidrio"]);
    expect(seo.h1).toBe("Lavacabezas para peluquería en porcelana");
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("la página de fibra sigue enlazando de vuelta a porcelana", () => {
    const fibra = seoConMeta("lavacabezas-fibra-de-vidrio");
    expect(fibra.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]))).toContain(
      "/lavacabezas-en-porcelana",
    );
  });

  it("sin precios, envío gratis, garantías ni descuentos", () => {
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix].join(" ").toLowerCase();
    expect(all).not.toMatch(/\$|precio|gratis|garantía|descuento/);
  });
});

describe("textos SEO de /camilla", () => {
  const seo = seoConMeta("camilla");
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  const types = ["camilla curva", "camilla fija", "camilla tres cuerpos", "camilla con cajones"];

  it("título de máximo 60 caracteres con madera para spa, fábrica y la marca", () => {
    expect(seo.title).toBe("Camillas de madera para spa y masajes | fábrica | Magilus");
    expect(seo.title).toContain("Camillas de madera para spa y masajes");
    expect(seo.title).toContain("fábrica");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title.endsWith("| Magilus")).toBe(true);
  });

  it("descripción y H1 con los 4 tipos de camilla; descripción de máximo 155 con las sedes", () => {
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.description).toContain("Cali y Bogotá");
    expect(seo.description).toContain("5 años en el sistema hidráulico");
    for (const text of [seo.description, seo.descriptionWithPrice!, seo.h1]) {
      for (const type of types) expect(text.toLowerCase()).toContain(type);
    }
  });

  it("texto de 200 a 300 palabras por tipo, con fabricantes a nivel nacional, las búsquedas, los enlaces y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(300);
    for (const word of [
      "fábrica de camillas de madera para spa",
      "fabricantes a nivel nacional",
      ...types,
      "camilla 3 cuerpos",
      "camilla fija de madera",
      "camilla hidráulica",
      "camillas hidráulicas",
      "garantía de 1 año",
      "5 años de garantía en el sistema hidráulico",
    ]) {
      expect(body).toContain(word);
    }
    // "camilla para pestañas" solo una vez: el enlace "camilla para pestañas curva" a la colección.
    expect(body.split("camilla para pestañas").length - 1).toBe(1);
    expect(seo.paragraphs.flat()).toContainEqual({ text: "camilla para pestañas curva", href: "/camilla-para-pestanas" });
    // CAV16 es la camilla hidráulica de 3 cuerpos (ver product-seo-content.ts): es la ficha de "tres cuerpos".
    expect(hrefs).toEqual([
      "/camilla/camilla-fija-de-madera-con-cajones-cav11",
      "/camilla/camilla-hidraulica-cav16",
      "/camilla/camilla-curva-lashista-cav14",
      "/camilla-para-pestanas",
      "/combo-de-camillas",
      "/guias/como-elegir-camilla-para-spa",
    ]);
    // Anchor con la frase exacta "combo de camillas" (singular) hacia la categoría.
    const comboLink = seo.paragraphs.flat().find((s) => typeof s !== "string" && s.href === "/combo-de-camillas");
    expect(comboLink).toEqual({ text: "combo de camillas", href: "/combo-de-camillas" });
    // Cada ficha enlazada tiene su texto fijo en el código (no es un enlace inventado).
    for (const href of hrefs.filter((h) => h.startsWith("/camilla/"))) {
      expect(getProductSeoContent(href.replace("/camilla/", ""))).not.toBeNull();
    }
    expect(seo.h1).toBe("Camilla curva, camilla fija, camilla tres cuerpos y camilla con cajones");
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("sin precios, envío gratis, contraentrega ni descuentos", () => {
    const all = [seo.title, seo.description, body].join(" ");
    expect(all).not.toMatch(/\$|precio|gratis|contraentrega|descuento/i);
  });

  it("preguntas frecuentes con la garantía hidráulica y los lugares sin cobertura", () => {
    const faq = (seo.faq ?? []).map((item) => item.answer).join(" ");
    expect(seo.faq).toHaveLength(3);
    expect(faq).toContain("5 años en el sistema hidráulico");
    expect(faq).toContain("San Andrés, Leticia, Inírida, Mitú ni Bahía Solano");
  });
});

describe("textos SEO de /combo-de-camillas", () => {
  const seo = seoConMeta("combo-de-camillas");
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));
  const count = (text: string, word: string) => text.toLowerCase().split(word).length - 1;

  it("título de máximo 60 caracteres con la frase exacta y la marca", () => {
    expect(seo.title).toBe("Combo de camilla para spa y silla | Magilus");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title.endsWith("| Magilus")).toBe(true);
    expect(seo.title.toLowerCase()).toContain("combo de camilla para spa");
  });

  it("descripción de máximo 155 caracteres con las dos búsquedas", () => {
    expect(seo.description.length).toBeLessThanOrEqual(155);
    for (const word of ["combo de camilla para spa", "combo camilla y silla", "Cali y Bogotá"]) {
      expect(seo.description.toLowerCase()).toContain(word.toLowerCase());
    }
  });

  it("H1 con la frase exacta", () => {
    expect(seo.h1).toBe("Combo de camilla para spa, camilla y silla");
    expect(seo.h1).toContain("Combo de camilla para spa");
  });

  it("primer párrafo con cada frase de búsqueda una sola vez", () => {
    const p1 = categorySeoParagraphText(seo.paragraphs[0]);
    for (const word of ["combo camilla para spa", "combo de camillas para estética", "combo camilla pestañas"]) {
      expect(count(p1, word)).toBe(1);
    }
  });

  it("texto de 250 a 300 palabras con los modelos, el enlace y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(250);
    expect(words).toBeLessThanOrEqual(300);
    for (const word of ["combo camilla diván", "tres cuerpos", "premium", "lashista", "camilla con silla y carrito"]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(hrefs).toEqual(["/camilla", "/camilla-para-pestanas"]);
    expect(seo.paragraphs.flat()).toContainEqual({ text: "camilla para pestañas curva", href: "/camilla-para-pestanas" });
    expect(seo.altSuffix).toBe("combo de camilla para spa");
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("3 preguntas frecuentes: qué incluye, medidas y tapizado", () => {
    expect(seo.faq?.length).toBe(3);
    const [incluye, medidas, tapizado] = seo.faq!;
    expect(incluye.question).toContain("incluye");
    expect(medidas.answer).toContain("cada ficha");
    expect(medidas.answer).toContain("asesora");
    expect(tapizado.answer).toContain("al cotizar con la asesora");
  });

  it("sin precios, envío gratis, contraentrega, garantías ni descuentos", () => {
    const faq = seo.faq!.map((f) => `${f.question} ${f.answer}`).join(" ");
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix, faq].join(" ");
    expect(all).not.toMatch(/\$|precio|gratis|contraentrega|garant[ií]a|descuento/i);
    expect(faq).not.toMatch(/\d/);
  });
});

describe("textos SEO de /tarimas-pedicure", () => {
  const seo = seoConMeta("tarimas-pedicure");
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("título y descripción dentro del largo de Google", () => {
    expect(seo.title).toBe("Tarima para pedicure en madera, envío gratis | Magilus");
    expect(seo.title.startsWith("Tarima para pedicure")).toBe(true);
    expect(seo.title.toLowerCase()).toContain("envío gratis");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.description.startsWith("Tarima para pedicure de madera")).toBe(true);
    for (const word of ["madera", "Medidas", "envío gratis"]) expect(seo.description).toContain(word);
    expect(seo.description.length).toBeLessThanOrEqual(155);
  });

  it("con precio: '{desde}' y envío gratis, dentro del largo de Google", () => {
    expect(seo.titleWithPrice).toContain("{desde}");
    expect(seo.descriptionWithPrice).toContain("{desde}");
    const withPrice = fillCategorySeoPrice(seo, "$1.234.000");
    expect(withPrice.title).toBe("Tarima para pedicure $1.234.000, envío gratis | Magilus");
    expect(withPrice.title.length).toBeLessThanOrEqual(60);
    expect(withPrice.description).toContain("desde $1.234.000");
    expect(withPrice.description.length).toBeLessThanOrEqual(155);
    for (const text of [seo.titleWithPrice!, seo.descriptionWithPrice!, withPrice.title, withPrice.description]) {
      expect(text.toLowerCase()).toContain("envío gratis");
    }
    expect(fillCategorySeoPrice(seo, null)).toEqual({ title: seo.title, description: seo.description });
  });

  it("'envío gratis' a secas: sin 'zonas de cobertura' ni asterisco", () => {
    const meta = [seo.title, seo.titleWithPrice, seo.description, seo.descriptionWithPrice].join(" ");
    expect(meta.toLowerCase()).not.toContain("zonas de cobertura");
    expect(meta).not.toContain("*");
  });

  it("texto de 120 a 180 palabras con las búsquedas, los enlaces y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(180);
    for (const word of ["tarimas para pedicure", "tarima de pedicure", "tarima pedicura", "tarima para pedicura"]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(hrefs).toEqual([
      "/guias/medidas-de-tarima-para-pedicure",
      "/mesa-manicura",
      "/butacos-mani-y-pedy",
      "/esmalteros",
      "/muebles-para-spa-de-unas",
    ]);
    expect(seo.h1).toBe("Tarimas para pedicure de fábrica");
    expect(seo.altSuffix).toBe("tarima para pedicure");
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("sin precios escritos a mano ni descuentos", () => {
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix].join(" ").toLowerCase();
    expect(all).not.toMatch(/\$|descuento/);
    expect(all).not.toContain("toda colombia");
    expect(body).toContain("Enviamos gratis");
  });

  it("preguntas frecuentes con los lugares sin cobertura", () => {
    expect(seo.faq).toHaveLength(5);
    expect(seo.faq!.map((item) => item.answer).join(" ")).toContain(
      "No llegamos a San Andrés, Leticia, Inírida, Mitú ni Bahía Solano.",
    );
  });
});

describe("textos SEO de /mesa-manicura", () => {
  const seo = seoConMeta("mesa-manicura");
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("título y descripción dentro del largo de Google", () => {
    expect(seo.title).toBe("Mesa manicura, mesa para manicure y de uñas | Magilus");
    expect(seo.title.startsWith("Mesa manicura")).toBe(true);
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.h1).toBe("Mesa de manicura: mesa manicura y mesa de uñas");
  });

  it("'mesa de manicura', 'mesa manicura' y 'mesa de uñas' una sola vez en el H1 y una en la descripción", () => {
    const veces = (text: string, word: string) => text.toLowerCase().split(word).length - 1;
    for (const text of [seo.h1, seo.description, seo.descriptionWithPrice ?? ""]) {
      for (const word of ["mesa de manicura", "mesa manicura", "mesa de uñas"]) {
        expect(veces(text, word)).toBe(1);
      }
    }
  });

  it("las formas de búsqueda en el título o el H1, y en la descripción", () => {
    const head = `${seo.title} ${seo.h1}`.toLowerCase();
    for (const word of ["mesa manicura", "mesa para manicure", "mesa de uñas"]) {
      expect(head).toContain(word);
      expect(seo.description.toLowerCase()).toContain(word);
    }
  });

  it("primer párrafo con 'mesa manicura sencilla' y 'mesa para manicure en Cali'", () => {
    const p1 = categorySeoParagraphText(seo.paragraphs[0]).toLowerCase();
    expect(p1).toContain("mesa manicura sencilla");
    expect(p1).toContain("mesa para manicure en cali");
  });

  it("texto de 150 a 250 palabras con las búsquedas, los enlaces y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(150);
    expect(words).toBeLessThanOrEqual(250);
    for (const word of ["mesa de manicura", "mesa manicura", "mesa para uñas", "mesa manicurista"]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(hrefs).toEqual([
      "/mesa-manicura/mesa-manicura-mmv10",
      "/esmalteros",
      "/tarimas-pedicure",
      "/butacos-mani-y-pedy",
      "/muebles-para-spa-de-unas",
    ]);
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("tarjeta hebh2je2: 'mesas para uñas', 'mesa para manicurista' y 'mesa de manicura', máximo 2 veces por párrafo", () => {
    const frases = ["mesas para uñas", "mesa para manicurista", "mesa de manicura"];
    for (const frase of frases) expect(body.toLowerCase()).toContain(frase);
    for (const parrafo of seo.paragraphs) {
      const text = categorySeoParagraphText(parrafo).toLowerCase();
      for (const frase of frases) expect(text.split(frase).length - 1).toBeLessThanOrEqual(2);
    }
  });

  it("sin precios escritos a mano, sin descuentos y sin prometer envío a toda Colombia", () => {
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix].join(" ").toLowerCase();
    expect(all).not.toMatch(/\$|descuento|toda colombia/);
    expect(seo.faq).toHaveLength(6);
  });
});

describe("fillCategorySeoPrice: marca {desde}", () => {
  const seo = seoConMeta("mesa-manicura");
  // Peor caso de largo de la propuesta: 10 caracteres.
  const price = "$1.234.000";

  it("con precio pone el 'desde' en el title y la descripción", () => {
    const meta = fillCategorySeoPrice(seo, price);
    expect(meta.title).toBe("Mesa manicura y para manicure desde $1.234.000 | Magilus");
    expect(meta.description).toBe(
      "Mesa de manicura, mesa manicura, mesa para manicure y mesa de uñas de fábrica desde $1.234.000. Cali y Bogotá, garantía de 1 año. Cotiza por WhatsApp.",
    );
  });

  it("un precio con '$' y dígitos no se lee como patrón de replace", () => {
    expect(fillCategorySeoPrice(seo, "$1$&$$").title).toBe("Mesa manicura y para manicure desde $1$&$$ | Magilus");
  });

  it("sin precio usa la versión sin precio, sin marca ni 'desde'", () => {
    const meta = fillCategorySeoPrice(seo, null);
    expect(meta).toEqual({ title: seo.title, description: seo.description });
    expect(`${meta.title} ${meta.description}`).not.toMatch(/\{desde\}|desde|\$/);
  });

  it("sin versión con precio deja el texto fijo aunque haya precio", () => {
    const sinPrecio = seoConMeta("lavacabezas-fibra-de-vidrio");
    expect(fillCategorySeoPrice(sinPrecio, price)).toEqual({ title: sinPrecio.title, description: sinPrecio.description });
  });

  it("las 3 páginas con precio en el título: con precio caben en Google y no queda la marca; sin precio no hay 'desde'", () => {
    const pages = [
      ...["mesa-manicura", "camilla"].map((slug) => seoConMeta(slug)),
      LASH_CAMILLAS_SEO,
    ];
    for (const page of pages) {
      expect(page.titleWithPrice).toContain("{desde}");
      expect(page.descriptionWithPrice).toContain("{desde}");
      const withPrice = fillCategorySeoPrice(page, price);
      expect(withPrice.title.length).toBeLessThanOrEqual(60);
      expect(withPrice.description.length).toBeLessThanOrEqual(155);
      expect(`${withPrice.title} ${withPrice.description}`).not.toContain("{desde}");
      expect(withPrice.title).toContain(`desde ${price}`);
      const noPrice = fillCategorySeoPrice(page, null);
      expect(`${noPrice.title} ${noPrice.description}`).not.toMatch(/\{desde\}|desde \$/);
      expect(page.faq).toHaveLength(page === pages[0] ? 6 : 3);
    }
    // /camilla-para-pestanas: "pestañas" y "curva" en el título con y sin precio.
    for (const title of [LASH_CAMILLAS_SEO.title, fillCategorySeoPrice(LASH_CAMILLAS_SEO, price).title]) {
      expect(title).toContain("pestañas");
      expect(title).toContain("curva");
    }
  });
});

describe("textos SEO de /auxiliares-de-peluqueria", () => {
  const seo = seoConMeta("auxiliares-de-peluqueria");
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("título exacto con envío gratis, dentro del largo de Google", () => {
    expect(seo.title).toBe("Auxiliar de peluquería y barbería | Envío gratis | Magilus");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.h1).toBe("Auxiliar de peluquería y barbería");
  });

  it("descripción de máximo 155 caracteres con las dos búsquedas y el envío gratis", () => {
    expect(seo.description.length).toBeLessThanOrEqual(155);
    for (const word of ["auxiliar de barbería", "auxiliar de peluquería", "envío gratis", "cali y bogotá"]) {
      expect(seo.description.toLowerCase()).toContain(word);
    }
  });

  it("texto de al menos 150 palabras con las búsquedas, los enlaces y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(150);
    expect(words).toBeLessThanOrEqual(250);
    for (const word of ["auxiliar de barbería", "auxiliar de peluquería", "carrito auxiliar", "escalerilla"]) {
      expect(body.toLowerCase()).toContain(word);
    }
    expect(body.toLowerCase()).toContain("envío gratis");
    expect(hrefs).toEqual(["/cobertura", "/sillas-de-barberia", "/tocadores-camerino", "/camilla", "/combo-de-camillas"]);
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("sin precios ni descuentos (solo se permite «gratis» del envío)", () => {
    const secciones = (seo.secciones ?? []).flatMap((x) => [x.titulo, ...x.parrafos.map(categorySeoParagraphText)]);
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix, ...secciones].join(" ").toLowerCase();
    expect(all).not.toMatch(/\$|precio|descuento/);
  });

  it("H2 de «auxiliar de barbería» con párrafo propio de 80 a 120 palabras y «carro auxiliar para barbería»", () => {
    expect(seo.title).toBe("Auxiliar de peluquería y barbería | Envío gratis | Magilus");
    expect(seo.description.toLowerCase()).toContain("carro auxiliar para barbería");
    const [seccion, ...resto] = seo.secciones ?? [];
    expect(resto).toHaveLength(0);
    expect(seccion.titulo.toLowerCase()).toContain("auxiliar de barbería");
    expect(seccion.parrafos).toHaveLength(1);
    const texto = categorySeoParagraphText(seccion.parrafos[0]);
    const words = texto.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(80);
    expect(words).toBeLessThanOrEqual(120);
    expect(texto.toLowerCase()).toContain("carro auxiliar para barbería");
    expect(texto.toLowerCase()).toContain("auxiliar de barbería");
    expect(texto).not.toMatch(/\d/);
  });

  it("/sillas-de-barberia enlaza con el texto exacto «Auxiliar de barbería»", () => {
    const enlaces = seoConMeta("sillas-de-barberia").paragraphs.flat().filter((s) => typeof s !== "string");
    expect(enlaces).toContainEqual({ text: "Auxiliar de barbería", href: "/auxiliares-de-peluqueria" });
  });
});

describe("textos SEO de /sillas-hidraulicas", () => {
  const seo = seoConMeta("sillas-hidraulicas");
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  it("existe el texto fijo", () => {
    expect(seo).not.toBeNull();
  });

  it("título, descripción y H1 dentro del largo de Google, con tildes", () => {
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title.startsWith("Silla hidráulica para peluquería y barbería")).toBe(true);
    expect(seo.title.endsWith("| Magilus")).toBe(true);
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.description).toContain("hidráulica");
    expect(seo.h1).toBe("Sillas hidráulicas para peluquería y barbería");
  });

  it("texto de 120 a 200 palabras con las búsquedas, los enlaces y el cierre", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(200);
    for (const word of ["base hidráulica", "tapizado", "HIDRAU", "silla hidráulica para peluquería"]) {
      expect(body).toContain(word);
    }
    expect(hrefs).toEqual([
      "/guias/como-elegir-una-silla-hidraulica-para-peluqueria",
      "/sillas-de-barberia",
      "/sillas-neumaticas",
      "/herrajes-y-partes",
      "/tocadores-camerino",
    ]);
    expect(body.endsWith("Escríbenos por WhatsApp y te asesoramos.")).toBe(true);
  });

  it("sin precios ni promesas de envío", () => {
    const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix].join(" ").toLowerCase();
    expect(all).not.toMatch(/\$|gratis|envío|envio|precio/);
    expect(seo.titleWithPrice).toBeUndefined();
  });

  it("5 preguntas con FAQPage (altura, peso, base, tapizado, mantenimiento), sin cifras ni envío", () => {
    expect(seo.faqJsonLd).toBe(true);
    expect(seo.faq).toHaveLength(5);
    const text = seo.faq!.map((f) => `${f.question} ${f.answer}`).join(" ").toLowerCase();
    for (const w of ["altura", "peso", "base", "tapizado", "mantenimiento"]) expect(text).toContain(w);
    expect(text).not.toMatch(/\$|gratis|envío|\d+([.,]\d+)?\s*(cm|mm|kg|m)\b/);
  });
});

describe("textos SEO de /tocadores-camerino y /sillas-de-barberia", () => {
  const casos = [
    {
      slug: "tocadores-camerino",
      enTituloYH1: ["tocador para peluquería"],
      enTexto: ["tocador flotante", "con espejo", "Hollywood con luces"],
      hrefs: ["/sillas-hidraulicas", "/sillas-de-barberia", "/auxiliares-de-peluqueria"],
    },
    {
      slug: "sillas-de-barberia",
      enTituloYH1: [],
      enTexto: ["hidráulica", "reclinable", "base"],
      hrefs: ["/sillas-hidraulicas", "/herrajes-y-partes", "/tocadores-camerino", "/auxiliares-de-peluqueria", "/muebles-para-barberia"],
    },
  ];

  for (const caso of casos) {
    const seo = seoConMeta(caso.slug);
    const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
    const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));

    it(`${caso.slug}: título, descripción y H1 dentro del largo de Google`, () => {
      expect(seo.title.length).toBeLessThanOrEqual(60);
      expect(seo.title.endsWith("| Magilus")).toBe(true);
      expect(seo.description.length).toBeLessThanOrEqual(155);
      for (const frase of caso.enTituloYH1) {
        expect(seo.title.toLowerCase()).toContain(frase);
        expect(seo.h1.toLowerCase()).toContain(frase);
      }
    });

    it(`${caso.slug}: texto propio de 150 a 250 palabras con las búsquedas y los enlaces`, () => {
      const words = body.split(/\s+/).filter(Boolean).length;
      expect(words).toBeGreaterThanOrEqual(150);
      expect(words).toBeLessThanOrEqual(250);
      for (const frase of caso.enTexto) expect(body).toContain(frase);
      expect(body.toLowerCase()).not.toContain("sillas barberas");
      expect(hrefs).toEqual(caso.hrefs);
      expect(seo.faq).toHaveLength(3);
    });

    it(`${caso.slug}: sin precios ni promesas nuevas`, () => {
      const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix, ...(seo.faq ?? []).map((f) => `${f.question} ${f.answer ?? ""}`)]
        .join(" ")
        .toLowerCase();
      expect(all).not.toMatch(/\$|toda colombia|gratis|precio|descuento/);
      expect(seo.titleWithPrice).toBeUndefined();
    });
  }

  it("sillas-de-barberia: «silla de barbería» y «silla de barbero» en título y H1", () => {
    const seo = seoConMeta("sillas-de-barberia");
    for (const frase of ["silla de barbería", "silla de barbero"]) {
      expect(seo.title.toLowerCase()).toContain(frase);
      expect(seo.h1.toLowerCase()).toContain(frase);
    }
  });
});

describe("textos SEO de /recepciones, /salas-de-espera, /vitrinas y /sillas-neumaticas", () => {
  const casos = [
    { slug: "recepciones", frase: "recepción para peluquería" },
    { slug: "salas-de-espera", frase: "sala de espera para peluquería" },
    { slug: "vitrinas", frase: "vitrina para peluquería" },
    { slug: "sillas-neumaticas", frase: "silla neumática para peluquería y barbería" },
  ];
  const rutas = casos.map((c) => `/${c.slug}`);

  for (const caso of casos) {
    const seo = seoConMeta(caso.slug);
    const body = seo?.paragraphs.map(categorySeoParagraphText).join(" ") ?? "";
    const hrefs = seo?.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href])) ?? [];

    it(`${caso.slug}: título, descripción y H1 dentro del largo de Google con la frase buscada`, () => {
      expect(seo).not.toBeNull();
      expect(seo.title.length).toBeLessThanOrEqual(60);
      expect(seo.title.endsWith("| Magilus")).toBe(true);
      expect(seo.description.length).toBeLessThanOrEqual(155);
      for (const texto of [seo.title, seo.h1, categorySeoParagraphText(seo.paragraphs[0])]) {
        expect(texto.toLowerCase()).toContain(caso.frase);
      }
    });

    it(`${caso.slug}: texto propio de 120 a 180 palabras con enlaces a las otras 3 y a /sillas-hidraulicas`, () => {
      const words = body.split(/\s+/).filter(Boolean).length;
      expect(words).toBeGreaterThanOrEqual(120);
      expect(words).toBeLessThanOrEqual(180);
      const esperados = [...rutas.filter((r) => r !== `/${caso.slug}`), "/sillas-hidraulicas"];
      expect([...hrefs].sort()).toEqual([...esperados].sort());
    });

    it(`${caso.slug}: sin precios, plazos ni promesas de envío`, () => {
      const all = [seo.title, seo.description, seo.h1, body, seo.altSuffix].join(" ").toLowerCase();
      expect(all).not.toMatch(/\$|toda colombia|\d+\s*(días|semanas)|envío|enviamos|gratis|descuento/);
      expect(seo.titleWithPrice).toBeUndefined();
      expect(seo.faq).toBeUndefined();
    });
  }
});

describe("textos SEO de /poltronas-tipo-spa y /butacos-mani-y-pedy (tarjeta fm0o0rny)", () => {
  const casos = [
    {
      slug: "poltronas-tipo-spa",
      frases: ["poltrona spa pedicure", "silla para pedicure"],
      hrefs: ["/butacos-mani-y-pedy", "/tarimas-pedicure", "/mesa-manicura", "/esmalteros"],
    },
    {
      slug: "butacos-mani-y-pedy",
      frases: ["silla para manicurista", "butaco para manicure", "silla flor"],
      hrefs: ["/poltronas-tipo-spa", "/tarimas-pedicure", "/mesa-manicura", "/esmalteros"],
    },
  ];

  for (const caso of casos) {
    const seo = getCategorySeoContent(caso.slug)!;
    const body = seo?.paragraphs.map(categorySeoParagraphText).join(" ") ?? "";
    const hrefs = seo?.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href])) ?? [];

    it(`${caso.slug}: H1 y texto propio de 120 a 200 palabras con las búsquedas`, () => {
      expect(seo).not.toBeNull();
      expect(seo.h1.length).toBeGreaterThan(0);
      const words = body.split(/\s+/).filter(Boolean).length;
      expect(words).toBeGreaterThanOrEqual(120);
      expect(words).toBeLessThanOrEqual(200);
      for (const frase of caso.frases) expect(body.toLowerCase()).toContain(frase);
      expect(seo.faq).toHaveLength(3);
    });

    if (caso.slug === "butacos-mani-y-pedy") {
      it("butacos: 'sillas para pedicure' en el H1 y 'sillas para manicure' en el primer párrafo (tarjeta hebh2je2)", () => {
        expect(seo.h1.toLowerCase()).toContain("sillas para pedicure");
        expect(categorySeoParagraphText(seo.paragraphs[0]).toLowerCase()).toContain("sillas para manicure");
        for (const parrafo of seo.paragraphs) {
          const text = categorySeoParagraphText(parrafo).toLowerCase();
          for (const frase of ["sillas para pedicure", "sillas para manicure"]) {
            expect(text.split(frase).length - 1).toBeLessThanOrEqual(2);
          }
        }
      });
    }

    it(`${caso.slug}: enlaces cruzados`, () => {
      expect([...hrefs].sort()).toEqual([...caso.hrefs].sort());
    });

    it(`${caso.slug}: sin precios ni promesas de envío`, () => {
      const all = [seo.h1, body, seo.altSuffix, ...(seo.faq ?? []).map((f) => `${f.question} ${f.answer ?? ""}`)]
        .join(" ")
        .toLowerCase();
      expect(all).not.toMatch(/\$|gratis|envío|enviamos/);
    });

    if (caso.slug === "poltronas-tipo-spa") {
      it(`${caso.slug}: sin título ni descripción fijos (van los automáticos)`, () => {
        expect(seo.title).toBeUndefined();
        expect(seo.description).toBeUndefined();
        expect(seo.titleWithPrice).toBeUndefined();
        expect(seo.descriptionWithPrice).toBeUndefined();
        expect(hasFixedSeoMeta(seo)).toBe(false);
      });
    }
  }
});

// Tarjeta xpke3bux: título y descripción fijos (el automático decía "25 modelos" y la página muestra 24).
describe("título, descripción, texto y ALT de /butacos-mani-y-pedy (tarjeta xpke3bux)", () => {
  const seo = getCategorySeoContent("butacos-mani-y-pedy")!;
  const body = seo.paragraphs.map(categorySeoParagraphText).join(" ");
  const hrefs = seo.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.href]));
  const sinMarca = (texto: string) => texto.replace("{desde}", "");

  it("trae título y descripción propios, con y sin precio", () => {
    expect(hasFixedSeoMeta(seo)).toBe(true);
    expect(seo.titleWithPrice).toContain("{desde}");
    expect(seo.descriptionWithPrice).toContain("{desde}");
    const lleno = fillCategorySeoPrice(seo as CategorySeoContent, "$180 mil");
    expect(lleno.title).toContain("$180 mil");
    expect(lleno.description).toContain("$180 mil");
  });

  it("títulos ≤ 60 y descripciones ≤ 155 caracteres, sin precio escrito ni conteo de modelos", () => {
    for (const title of [seo.title!, seo.titleWithPrice!]) expect(sinMarca(title).length).toBeLessThanOrEqual(60);
    for (const description of [seo.description!, seo.descriptionWithPrice!]) {
      expect(sinMarca(description).length).toBeLessThanOrEqual(155);
      expect(description.toLowerCase()).toContain("silla para pedicure");
      expect(description.toLowerCase()).toContain("butaco para manicure");
    }
    for (const text of [seo.title!, seo.description!, sinMarca(seo.titleWithPrice!), sinMarca(seo.descriptionWithPrice!)]) {
      expect(text.toLowerCase()).not.toMatch(/\$|gratis|modelos/);
    }
  });

  it("párrafos de 120 a 180 palabras con las 4 búsquedas", () => {
    const words = body.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(180);
    for (const frase of ["butaco para manicure", "silla para pedicure", "silla para manicurista", "butacos para uñas"]) {
      expect(body.toLowerCase()).toContain(frase);
    }
  });

  it("enlaza a /mesa-manicura y /tarimas-pedicure", () => {
    expect(hrefs).toContain("/mesa-manicura");
    expect(hrefs).toContain("/tarimas-pedicure");
  });

  it("ALT de las fotos con 'butaco para manicure' y 'silla para pedicure'", () => {
    expect(seo.altSuffix).toContain("butaco para manicure");
    expect(seo.altSuffix).toContain("silla para pedicure");
  });
});

// Tarjeta rxyfsotm: 5 preguntas visibles y el JSON-LD FAQPage con el mismo texto, solo en estas dos categorías.
describe("preguntas frecuentes con JSON-LD en /tarimas-pedicure y /esmalteros", () => {
  for (const slug of ["tarimas-pedicure", "esmalteros"]) {
    const seo = getCategorySeoContent(slug)!;

    it(`${slug}: de 4 a 5 preguntas y el FAQPage igual letra por letra`, () => {
      expect(seo.faqJsonLd).toBe(true);
      const faq = seo.faq!;
      expect(faq.length).toBeGreaterThanOrEqual(4);
      expect(faq.length).toBeLessThanOrEqual(5);
      const ld = categoryFaqJsonLd(faq);
      expect(ld["@type"]).toBe("FAQPage");
      expect(ld.mainEntity).toEqual(
        faq.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
      );
    });

    it(`${slug}: ninguna medida numérica escrita a mano`, () => {
      const text = seo.faq!.map((f) => `${f.question} ${f.answer}`).join(" ");
      expect(text).not.toMatch(/\d+([.,]\d+)?\s*(cm|mm|m|metros?|cent[ií]metros?)\b|\d\s*x\s*\d/i);
    });
  }

  it("mesa-manicura: 6 preguntas, FAQPage y las palabras pedidas, sin medidas a mano", () => {
    const seo = getCategorySeoContent("mesa-manicura")!;
    expect(seo.faqJsonLd).toBe(true);
    expect(seo.faq!.length).toBe(6);
    const text = seo.faq!.map((f) => `${f.question} ${f.answer}`).join(" ").toLowerCase();
    for (const w of ["mesa manicura", "mesa de manicura", "mesa para manicure", "mesa manicurista", "envío gratis"]) {
      expect(text).toContain(w);
    }
    expect(text).not.toMatch(/taller|aliad|proveedora/);
    expect(text).not.toMatch(/\d+([.,]\d+)?\s*(cm|mm|m|metros?)\b/);
  });

  it("las demás categorías no llevan FAQPage", () => {
    for (const slug of ["butacos-mani-y-pedy", "combo-de-camillas"]) {
      expect(getCategorySeoContent(slug)?.faqJsonLd).toBeUndefined();
    }
  });
});
