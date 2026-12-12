import { describe, expect, it } from "vitest";
import { categorySeoParagraphText } from "./category-seo-content";
import { getProductSeoContent } from "./product-seo-content";

const SLUG = "camilla-fija-de-madera-con-cajones-cav11";

describe("getProductSeoContent", () => {
  const seo = getProductSeoContent(SLUG)!;
  const text = categorySeoParagraphText(seo.paragraph);

  it("trae los textos fijos de la CAV11", () => {
    expect(seo.title).toBe("Camilla fija de madera con cajones para masajes");
    expect(seo.h1).toBe("Camilla fija de madera con cajones para masajes");
  });

  it("descripción de 155 caracteres o menos", () => {
    expect(seo.description.length).toBeLessThanOrEqual(155);
  });

  it("párrafo de 120 a 200 palabras con las 3 frases y enlace a /camilla", () => {
    const words = text.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(200);
    for (const phrase of ["camilla de madera", "camilla fija para masajes", "camilla con cajones"]) {
      expect(text).toContain(phrase);
    }
    expect(seo.paragraph.some((s) => typeof s !== "string" && s.href === "/camilla")).toBe(true);
  });

  it("sin precios, envío gratis, descuentos ni garantías; título sin la marca", () => {
    const all = `${seo.title} ${seo.description} ${seo.h1} ${text}`.toLowerCase();
    for (const banned of ["$", "gratis", "descuento", "garantía"]) expect(all).not.toContain(banned);
    expect(seo.title).not.toContain("Magilus");
  });

  it("un slug que no está en la tabla devuelve null", () => {
    expect(getProductSeoContent("camilla-curva-cav14")).toBeNull();
    expect(getProductSeoContent(undefined)).toBeNull();
    expect(getProductSeoContent("constructor")).toBeNull();
  });
});

describe("getProductSeoContent — mesa MMV10", () => {
  const seo = getProductSeoContent("mesa-manicura-mmv10")!;
  const text = categorySeoParagraphText(seo.paragraph);

  it("trae el título y la descripción fijos y deja el H1 de siempre", () => {
    expect(seo.title).toBe("Mesa manicurista: mesa de manicura doble esmaltero");
    expect(seo.title.length).toBeLessThanOrEqual(50);
    expect(`${seo.title} | Magilus`.length).toBeLessThanOrEqual(60);
    for (const phrase of ["mesa manicurista", "mesa de manicura"]) {
      expect(seo.title.toLowerCase()).toContain(phrase);
    }
    expect(seo.description).toBe(
      "Mesa para manicure con doble esmaltero, hecha por Magilus en Cali y Bogotá: tu mesa manicurista. Mira fotos, medidas y precio y cotiza por WhatsApp.",
    );
    expect(seo.description.length).toBeLessThanOrEqual(155);
    for (const phrase of ["mesa para manicure", "mesa manicurista"]) {
      expect(seo.description.toLowerCase()).toContain(phrase);
    }
    expect(seo.h1).toBeUndefined();
  });

  it("párrafo de 120 a 200 palabras con las frases y enlaces a /mesa-manicura, /esmalteros y /tarimas-pedicure", () => {
    const words = text.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(200);
    for (const phrase of [
      "mesa manicura",
      "mesa de manicura",
      "mesa para uñas",
      "mesa manicurista",
      "mesa para manicure",
    ]) {
      expect(text.toLowerCase()).toContain(phrase);
    }
    const links = seo.paragraph.filter((s) => typeof s !== "string").map((s) => s.href);
    expect(links).toEqual(["/mesa-manicura", "/esmalteros", "/tarimas-pedicure"]);
  });

  it("sin precios, cifras, envío gratis, descuentos ni garantías", () => {
    const all = `${seo.title} ${seo.description} ${text}`.toLowerCase();
    for (const banned of ["$", "%", "gratis", "descuento", "garantía"]) expect(all).not.toContain(banned);
    expect(all).not.toMatch(/\d/);
    expect(seo.title).not.toContain("Magilus");
  });

  it("otra ficha de la misma categoría no trae textos fijos", () => {
    expect(getProductSeoContent("mesa-manicura-mmv11")).toBeNull();
  });
});

