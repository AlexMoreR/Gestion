// Guía SEO "Cómo elegir una camilla para pestañas" (issue #36). Texto exacto pedido por la tarjeta.
// Sin precios, medidas, materiales ni plazos numéricos (lo revisa la prueba).

import type { CategorySeoSegment } from "./category-seo-content";
import type { GuiaSection } from "./guia-camilla-spa";
import type { ProductFaqItem } from "./product-landing";

export const GUIA_CAMILLA_PESTANAS_PATH = "/guias/como-elegir-camilla-para-pestanas";

export const GUIA_CAMILLA_PESTANAS = {
  path: GUIA_CAMILLA_PESTANAS_PATH,
  title: "Cómo elegir una camilla para pestañas (lashista): guía práctica | Magilus",
  description:
    "Camilla curva o recta, ergonomía para ti y comodidad para tu clienta. Qué mirar antes de comprar tu camilla para pestañas. Fabricantes a nivel nacional, envío gratis.",
  h1: "Cómo elegir una camilla para pestañas",
  datePublished: "2026-12-16",
  intro: [
    [
      "Las extensiones y el lifting de pestañas son sesiones largas. Tu clienta pasa horas quieta y tú trabajas inclinada sobre su rostro. Por eso la camilla para pestañas es la herramienta más importante de tu cabina: define qué tan cómoda se siente ella y cuánto se cansa tu espalda. Esta guía te ayuda a escoger la camilla lashista que mejor se ajusta a tu estudio. En Magilus somos fabricantes a nivel nacional y enviamos a toda Colombia con envío gratis.",
    ],
  ] as CategorySeoSegment[][],
  sections: [
    {
      heading: "Camilla curva o camilla recta",
      paragraphs: [
        [
          "La camilla curva acompaña la espalda, el cuello y las piernas de tu clienta, así se relaja y se queda quieta durante toda la sesión. Es la forma que más buscan las lashistas.",
        ],
        ["La camilla recta es más sencilla y sirve si en tu cabina haces también otros servicios de spa o masaje."],
        [
          "Si tu servicio principal son pestañas, piensa primero en la curva; si mezclas servicios, compara las dos en la categoría de camillas.",
        ],
      ],
    },
    {
      heading: "Qué mirar antes de comprar",
      paragraphs: [
        ["1. Comodidad de la clienta: que la forma sostenga cuello, espalda y piernas sin que se mueva."],
        ["2. Tu postura: poder trabajar desde la cabecera, cerca de sus ojos, sin forzar la espalda."],
        [
          "3. Tapizado y color: que combine con tu estudio y sea fácil de limpiar. La asesora te muestra los colores disponibles por WhatsApp.",
        ],
        ["4. Espacio de tu cabina: define dónde va la camilla antes de pedirla y pídele las medidas a la asesora."],
        [
          "5. Garantía y forma de pago: 1 año de garantía (ficha CAV014); se paga 50 % para fabricar y 50 % antes de despachar.",
        ],
      ],
    },
    {
      heading: "Una cabina completa",
      paragraphs: [
        [
          "Si estás montando tu primer puesto, mira el ",
          { text: "combo de camilla curva y silla neumática", href: "/combo-de-camillas/camilla-curva-silla-neumatica-cmb02" },
          ", pensado para lashistas. Para comparar más opciones, revisa todas las ",
          { text: "camillas para pestañas", href: "/camilla-para-pestanas" },
          " y las ",
          { text: "camillas para spa y masaje", href: "/camilla" },
          ".",
        ],
      ],
    },
    {
      heading: "Nuestra camilla curva para lashista",
      paragraphs: [
        [
          "La ",
          { text: "camilla curva lashista de Magilus", href: "/camilla/camilla-curva-lashista-cav14" },
          " (código CAV014) está pensada para quien hace extensiones y lifting de pestañas muchas horas al día. Medidas y material: pregúntale a la asesora por WhatsApp.",
        ],
      ],
    },
  ] as GuiaSection[],
  faq: [
    {
      question: "¿Cuál es mejor para pestañas, curva o recta?",
      answer:
        "Para extensiones y lifting suele preferirse la curva por la comodidad de la clienta; si haces otros servicios, compara las dos.",
    },
    { question: "¿Cuánto cuesta el envío?", answer: "Envío gratis. Consulta la página de cobertura o pregúntale a la asesora." },
    { question: "¿Qué garantía tiene?", answer: "La camilla curva lashista tiene 1 año de garantía." },
    { question: "¿La puedo pedir en otro color?", answer: "Sí, pídele a la asesora los colores disponibles." },
    { question: "¿Cómo se paga?", answer: "50 % para fabricar y 50 % antes de despachar." },
    { question: "¿Cuánto tarda la fabricación?", answer: "La asesora te confirma la fecha según tu pedido y tu ciudad." },
  ] as ProductFaqItem[],
  closing: [
    "¿Te ayudamos a escoger? Escríbenos por WhatsApp y una asesora te recomienda la camilla para tu estudio. Mira también la ",
    { text: "cobertura de envío", href: "/cobertura" },
    ".",
  ] as CategorySeoSegment[],
};
