// Página propia "Muebles para salón de belleza" (T-1160, Mapa de palabras v2: "falta página"): reúne las líneas de un
// salón completo (peluquería, uñas y spa) en bloques. Textos fijos en código, sin precios ni cifras. Misma plantilla que
// /muebles-para-barberia; los bloques se arman con buildBarberiaBlocks. Aquí sí se nombran Cali y Bogotá (lo pide la
// tarjeta; la de barbería no las nombra por decisión del dueño solo para esa página).
// /muebles-para-spa aún no existe: cuando se cree, su tarjeta suma el enlace aquí.

import { BARBERIA_PATH } from "./barberia-page";
import type { CategorySeoContent } from "./category-seo-content";
import { SPA_UNAS_PATH } from "./spa-unas-page";

export const SALON_BELLEZA_PATH = "/muebles-para-salon-de-belleza";

export const SALON_BELLEZA_LINK_TEXT = "muebles para salón de belleza";

// Hidráulicas y neumáticas en un solo bloque, y las lavacabezas en otro: la página no queda larga.
export const SALON_BELLEZA_BLOCKS: { key: string; title: string; slugs: string[] }[] = [
  { key: "sillas", title: "Sillas hidráulicas y neumáticas", slugs: ["sillas-hidraulicas", "sillas-neumaticas"] },
  { key: "tocadores-camerino", title: "Tocadores", slugs: ["tocadores-camerino"] },
  { key: "lavacabezas", title: "Lavacabezas", slugs: ["lavacabezas-fibra-de-vidrio", "lavacabezas-en-porcelana"] },
  { key: "mesa-manicura", title: "Mesas de manicura", slugs: ["mesa-manicura"] },
  { key: "camilla", title: "Camillas", slugs: ["camilla"] },
  { key: "recepciones", title: "Recepciones", slugs: ["recepciones"] },
  { key: "salas-de-espera", title: "Salas de espera", slugs: ["salas-de-espera"] },
];

export const SALON_BELLEZA_SLUGS = SALON_BELLEZA_BLOCKS.flatMap((block) => block.slugs);

export const SALON_BELLEZA_SEO: CategorySeoContent = {
  title: "Muebles para salón de belleza: peluquería, uñas y spa | Magilus",
  description:
    "Muebles para salón de belleza de fábrica: sillas, tocadores, lavacabezas, mesas de manicura, camillas, recepciones y salas de espera. Cotiza por WhatsApp.",
  h1: "Muebles para salón de belleza: peluquería, uñas y spa",
  paragraphs: [
    [
      "En Magilus fabricamos muebles para salón de belleza en nuestras sedes de Cali y Bogotá, y aquí reunimos en un solo lugar lo que necesitas para montar o renovar tu local: peluquería, uñas y spa. Si buscas mobiliario para salón de belleza que combine entre sí, con buena imagen y pensado para el trabajo de todos los días, empieza por aquí.",
    ],
    [
      "En la zona de peluquería, el centro de cada puesto es la silla: mira las ",
      { text: "sillas hidráulicas", href: "/sillas-hidraulicas" },
      " y las ",
      { text: "sillas neumáticas", href: "/sillas-neumaticas" },
      ". Frente a ella va el ",
      { text: "tocador con espejo", href: "/tocadores-camerino" },
      ", y para el lavado tenemos ",
      { text: "lavacabezas en fibra de vidrio", href: "/lavacabezas-fibra-de-vidrio" },
      " y ",
      { text: "lavacabezas en porcelana", href: "/lavacabezas-en-porcelana" },
      ". Para el área de uñas están las ",
      { text: "mesas de manicura", href: "/mesa-manicura" },
      ", y para tratamientos y masajes, las ",
      { text: "camillas", href: "/camilla" },
      ". A la entrada, una ",
      { text: "recepción", href: "/recepciones" },
      " y una ",
      { text: "sala de espera", href: "/salas-de-espera" },
      " reciben a tus clientes.",
    ],
    [
      "Si tu negocio es solo de caballeros, mira los ",
      { text: "muebles para barbería", href: BARBERIA_PATH },
      "; si te dedicas a manos y pies, los ",
      { text: "muebles para spa de uñas", href: SPA_UNAS_PATH },
      ". Estos muebles para peluquería se hacen en el color y el tapizado que elijas; revisa las medidas en la ficha de cada producto antes de comprar.",
    ],
    [
      "Abajo ves algunos modelos de cada línea; entra a cada categoría para ver todos. Escríbenos por WhatsApp, cuéntanos cómo es tu salón y una asesora te ayuda a elegir.",
    ],
  ],
  altSuffix: "mueble para salón de belleza",
  faq: [
    {
      question: "¿Qué muebles necesito para un salón de belleza?",
      answer:
        "Depende de los servicios: sillas y tocadores para peluquería, lavacabezas, mesas de manicura para uñas, camillas para spa, y una recepción con sala de espera. La asesora te ayuda a armarlo según tu espacio.",
    },
    {
      question: "¿Dónde fabrican los muebles?",
      answer: "Los fabricamos en nuestras sedes de Cali y Bogotá, y eliges el color y el tapizado antes de que empecemos.",
    },
    {
      question: "¿Hacen envíos a mi ciudad?",
      answer: "Sí, enviamos a muchas ciudades de Colombia. Consulta la tuya en la página de cobertura o pregúntale a la asesora.",
    },
  ],
};
