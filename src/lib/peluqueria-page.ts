// Página propia "Muebles para peluquería" (tarjeta 9hmabklw; Search Console: "muebles peluqueria" en pos. 30 sin página
// que la gane). Solo peluquería: sillas, tocadores, lavacabezas, auxiliares, recepciones y salas de espera. Textos fijos
// en código, sin precios ni cifras. Misma plantilla que /muebles-para-salon-de-belleza (bloques con buildBarberiaBlocks).
// No nombra Cali ni Bogotá: eso queda a /muebles-peluqueria-cali y /muebles-peluqueria-bogota, para no competir con ellas.
// "Envío gratis" a secas en la descripción: decisión de Alexander del 2-dic.

import type { CategorySeoContent } from "./category-seo-content";

export const PELUQUERIA_PATH = "/muebles-para-peluqueria";

export const PELUQUERIA_LINK_TEXT = "muebles para peluquería";

export const PELUQUERIA_BLOCKS: { key: string; title: string; slugs: string[] }[] = [
  { key: "sillas", title: "Sillas hidráulicas y neumáticas", slugs: ["sillas-hidraulicas", "sillas-neumaticas"] },
  { key: "tocadores-camerino", title: "Tocadores", slugs: ["tocadores-camerino"] },
  { key: "lavacabezas", title: "Lavacabezas", slugs: ["lavacabezas-fibra-de-vidrio", "lavacabezas-en-porcelana"] },
  { key: "auxiliares-de-peluqueria", title: "Auxiliares", slugs: ["auxiliares-de-peluqueria"] },
  { key: "recepciones", title: "Recepciones", slugs: ["recepciones"] },
  { key: "salas-de-espera", title: "Salas de espera", slugs: ["salas-de-espera"] },
];

export const PELUQUERIA_SLUGS = PELUQUERIA_BLOCKS.flatMap((block) => block.slugs);

export const PELUQUERIA_SEO: CategorySeoContent = {
  title: "Muebles para peluquería de fábrica en Colombia | Magilus",
  description:
    "Muebles para peluquería de fábrica: sillas hidráulicas, lavacabezas, tocadores, auxiliares y recepción. Envío gratis. Cotiza hoy por WhatsApp.",
  h1: "Muebles para peluquería",
  paragraphs: [
    [
      "En Magilus fabricamos muebles para peluquería y te ayudamos a montar o renovar tu salón con mobiliario para peluquería hecho para tu espacio. Eliges el modelo, el color y el tapizado de cada mueble antes de que empecemos a fabricarlo.",
    ],
    [
      "Cada puesto empieza por la silla: las ",
      { text: "sillas hidráulicas", href: "/sillas-hidraulicas" },
      " y las ",
      { text: "sillas neumáticas", href: "/sillas-neumaticas" },
      " suben, bajan y giran para que trabajes cómoda. Frente a ella va el ",
      { text: "tocador", href: "/tocadores-camerino" },
      ", con espejo o flotante. Para lavar el cabello tenemos ",
      { text: "lavacabezas en fibra de vidrio", href: "/lavacabezas-fibra-de-vidrio" },
      " y ",
      { text: "lavacabezas en porcelana", href: "/lavacabezas-en-porcelana" },
      ". Tintes, secadores y planchas quedan a la mano en un carrito ",
      { text: "auxiliar de peluquería", href: "/auxiliares-de-peluqueria" },
      ", y tus clientes llegan a una buena ",
      { text: "recepción", href: "/recepciones" },
      " y esperan cómodos en la ",
      { text: "sala de espera", href: "/salas-de-espera" },
      ".",
    ],
    [
      "¿Atiendes también hombres o haces uñas y tratamientos? Mira los ",
      { text: "muebles para barbería", href: "/muebles-para-barberia" },
      " y los ",
      { text: "muebles para salón de belleza", href: "/muebles-para-salon-de-belleza" },
      ". Abajo ves algunos modelos de cada línea; escríbenos por WhatsApp y una asesora te ayuda a elegir.",
    ],
  ],
  altSuffix: "mueble para peluquería",
  faq: [
    {
      question: "¿Qué muebles necesito para una peluquería?",
      answer:
        "Lo básico es una silla y un tocador por puesto, un lavacabezas, un carrito auxiliar y una recepción con su sala de espera. La asesora te ayuda a armarlo según tu espacio.",
    },
    {
      question: "¿Puedo escoger el color y el tapizado?",
      answer: "Sí. Fabricamos cada mueble y eliges el color y el tapizado antes de que empecemos.",
    },
    {
      question: "¿Hacen envíos a mi ciudad?",
      answer: "Sí, enviamos a muchas ciudades de Colombia. Consulta la tuya en la página de cobertura o pregúntale a la asesora.",
    },
  ],
};
