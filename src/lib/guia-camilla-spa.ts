// Guía SEO "Cómo elegir una camilla para spa" (tarjeta t57vh8cw, mapa SEO v2: búsquedas tipo pregunta).
// Texto fijo en código, como sede-pages.ts. Sin cifras ni promesas al cliente: las medidas, precios y
// garantías viven en cada ficha (lo revisa la prueba).

import type { CategorySeoSegment } from "./category-seo-content";

export const GUIA_CAMILLA_SPA_PATH = "/guias/como-elegir-camilla-para-spa";

/** Texto del enlace de vuelta desde /camilla. */
export const GUIA_CAMILLA_SPA_LINK_TEXT = "cómo elegir una camilla para spa";

export type GuiaSection = { heading: string; paragraphs: CategorySeoSegment[][] };

export const GUIA_CAMILLA_SPA = {
  path: GUIA_CAMILLA_SPA_PATH,
  // Título como lo pidió la tarjeta (más de 60 caracteres; Google puede cortarlo). Va como `absolute`.
  title: "Cómo elegir una camilla para spa: fija, curva, tres cuerpos | Magilus",
  // H1 igual al título, como lo pide la tarjeta.
  h1: "Cómo elegir una camilla para spa: fija, curva, tres cuerpos | Magilus",
  description:
    "Guía para elegir camilla para spa: fija de madera, curva, tres cuerpos o hidráulica. Qué mirar en medidas, altura, tapizado y cuándo conviene un combo.",
  datePublished: "2026-12-04",
  intro: [
    [
      "Elegir la camilla es una de las decisiones más importantes al montar una cabina de spa, masajes, estética o pestañas. Es el mueble donde tu clienta pasa todo el servicio y donde tú trabajas varias horas al día, así que conviene pensar en el tipo de trabajo que haces, en el espacio que tienes y en cómo quieres que se vea tu cabina. En esta guía te contamos qué diferencia a cada tipo de camilla, qué revisar en medidas y altura, cómo escoger el tapizado y cuándo es mejor comprar un combo completo.",
    ],
  ] as CategorySeoSegment[][],
  sections: [
    {
      heading: "Tipos de camilla para spa",
      paragraphs: [
        [
          "La camilla fija de madera es la más sencilla y la más firme. Como no se pliega ni se mueve, se queda en su lugar sesión tras sesión y transmite seguridad a la clienta. Es ideal para masajes, limpiezas faciales y tratamientos corporales donde no necesitas cambiar la posición de la persona. Si además quieres guardar toallas, aceites y cremas a la mano, mira la ",
          { text: "camilla fija de madera con cajones", href: "/camilla/camilla-fija-de-madera-con-cajones-cav11" },
          ".",
        ],
        [
          "La camilla curva tiene una forma que acompaña el cuerpo y deja a la clienta recostada y relajada. Es la favorita de las lashistas, porque permite trabajar cerca del rostro durante mucho tiempo sin que la persona se incomode. Si haces extensiones de pestañas o lifting, la ",
          { text: "camilla curva lashista", href: "/camilla/camilla-curva-lashista-cav14" },
          " es un buen punto de partida, y en la colección de ",
          { text: "camillas para pestañas", href: "/camilla-para-pestanas" },
          " encuentras más opciones.",
        ],
        [
          "La camilla de tres cuerpos se divide en espaldar, asiento y reposapiés, y cada parte se ajusta por separado. Sirve para faciales, masajes y procedimientos donde la clienta pasa de estar sentada a estar acostada. La camilla hidráulica suma a eso la posibilidad de subir y bajar, para que la ajustes a tu estatura y a la de cada servicio. Un ejemplo que reúne las dos cosas es la ",
          { text: "camilla hidráulica de tres cuerpos", href: "/camilla/camilla-hidraulica-cav16" },
          ".",
        ],
      ],
    },
    {
      heading: "Medidas y altura",
      paragraphs: [
        [
          "Antes de comprar, mide el espacio de tu cabina y deja lugar para moverte alrededor de la camilla por los dos lados y por la cabecera. Una camilla muy grande en un cuarto pequeño te obliga a trabajar torcida, y una muy angosta hace que la clienta se sienta insegura.",
        ],
        [
          "La altura es igual de importante. Si trabajas de pie, la camilla debe quedar a una altura que te deje tener la espalda recta y los brazos relajados; si trabajas sentada, como en pestañas, debe quedar cómoda frente a tu silla. Si en tu cabina trabajan varias personas, o haces servicios distintos, una camilla hidráulica te deja ajustar la altura cada vez. Las medidas exactas de cada modelo están en su ficha.",
        ],
      ],
    },
    {
      heading: "Tapizado y acabados",
      paragraphs: [
        [
          "El tapizado debe ser fácil de limpiar y resistente a los aceites, cremas y productos de uso diario. Un cuerpo de madera bien terminado se ve elegante y aguanta el trabajo constante. Escoge colores que combinen con el resto de tu cabina: los tonos claros dan sensación de limpieza y amplitud, y los tonos oscuros disimulan mejor las manchas. En Magilus fabricamos cada camilla sobre pedido, y el color y el tapizado los eliges con la asesora al cotizar.",
        ],
      ],
    },
    {
      heading: "Cuándo conviene un combo de camillas",
      paragraphs: [
        [
          "Si estás montando tu cabina desde cero, un combo te ahorra buscar pieza por pieza. Un ",
          { text: "combo de camillas", href: "/combo-de-camillas" },
          " trae la camilla junto con la silla auxiliar, el carrito y, según el modelo, la escalera, todo del mismo color y acabado, así tu espacio se ve como un solo conjunto. Si ya tienes la silla y el carrito, o solo necesitas cambiar la camilla, es mejor elegirla suelta.",
        ],
        [
          "Mira todas nuestras ",
          { text: "camillas para spa", href: "/camilla" },
          ", compara los tipos con calma y, si tienes dudas, escríbenos por WhatsApp: te ayudamos a escoger la que mejor se adapta a tu trabajo.",
        ],
      ],
    },
  ] as GuiaSection[],
};