describe("getProductSeoContent — mesa MMV03", () => {
  const seo = getProductSeoContent("mesa-manicura-mmv03")!;
  const text = categorySeoParagraphText(seo.paragraph);

  it("trae el título, la descripción y el H1 fijos", () => {
    expect(seo.title).toBe("Mesa de manicura sencilla de fábrica");
    expect(`${seo.title} | Magilus`.length).toBeLessThanOrEqual(60);
    expect(seo.description).toBe(
      "Mesa de manicura sencilla, hecha por Magilus en Cali y Bogotá para manicuristas y salones de uñas. Mira fotos, medidas y precio y cotiza por WhatsApp.",
    );
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.h1).toBe("Mesa de manicura sencilla");
  });

  it("párrafo de 120 a 200 palabras con las 3 frases y enlaces a /mesa-manicura y /esmalteros", () => {
    const words = text.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(200);
    for (const phrase of ["mesa manicura", "mesa de manicura", "mesa para uñas"]) {
      expect(text.toLowerCase()).toContain(phrase);
    }
    const links = seo.paragraph.filter((s) => typeof s !== "string").map((s) => s.href);
    expect(links).toEqual(["/mesa-manicura", "/esmalteros"]);
  });

  it("sin precios, cifras, envío gratis, descuentos ni garantías; título sin la marca", () => {
    const all = `${seo.title} ${seo.description} ${seo.h1} ${text}`.toLowerCase();
    for (const banned of ["$", "%", "gratis", "descuento", "garantía"]) expect(all).not.toContain(banned);
    expect(all).not.toMatch(/\d/);
    expect(seo.title).not.toContain("Magilus");
  });
});

describe("getProductSeoContent — mesa MMV004", () => {
  const seo = getProductSeoContent("mesa-manicura-mmv004")!;
  const text = categorySeoParagraphText(seo.paragraph);

  it("trae el título, la descripción y el H1 fijos", () => {
    expect(seo).not.toBeNull();
    expect(seo.title).toBe("Mesa de manicura con tres cajones y esmaltera");
    expect(`${seo.title} | Magilus`.length).toBeLessThanOrEqual(60);
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.h1).toBe("Mesa de manicura con tres cajones y esmaltera");
  });

  it("párrafo de 120 a 200 palabras con las 3 frases y enlaces a /mesa-manicura y /esmalteros", () => {
    const words = text.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(200);
    for (const phrase of ["mesa manicura", "mesa de manicura", "mesa para uñas"]) {
      expect(text.toLowerCase()).toContain(phrase);
    }
    const links = seo.paragraph.filter((s) => typeof s !== "string").map((s) => s.href);
    expect(links).toEqual(["/mesa-manicura", "/esmalteros"]);
  });

  it("sin precios, cifras, envío gratis, descuentos ni garantías; título sin la marca", () => {
    const all = `${seo.title} ${seo.description} ${seo.h1} ${text}`.toLowerCase();
    for (const banned of ["$", "%", "gratis", "descuento", "garantía"]) expect(all).not.toContain(banned);
    expect(all).not.toMatch(/\d/);
    expect(seo.title).not.toContain("Magilus");
  });
});

describe("getProductSeoContent — tarima TPV01", () => {
  const seo = getProductSeoContent("tarima-para-pedicure-tpv01")!;
  const text = categorySeoParagraphText(seo.paragraph);

  it("trae el título, la descripción y el H1 fijos", () => {
    expect(seo.title).toBe("Tarima para pedicure de 1 puesto con puf, de fábrica");
    expect(seo.description).toBe(
      "Tarima para pedicure de 1 puesto con brazos y puf, hecha por Magilus en Cali y Bogotá. Mira fotos, medidas y precio y cotiza por WhatsApp.",
    );
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.h1).toBe("Tarima para pedicure de 1 puesto con puf");
  });

  it("párrafo de 80 a 200 palabras con las 2 frases y enlaces a /tarimas-pedicure y /butacos-mani-y-pedy", () => {
    const words = text.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(80);
    expect(words).toBeLessThanOrEqual(200);
    for (const phrase of ["tarima para pedicure", "tarima de pedicure"]) {
      expect(text.toLowerCase()).toContain(phrase);
    }
    const links = seo.paragraph.filter((s) => typeof s !== "string").map((s) => s.href);
    expect(links).toEqual(["/tarimas-pedicure", "/butacos-mani-y-pedy"]);
  });

  it("sin precios, envío gratis, contraentrega, descuentos ni garantías; título sin la marca", () => {
    const all = `${seo.title} ${seo.description} ${seo.h1} ${text}`.toLowerCase();
    for (const banned of ["$", "gratis", "contraentrega", "descuento", "garantía"]) {
      expect(all).not.toContain(banned);
    }
    expect(seo.title).not.toContain("Magilus");
  });

  it("otra tarima no trae textos fijos", () => {
    expect(getProductSeoContent("tarima-spa")).toBeNull();
  });
});

