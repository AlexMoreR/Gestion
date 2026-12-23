// Guía SEO "Cómo elegir un esmaltero" (issue #40). Texto fijo, pedido tal cual en la tarjeta; sin precios ni plazos.
import type { CategorySeoSegment } from "./category-seo-content";
import type { GuiaSection } from "./guia-camilla-spa";
import type { ProductFaqItem } from "./product-landing";

export const GUIA_ESMALTERO_PATH = "/guias/como-elegir-un-esmaltero";

export const GUIA_ESMALTERO = {
  path: GUIA_ESMALTERO_PATH,
  title: "Cómo elegir un esmaltero para tu salón de uñas | Magilus",
  h1: "Cómo elegir un esmaltero para tu salón de uñas",
  description:
    "Esmaltero de pared o con ruedas, cuántos esmaltes te caben y qué mirar antes de comprar. Guía de Magilus, fabricantes a nivel nacional, con envío gratis.",
  datePublished: "2026-12-23",
  intro: [
    [
      "Un esmaltero bien escogido te ahorra tiempo en cada servicio: tienes los colores a la vista y a la mano, y la mesa queda libre. En Magilus somos fabricantes a nivel nacional y fabricamos esmalteros para salones de uñas. Esta guía te ayuda a decidir cuál te conviene.",
    ],
  ] as CategorySeoSegment[][],
  sections: [
    {
      heading: "Esmaltero de pared o esmaltero con cajones y ruedas",
      paragraphs: [
        [
          "De pared: se fija a la pared, no ocupa piso ni mesa y deja los esmaltes a la vista de la clienta. Sirve si tu salón tiene una pared libre cerca del puesto de trabajo. Mira el ",
          { text: "Esmaltero ESV010", href: "/esmalteros/emaltero-esv10" },
          ".",
        ],
        [
          "Con cajones y ruedas: se mueve junto a la manicurista y guarda esmaltes y herramientas dentro. Mira el ",
          { text: "Esmaltero 3 cajones ESV002", href: "/esmalteros/3-cajones-esv02" },
          " (rieles de expansión y ruedas; estructura en triplex y MDF con acabado en Fórmica F8, en blanco o negro; medidas aprox. 31 × 31 × 65 cm, según la ficha).",
        ],
        [
          "Esmaltero integrado a la mesa: si estás armando el puesto desde cero, mira la ",
          { text: "Mesa H pata esmaltero MMV05", href: "/mesa-manicura/mesa-h-pata-esmaltero-mmv05" },
          ".",
        ],
      ],
    },
    {
      heading: "Qué tamaño necesitas según cuántos esmaltes tengas",
      paragraphs: [
        [
          "Cuenta primero cuántos frascos tienes hoy y deja espacio para los que vas a sumar. Si tu colección es grande, escoge un esmaltero de pared con más espacio; si manejas pocos colores y quieres guardar herramientas, un esmaltero con cajones rinde más. Las medidas de cada modelo están en su ficha; si una ficha dice \"Pregúntale a la asesora\", escríbenos por WhatsApp y te las confirma.",
        ],
      ],
    },
    {
      heading: "Madera y acabado",
      paragraphs: [
        [
          "Los esmalteros de madera se ven cálidos y combinan con salones de estilo natural o minimalista. Mira el material y el acabado en la ficha de cada modelo y pregunta por los colores disponibles: en Magilus te enviamos por WhatsApp los colores de cada modelo.",
        ],
      ],
    },
    {
      heading: "Qué mirar antes de comprar",
      paragraphs: [
        ["1. Dónde lo vas a poner (pared libre o junto a la mesa)."],
        ["2. Cuántos esmaltes tienes y cuántos vas a sumar."],
        ["3. Si necesitas guardar herramientas (cajones) o solo exhibir colores."],
        ["4. Medidas, material y color en la ficha del producto."],
        ["5. Garantía: 1 año de garantía (según la ficha)."],
      ],
    },
    {
      heading: "Arma tu salón completo",
      paragraphs: [
        [
          "Si estás montando tu salón, mira también nuestra guía ",
          { text: "cómo montar un salón de uñas", href: "/guias/como-montar-un-salon-de-unas" },
          ", la categoría de ",
          { text: "esmalteros", href: "/esmalteros" },
          " y las ",
          { text: "mesas de manicura", href: "/mesa-manicura" },
          ".",
        ],
      ],
    },
  ] as GuiaSection[],
  faq: [
    {
      question: "¿Cuál es mejor, esmaltero de pared o con cajones?",
      answer:
        "Depende de tu espacio: el de pared libera piso y mesa; el de cajones y ruedas se mueve contigo y guarda herramientas.",
    },
    {
      question: "¿Hay esmalteros de madera?",
      answer:
        "Mira las fichas de la categoría de esmalteros; el material de cada modelo está en su ficha o te lo confirma la asesora por WhatsApp.",
    },
    {
      question: "¿Tienen envío?",
      answer: "Envío gratis. La asesora te confirma el envío a tu ciudad.",
    },
    {
      question: "¿Qué garantía tienen?",
      answer: "1 año de garantía (según la ficha de cada esmaltero).",
    },
    {
      question: "¿Puedo pedirlo en otro color?",
      answer: "Sí. Pídele a la asesora los colores disponibles para cada modelo.",
    },
    {
      question: "¿Cuánto tarda la fabricación?",
      answer: "La asesora te confirma la fecha según tu pedido y tu ciudad.",
    },
  ] as ProductFaqItem[],
  closing: [
    "Escríbenos por WhatsApp y una asesora te ayuda a escoger tu esmaltero.",
  ] as CategorySeoSegment[],
};
