// Página propia "Muebles para barbería" (tarjeta omcdoh0s, autocompletar de Google Colombia dic-2026): agrupa las
// categorías de barbería en bloques. Textos fijos en código, sin precios ni cifras. Misma plantilla que
// /muebles-para-spa-de-unas. Decisión del dueño: "Somos fabricantes a nivel nacional" (sin nombrar ciudades).

import type { CategorySeoContent } from "./category-seo-content";

export const BARBERIA_PATH = "/muebles-para-barberia";

export const BARBERIA_LINK_TEXT = "muebles para barbería";

/** Productos por bloque: la página no queda kilométrica y cada bloque enlaza a su categoría completa. */
export const BARBERIA_PRODUCTS_PER_BLOCK = 4;

// Lavacabezas son dos categorías en la base: un solo bloque, y el enlace va a la primera que tenga productos.
export const BARBERIA_BLOCKS: { key: string; title: string; slugs: string[] }[] = [
  { key: "sillas-de-barberia", title: "Sillas de barbería", slugs: ["sillas-de-barberia"] },
  { key: "sillas-hidraulicas", title: "Sillas hidráulicas", slugs: ["sillas-hidraulicas"] },
  { key: "tocadores-camerino", title: "Tocadores de peluquería", slugs: ["tocadores-camerino"] },
  { key: "lavacabezas", title: "Lavacabezas", slugs: ["lavacabezas-fibra-de-vidrio", "lavacabezas-en-porcelana"] },
  { key: "auxiliares-de-peluqueria", title: "Auxiliares de peluquería", slugs: ["auxiliares-de-peluqueria"] },
];

export const BARBERIA_SLUGS = BARBERIA_BLOCKS.flatMap((block) => block.slugs);

export const BARBERIA_SEO: CategorySeoContent = {
  title: "Muebles para barbería: sillas, tocadores y lavacabezas | Magilus",
  description:
    "Muebles para barbería de fábrica: sillas de barbero, sillas hidráulicas, tocadores con espejo, lavacabezas y carritos auxiliares. Cotiza por WhatsApp.",
  h1: "Muebles para barbería",
  paragraphs: [
    [
      "En Magilus somos fabricantes a nivel nacional de muebles para barbería y aquí reunimos, en un solo lugar, lo que necesitas para montar o renovar tu local: sillas de barbero, tocadores, lavacabezas y carritos auxiliares. Trabajamos con barberías que abren su primer local, con las que están creciendo y con barberos independientes que quieren un espacio cómodo y con buena imagen desde el primer corte.",
    ],
    [
      "El centro de cada puesto es la silla. Nuestras ",
      { text: "sillas de barbería", href: "/sillas-de-barberia" },
      " suben, bajan y giran, y algunos modelos se reclinan para el afeitado y el arreglo de barba. Si prefieres una silla más versátil, mira las ",
      { text: "sillas hidráulicas", href: "/sillas-hidraulicas" },
      ". Frente a la silla va el ",
      { text: "tocador para peluquería", href: "/tocadores-camerino" },
      ", con espejo o flotante, para que tu cliente se vea mientras lo atiendes. Para lavar el cabello tenemos ",
      { text: "lavacabezas en fibra de vidrio", href: "/lavacabezas-fibra-de-vidrio" },
      " y ",
      { text: "lavacabezas en porcelana", href: "/lavacabezas-en-porcelana" },
      ", y para tener las máquinas y los productos a la mano, el ",
      { text: "auxiliar de barbería", href: "/auxiliares-de-peluqueria" },
      ".",
    ],
    [
      "¿Buscas muebles de madera, con espejo o de estilo moderno? Te ayudamos a escoger el modelo, el color y el tapizado que combinen con tu barbería. Antes de comprar, revisa las medidas en la ficha de cada producto y compáralas con tu espacio; si falta una medida, pídesela a la asesora. El precio de cada modelo está en su ficha.",
    ],
    [
      "Abajo ves algunos modelos de cada línea; entra a cada categoría para ver todos. Escríbenos por WhatsApp, cuéntanos cómo es tu barbería y una asesora te ayuda a elegir.",
    ],
  ],
  altSuffix: "mueble para barbería",
  faq: [
    {
      question: "¿Qué muebles necesito para una barbería?",
      answer:
        "Lo básico es una silla de barbero por puesto, un tocador con espejo, un lavacabezas y un carrito auxiliar para las máquinas. La asesora te ayuda a armarlo según tu espacio.",
    },
    {
      question: "¿Puedo escoger el color?",
      answer: "Sí. Somos fabricantes a nivel nacional y eliges el color y el tapizado antes de que empecemos.",
    },
    {
      question: "¿Hacen envíos a mi ciudad?",
      answer: "Sí, enviamos a muchas ciudades de Colombia. Consulta la tuya en la página de cobertura o pregúntale a la asesora.",
    },
  ],
};

export type BarberiaBlock<T> = { key: string; title: string; href: string; products: T[] };

/** Arma los bloques en el orden fijo; un bloque sin productos visibles no sale. */
// `blocks` opcional: /muebles-para-salon-de-belleza reutiliza esta función con su propia lista.
export function buildBarberiaBlocks<T extends { name: string; category?: { slug: string } | null }>(
  products: T[],
  blocks: { key: string; title: string; slugs: string[] }[] = BARBERIA_BLOCKS,
): BarberiaBlock<T>[] {
  return blocks.flatMap((block) => {
    const matches = products
      .filter((product) => product.category && block.slugs.includes(product.category.slug))
      .sort((left, right) => left.name.localeCompare(right.name, "es"));
    if (matches.length === 0) return [];
    const slug = block.slugs.find((s) => matches.some((product) => product.category!.slug === s))!;
    return [{ key: block.key, title: block.title, href: `/${slug}`, products: matches.slice(0, BARBERIA_PRODUCTS_PER_BLOCK) }];
  });
}
