// Página propia "Muebles para spa de uñas" (tarjeta frg3bvs1, Search Console dic-2026): agrupa las
// categorías de uñas en bloques. Textos fijos en código, sin precios ni cifras (los precios salen del
// catálogo en cada tarjeta de producto). Misma plantilla que /camilla-para-pestanas.

import type { CategorySeoContent } from "./category-seo-content";

export const SPA_UNAS_PATH = "/muebles-para-spa-de-unas";

export const SPA_UNAS_LINK_TEXT = "muebles para spa de uñas";

/** Productos por bloque: la página no queda kilométrica y cada bloque enlaza a su categoría completa. */
export const SPA_UNAS_PRODUCTS_PER_BLOCK = 4;

type SpaUnasBlockDef = {
  key: string;
  title: string;
  /** Slug fijo de la categoría; null = se busca por nombre (`namePattern`). */
  slug: string | null;
  namePattern?: RegExp;
};

// "Combos Mesa y Sillas": su slug no está en el código (la base la llama "COMBO MESAS Y SILLAS"),
// así que se reconoce por el nombre y el enlace usa el slug que trae la base.
export const SPA_UNAS_BLOCKS: SpaUnasBlockDef[] = [
  { key: "mesa-manicura", title: "Mesas de manicura", slug: "mesa-manicura" },
  { key: "combos-mesa-y-sillas", title: "Combos de mesa y sillas", slug: null, namePattern: /combo.*mesa.*silla/i },
  { key: "tarimas-pedicure", title: "Tarimas para pedicure", slug: "tarimas-pedicure" },
  { key: "poltronas-tipo-spa", title: "Poltronas tipo spa", slug: "poltronas-tipo-spa" },
  { key: "butacos-mani-y-pedy", title: "Butacos y sillas para mani y pedi", slug: "butacos-mani-y-pedy" },
  { key: "esmalteros", title: "Esmalteros", slug: "esmalteros" },
];

/** Slugs fijos (para la consulta); el bloque de combos se busca por nombre de categoría. */
export const SPA_UNAS_FIXED_SLUGS = SPA_UNAS_BLOCKS.flatMap((block) => (block.slug ? [block.slug] : []));

export const SPA_UNAS_SEO: CategorySeoContent = {
  title: "Muebles para spa de uñas: mesas, poltronas y tarimas | Magilus",
  description:
    "Muebles para spa de uñas de fábrica: mesas de manicura, poltronas tipo spa, tarimas de pedicure, butacos y esmalteros. Cali y Bogotá. Cotiza por WhatsApp.",
  h1: "Muebles para spa de uñas",
  paragraphs: [
    [
      "En Magilus somos fabricantes de muebles para spa de uñas y aquí reunimos, en un solo lugar, todo lo que necesitas para montar o renovar tu salón: puestos de manicure, sillas de pedicure, tarimas, butacos y organizadores para tus esmaltes. Trabajamos con salones de uñas, spas, centros de estética y manicuristas independientes que quieren un espacio cómodo, ordenado y con buena imagen desde el primer día.",
    ],
    [
      "Para el puesto de manicure tenemos ",
      { text: "mesas de manicura", href: "/mesa-manicura" },
      " en varios modelos, algunos con esmaltero, y combos que traen la mesa con sus sillas del mismo color. Para el pedicure fabricamos ",
      { text: "poltronas tipo spa", href: "/poltronas-tipo-spa" },
      " donde tu clienta se recuesta y descansa, y ",
      { text: "tarimas para pedicure", href: "/tarimas-pedicure" },
      " que la ponen a una altura cómoda para que trabajes sin forzar la espalda. Completa el puesto con ",
      { text: "butacos para mani y pedi", href: "/butacos-mani-y-pedy" },
      " y con ",
      { text: "esmalteros", href: "/esmalteros" },
      " de madera o de pared para tener los colores a la vista.",
    ],
    [
      "Cada mueble se hace en nuestros talleres de Cali y Bogotá, así que te ayudamos a escoger el modelo, el color y el tapizado que combinen con tu salón. Antes de comprar, revisa las medidas en la ficha de cada producto y compáralas con el espacio que tienes; si falta una medida, pídesela a la asesora. El precio de cada modelo está en su ficha.",
    ],
    [
      "Abajo ves algunos modelos de cada línea; entra a cada categoría para ver todos. Escríbenos por WhatsApp, cuéntanos cómo es tu spa de uñas y una asesora te ayuda a elegir.",
    ],
  ],
  altSuffix: "mueble para spa de uñas",
  faq: [
    {
      question: "¿Qué muebles necesito para un spa de uñas?",
      answer:
        "Lo básico es una mesa de manicura con sus sillas, una poltrona o una tarima para pedicure, un butaco para la manicurista y un esmaltero. La asesora te ayuda a armarlo según tu espacio.",
    },
    {
      question: "¿Puedo escoger el color?",
      answer: "Sí. Fabricamos en Cali y Bogotá y eliges el color y el tapizado antes de que empecemos.",
    },
    {
      question: "¿Hacen envíos a mi ciudad?",
      answer: "Sí, enviamos a muchas ciudades de Colombia. Consulta la tuya en la página de cobertura o pregúntale a la asesora.",
    },
  ],
};

type SpaUnasCandidate = {
  name: string;
  category?: { slug: string; name: string } | null;
};

export type SpaUnasBlock<T> = {
  key: string;
  title: string;
  href: string;
  products: T[];
};

function matchesBlock(block: SpaUnasBlockDef, category: { slug: string; name: string }): boolean {
  return block.slug ? category.slug === block.slug : Boolean(block.namePattern?.test(category.name));
}

/** Arma los bloques en el orden fijo; un bloque sin productos visibles no sale. */
export function buildSpaUnasBlocks<T extends SpaUnasCandidate>(products: T[]): SpaUnasBlock<T>[] {
  return SPA_UNAS_BLOCKS.flatMap((block) => {
    const matches = products
      .filter((product) => product.category && matchesBlock(block, product.category))
      .sort((left, right) => left.name.localeCompare(right.name, "es"));
    if (matches.length === 0) return [];
    // El enlace usa el slug que trae la base (clave para el bloque de combos).
    const href = `/${matches[0].category!.slug}`;
    return [{ key: block.key, title: block.title, href, products: matches.slice(0, SPA_UNAS_PRODUCTS_PER_BLOCK) }];
  });
}
