// Página propia "Muebles para spa y estética" (tarjeta c2l1ixhf, Mapa de palabras v2: "muebles para spa" falta página):
// agrupa camillas, combos de camillas y auxiliares de estética en bloques. Textos fijos en código, sin precios, cifras,
// envíos ni ciudades. Misma plantilla que /muebles-para-barberia. Título y H1 dicen "muebles" (no "camillas") para no
// competir con /camilla.

import type { CategorySeoContent } from "./category-seo-content";

export const SPA_MASAJES_PATH = "/muebles-para-spa";

export const SPA_MASAJES_LINK_TEXT = "muebles para spa";

/** Productos por bloque: la página no queda kilométrica y cada bloque enlaza a su categoría completa. */
export const SPA_MASAJES_PRODUCTS_PER_BLOCK = 4;

export const SPA_MASAJES_BLOCKS: { key: string; title: string; slugs: string[] }[] = [
  { key: "camilla", title: "Camillas para spa y masaje", slugs: ["camilla"] },
  { key: "combo-de-camillas", title: "Combos de camillas", slugs: ["combo-de-camillas"] },
  { key: "auxiliares-de-estetica", title: "Auxiliares de estética", slugs: ["auxiliares-de-estetica"] },
];

export const SPA_MASAJES_SLUGS = SPA_MASAJES_BLOCKS.flatMap((block) => block.slugs);

export const SPA_MASAJES_SEO: CategorySeoContent = {
  title: "Muebles para spa y estética | Magilus",
  description:
    "Muebles para spa de masajes y estética de fábrica: camillas hidráulicas y curvas, combos de camillas, auxiliares, salas de espera y recepciones.",
  h1: "Muebles para spa y estética",
  paragraphs: [
    [
      "En Magilus fabricamos muebles para spa y centros de estética, y aquí reunimos en un solo lugar lo que necesitas para montar o renovar tu cabina: camillas, combos, carritos auxiliares, salas de espera y recepciones. Trabajamos con spas que abren su primera cabina, con centros que están creciendo y con terapeutas independientes que quieren un espacio cómodo y con buena imagen.",
    ],
    [
      "El centro de unos buenos muebles para spa de masajes es la camilla. Mira nuestras ",
      { text: "camillas para spa y masaje", href: "/camilla" },
      ": las hidráulicas suben y bajan para que trabajes a la altura correcta, y las curvas acomodan mejor el cuerpo en tratamientos largos y en el trabajo de ",
      { text: "pestañas", href: "/camilla-para-pestanas" },
      ". Si vas a equipar la cabina completa, los ",
      { text: "combos de camillas", href: "/combo-de-camillas" },
      " juntan la camilla con sus complementos. Para tener aceites, toallas y herramientas a la mano están los ",
      { text: "auxiliares de estética", href: "/auxiliares-de-estetica" },
      ".",
    ],
    [
      "La primera impresión empieza en la entrada: completa el lugar con ",
      { text: "salas de espera", href: "/salas-de-espera" },
      " y ",
      { text: "recepciones", href: "/recepciones" },
      " que combinen con tus cabinas. Te ayudamos a escoger el modelo, el color y el tapizado. Antes de comprar, revisa las medidas en la ficha de cada producto y compáralas con tu espacio; el precio de cada modelo también está en su ficha.",
    ],
    [
      "Abajo ves algunos modelos de cada línea; entra a cada categoría para ver todos. Escríbenos por WhatsApp, cuéntanos cómo es tu spa y una asesora te ayuda a elegir.",
    ],
  ],
  altSuffix: "mueble para spa",
  faq: [
    {
      question: "¿Qué muebles necesita un spa de masajes?",
      answer:
        "Lo básico es una camilla por cabina, un carrito auxiliar para aceites y toallas, y una sala de espera con su recepción. La asesora te ayuda a armarlo según tu espacio.",
    },
    {
      question: "¿En qué se diferencian la camilla hidráulica y la curva?",
      answer:
        "La hidráulica sube y baja para ajustar la altura de trabajo. La curva tiene una forma que acomoda mejor el cuerpo y se usa mucho en pestañas y tratamientos faciales.",
    },
    {
      question: "¿Puedo escoger el color?",
      answer: "Sí. Somos fabricantes y eliges el color y el tapizado antes de que empecemos.",
    },
  ],
};

export type SpaMasajesBlock<T> = { key: string; title: string; href: string; products: T[] };

/** Arma los bloques en el orden fijo; un bloque sin productos visibles no sale. */
export function buildSpaMasajesBlocks<T extends { name: string; category?: { slug: string } | null }>(
  products: T[],
): SpaMasajesBlock<T>[] {
  return SPA_MASAJES_BLOCKS.flatMap((block) => {
    const matches = products
      .filter((product) => product.category && block.slugs.includes(product.category.slug))
      .sort((left, right) => left.name.localeCompare(right.name, "es"));
    if (matches.length === 0) return [];
    return [{ key: block.key, title: block.title, href: `/${block.slugs[0]}`, products: matches.slice(0, SPA_MASAJES_PRODUCTS_PER_BLOCK) }];
  });
}
