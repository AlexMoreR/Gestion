// Página propia "Muebles para salón de belleza" (tarjeta mfhlks20, T-1160; Mapa de palabras v2: "falta página" para
// mobiliario para salón de belleza y muebles para peluquería). Agrupa sillas, tocadores, lavacabezas, manicura, camillas,
// recepciones y salas de espera. Textos fijos en código, sin precios ni cifras. Misma plantilla que /muebles-para-barberia
// (los bloques se arman con buildBarberiaBlocks). Aquí sí se nombran Cali y Bogotá: lo pide la tarjeta.

import type { CategorySeoContent } from "./category-seo-content";

export const SALON_BELLEZA_PATH = "/muebles-para-salon-de-belleza";

export const SALON_BELLEZA_LINK_TEXT = "muebles para salón de belleza";

// Hidráulicas y neumáticas en un solo bloque, y lavacabezas en otro, como en barbería: la página no queda larga.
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
      "En Magilus fabricamos muebles para salón de belleza en Cali y Bogotá, y aquí reunimos en un solo lugar el mobiliario para salón de belleza que necesitas para montar o renovar tu negocio: peluquería, uñas y spa. Trabajamos con salones que abren su primer local, con los que están creciendo y con estilistas independientes que quieren un espacio cómodo y con buena imagen.",
    ],
    [
      "En la zona de peluquería, el puesto empieza por la silla: las ",
      { text: "sillas hidráulicas", href: "/sillas-hidraulicas" },
      " y las ",
      { text: "sillas neumáticas", href: "/sillas-neumaticas" },
      " suben, bajan y giran. Frente a ellas va el ",
      { text: "tocador", href: "/tocadores-camerino" },
      ", con espejo o flotante. Para lavar el cabello tenemos ",
      { text: "lavacabezas en fibra de vidrio", href: "/lavacabezas-fibra-de-vidrio" },
      " y ",
      { text: "lavacabezas en porcelana", href: "/lavacabezas-en-porcelana" },
      ". Si tu salón también hace uñas, mira las ",
      { text: "mesas de manicura", href: "/mesa-manicura" },
      ", y para cejas, pestañas o masajes, las ",
      { text: "camillas", href: "/camilla" },
      ".",
    ],
    [
      "La primera impresión empieza en la entrada: completa tu salón con ",
      { text: "recepciones", href: "/recepciones" },
      " y ",
      { text: "salas de espera", href: "/salas-de-espera" },
      " que combinen con el resto de tus ",
      { text: "muebles para peluquería", href: "/muebles-para-peluqueria" },
      ". Te ayudamos a escoger el modelo, el color y el tapizado. Antes de comprar, revisa las medidas en la ficha de cada producto; el precio también está ahí.",
    ],
    [
      "¿Tu negocio es más de una línea? Mira también los ",
      { text: "muebles para barbería", href: "/muebles-para-barberia" },
      ", los ",
      { text: "muebles para spa de uñas", href: "/muebles-para-spa-de-unas" },
      " y los ",
      { text: "muebles para spa", href: "/muebles-para-spa" },
      ". Abajo ves algunos modelos de cada línea; escríbenos por WhatsApp y una asesora te ayuda a elegir.",
    ],
  ],
  altSuffix: "mueble para salón de belleza",
  faq: [
    {
      question: "¿Qué muebles necesito para un salón de belleza?",
      answer:
        "Lo básico es una silla y un tocador por puesto, un lavacabezas y una recepción con su sala de espera. Si haces uñas o tratamientos, suma mesas de manicura o camillas. La asesora te ayuda a armarlo según tu espacio.",
    },
    {
      question: "¿Dónde fabrican los muebles?",
      answer: "Fabricamos en Cali y Bogotá, y eliges el color y el tapizado antes de que empecemos.",
    },
    {
      question: "¿Hacen envíos a mi ciudad?",
      answer: "Sí, enviamos a muchas ciudades de Colombia. Consulta la tuya en la página de cobertura o pregúntale a la asesora.",
    },
  ],
};