describe("getProductSeoContent — camilla CAV16", () => {
  const seo = getProductSeoContent("camilla-hidraulica-cav16")!;
  const text = categorySeoParagraphText(seo.paragraph);

  it("trae el título, la descripción y el H1 fijos, con tilde", () => {
    expect(seo.title).toBe("Camilla hidráulica de 3 cuerpos para spa y estética");
    expect(seo.h1).toBe("Camilla hidráulica de 3 cuerpos");
    expect(seo.description.length).toBeLessThanOrEqual(155);
  });

  it("párrafo con 'camilla hidráulica' y enlaces a /camilla y a la CAV14", () => {
    expect(text.toLowerCase()).toContain("camilla hidráulica");
    const links = seo.paragraph.filter((s) => typeof s !== "string").map((s) => s.href);
    expect(links).toEqual(["/camilla", "/camilla/camilla-curva-lashista-cav14"]);
  });

  it("sin precios, cifras de descuento, envío gratis ni garantías; título sin la marca", () => {
    const all = `${seo.title} ${seo.description} ${seo.h1} ${text}`.toLowerCase();
    for (const banned of ["$", "%", "gratis", "descuento", "garantía"]) expect(all).not.toContain(banned);
    expect(seo.title).not.toContain("Magilus");
  });
});

describe("getProductSeoContent — camilla curva CAV14", () => {
  const seo = getProductSeoContent("camilla-curva-lashista-cav14")!;
  const text = categorySeoParagraphText(seo.paragraph);

  it("título con 'camilla curva lashista' y 'para pestañas', sin la marca y dentro del largo de Google", () => {
    expect(seo.title).toBe("Camilla curva lashista para pestañas CAV14");
    expect(`${seo.title} | Magilus`.length).toBeLessThanOrEqual(60);
    expect(seo.title).not.toContain("Magilus");
  });

  it("H1 propio con 'camilla curva', distinto al de /camilla-para-pestanas", () => {
    expect(seo.h1).toBe("Camilla curva lashista");
    expect(seo.h1!.toLowerCase()).toContain("camilla curva");
    expect(seo.h1!.toLowerCase()).not.toContain("para pestañas");
  });

  it("descripción de 155 caracteres o menos con Cali y Bogotá, fotos, medidas y precio y WhatsApp", () => {
    expect(seo.description.length).toBeLessThanOrEqual(155);
    for (const phrase of ["Cali y Bogotá", "fotos, medidas y precio", "cotiza por WhatsApp"]) {
      expect(seo.description).toContain(phrase);
    }
  });

  it("las 3 frases buscadas aparecen entre título, H1, descripción y párrafo", () => {
    const all = `${seo.title} ${seo.h1} ${seo.description} ${text}`.toLowerCase();
    for (const phrase of ["camilla curva", "camilla lashista", "camilla curva para pestañas"]) {
      expect(all).toContain(phrase);
    }
  });

  it("párrafo de 150 a 200 palabras con enlaces a /camilla, pestañas y combos", () => {
    const words = text.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(150);
    expect(words).toBeLessThanOrEqual(200);
    const links = seo.paragraph.filter((s) => typeof s !== "string").map((s) => s.href);
    expect(links).toEqual([
      "/camilla",
      "/camilla-para-pestanas",
      "/combo-de-camillas",
      "/camilla/camilla-curva-silla-neumatica-cmb02",
    ]);
    expect(getProductSeoContent("camilla-curva-silla-neumatica-cmb02")).not.toBeNull();
  });

  it("ALT de las fotos con 'camilla curva'; las demás fichas no traen ALT propio", () => {
    expect(seo.imageAlt!.toLowerCase()).toContain("camilla curva");
    expect(getProductSeoContent("camilla-para-spa-en-madera-cav12")!.imageAlt).toBeUndefined();
  });

  it("sin precios, envío gratis, descuentos ni garantías", () => {
    const all = `${seo.title} ${seo.description} ${seo.h1} ${seo.imageAlt} ${text}`.toLowerCase();
    for (const banned of ["$", "gratis", "descuento", "garantía"]) expect(all).not.toContain(banned);
  });
});

describe("getProductSeoContent — camilla CAV12", () => {
  const seo = getProductSeoContent("camilla-para-spa-en-madera-cav12")!;
  const text = categorySeoParagraphText(seo.paragraph);

  it("trae título, descripción y H1 fijos dentro del largo de Google", () => {
    expect(seo.title).toBe("Camilla para spa en madera para masajes");
    expect(seo.h1).toBe("Camilla para spa en madera");
    expect(`${seo.title} | Magilus`.length).toBeLessThanOrEqual(60);
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.description).toContain("hecha por Magilus en Cali y Bogotá");
    expect(seo.description).toContain("cotiza por WhatsApp");
  });

  it("párrafo de 120 a 200 palabras con las 3 frases y enlaces a /camilla y la CAV16", () => {
    const words = text.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(200);
    for (const phrase of [
      "camilla para spa",
      "camilla de madera",
      "camilla para masajes",
      "fábrica de camillas",
      "camillas de madera para spa",
      "fabricantes a nivel nacional",
    ]) {
      expect(text).toContain(phrase);
    }
    const links = seo.paragraph.filter((s) => typeof s !== "string").map((s) => s.href);
    expect(links).toEqual(["/camilla", "/camilla/camilla-hidraulica-cav16"]);
  });

  it("sin precios, cifras, envío gratis, descuentos ni garantías", () => {
    const all = `${seo.title} ${seo.description} ${seo.h1} ${text}`.toLowerCase();
    for (const banned of ["$", "%", "gratis", "descuento", "garantía"]) expect(all).not.toContain(banned);
    expect(all).not.toMatch(/\d/);
    expect(seo.title).not.toContain("Magilus");
  });
});

describe("getProductSeoContent — combos de camilla (CMB005, CMB022, CMB002)", () => {
  // Slugs reales del sitemap de magilus.com: CMB005 y CMB002 quedaron con el código viejo de 2 dígitos.
  const slugs = ["combo-camilla-divan-cmb05", "combo-camilla-cmb022", "camilla-curva-silla-neumatica-cmb02"];

  it("las llaves de 3 dígitos que no existen como slug ya no están", () => {
    expect(getProductSeoContent("combo-camilla-divan-cmb005")).toBeNull();
    expect(getProductSeoContent("camilla-curva-silla-neumatica-cmb002")).toBeNull();
  });

  it.each(slugs)("%s trae título, H1, descripción corta y enlace a /combo-de-camillas", (slug) => {
    const seo = getProductSeoContent(slug)!;
    expect(seo).not.toBeNull();
    expect(seo.title).toBeTruthy();
    expect(seo.h1).toBeTruthy();
    expect(seo.title).not.toContain("Magilus");
    expect(seo.description.length).toBeLessThanOrEqual(155);
    expect(seo.paragraph.some((s) => typeof s !== "string" && s.href === "/combo-de-camillas")).toBe(true);
  });

  it.each(slugs)("%s sin precios, contraentrega, envío ni gratis", (slug) => {
    const seo = getProductSeoContent(slug)!;
    const all = `${seo.title} ${seo.description} ${seo.h1} ${categorySeoParagraphText(seo.paragraph)}`.toLowerCase();
    for (const banned of ["$", "contraentrega", "gratis", "envío", "envio"]) expect(all).not.toContain(banned);
  });
});

describe("getProductSeoContent — fichas más vendidas, tanda 1", () => {
  // Slugs reales del sitemap de magilus.com, con el enlace a su categoría.
  const fichas: [string, string][] = [
    ["combo-camilla-divan-cmb05", "/combo-de-camillas"],
    ["camilla-portatil-cav03", "/camilla"],
    ["neut-cuadrada-snv09", "/sillas-neumaticas"],
    ["milenio-master-lcf02", "/lavacabezas-fibra-de-vidrio"],
  ];

  it.each(fichas)("%s: título ≤ 50 (≤ 60 con la marca), H1 = título, descripción ≤ 155 y enlace a %s", (slug, href) => {
    const seo = getProductSeoContent(slug)!;
    expect(seo).not.toBeNull();
    expect(seo.title.length).toBeLessThanOrEqual(50);
    expect(`${seo.title} | Magilus`.length).toBeLessThanOrEqual(60);
    expect(seo.title).not.toContain("Magilus");
    expect(seo.h1).toBe(seo.title);
    expect(seo.description.length).toBeLessThanOrEqual(155);
    const links = seo.paragraph.filter((s) => typeof s !== "string").map((s) => s.href);
    expect(links).toEqual([href]);
  });

  it.each(fichas)("%s sin precios, envío gratis, descuentos ni garantías", (slug) => {
    const seo = getProductSeoContent(slug)!;
    const all = `${seo.title} ${seo.description} ${seo.h1} ${categorySeoParagraphText(seo.paragraph)}`.toLowerCase();
    for (const banned of ["$", "gratis", "descuento", "garantía"]) expect(all).not.toContain(banned);
  });

  it("el combo diván dice que es el más vendido; la CAV03 trae sus medidas; el Milenio, sin grifería", () => {
    expect(categorySeoParagraphText(getProductSeoContent("combo-camilla-divan-cmb05")!.paragraph)).toContain(
      "nuestro combo de camilla más vendido",
    );
    expect(getProductSeoContent("camilla-portatil-cav03")!.description).toContain("180 cm de largo, 60 cm de ancho y 70 cm de alto");
    expect(getProductSeoContent("milenio-master-lcf02")!.description).toContain("sin grifería");
  });

  it("los slugs de 3 dígitos no traen textos fijos", () => {
    for (const slug of ["camilla-portatil-cav003", "neut-cuadrada-snv009", "milenio-master-lcf002"]) {
      expect(getProductSeoContent(slug)).toBeNull();
    }
  });
});
