// Guía SEO "Cómo montar un salón de uñas" (tarjeta so7afevj), con el formato de guia-tarima-pedicure.ts.
// Sin cifras, precios, garantía, envío ni descuentos (lo revisa la prueba). Las medidas se remiten a la ficha
// técnica de cada producto. Las fichas MMV10 y MMV004 van con su slug fijo de product-seo-content.ts.

import type { CategorySeoSegment } from "./category-seo-content";
import type { GuiaSection } from "./guia-camilla-spa";
import { GUIA_ESMALTERO_PATH } from "./guia-esmaltero";
import type { ProductFaqItem } from "./product-landing";

export const GUIA_SALON_UNAS_PATH = "/guias/como-montar-un-salon-de-unas";

export const GUIA_SALON_UNAS = {
  path: GUIA_SALON_UNAS_PATH,
  // Título pedido en la tarjeta; H1 igual, como en las otras guías. Va como `absolute`.
  title: "Cómo montar un salón de uñas: muebles que necesitas | Magilus",
  h1: "Cómo montar un salón de uñas: muebles que necesitas | Magilus",
  description:
    "Qué muebles necesita un salón de uñas, cómo repartirlos en un espacio pequeño o mediano, qué medidas revisar y por dónde empezar con poco.",
  datePublished: "2026-12-07",
  intro: [
    [
      "Montar un salón de uñas empieza por saber qué muebles necesitas y dónde va cada uno. Con pocos muebles bien escogidos atiendes cómoda, tus clientas se sienten bien y el espacio se ve ordenado. En esta guía te contamos cuáles son los muebles básicos, cómo repartirlos en un local pequeño o mediano, qué medidas revisar antes de comprar y por dónde empezar si vas con poco.",
    ],
  ] as CategorySeoSegment[][],
  sections: [
    {
      heading: "Qué muebles necesita un salón de uñas",
      paragraphs: [
        [
          "El centro del salón es la ",
          { text: "mesa de manicura", href: "/mesa-manicura" },
          ". Ahí trabajas cada servicio de manos, con tus herramientas a la mano y la lámpara bien puesta. Hay modelos que ya traen dónde poner los esmaltes, como la ",
          { text: "mesa de manicura con doble esmaltero", href: "/mesa-manicura/mesa-manicura-mmv10" },
          " o la ",
          { text: "mesa de manicura con tres cajones y esmaltera", href: "/mesa-manicura/mesa-manicura-mmv004" },
          ", que además guarda limas, alicates y productos.",
        ],
        [
          "Junto a la mesa va el ",
          { text: "esmaltero", href: "/esmalteros" },
          ": mantiene los esmaltes ordenados por color, a la vista de la clienta, y le da al salón una imagen limpia. Lee cómo ",
          { text: "elegir un esmaltero", href: GUIA_ESMALTERO_PATH },
          ". Si vas a hacer pedicure, necesitas una ",
          { text: "tarima para pedicure", href: "/tarimas-pedicure" },
          ", que sube a la clienta para que sus pies queden frente a tus manos, y un ",
          { text: "butaco para mani y pedi", href: "/butacos-mani-y-pedy" },
          ", que te deja trabajar a la altura justa sin encorvarte.",
        ],
        [
          "Completa el puesto con un auxiliar o carrito para tener a mano lo que usas en cada servicio, y con una pequeña sala de espera para que las clientas que llegan antes se sienten cómodas mientras terminas.",
        ],
      ],
    },
    {
      heading: "Cómo repartir los muebles en un espacio pequeño",
      paragraphs: [
        [
          "En un local pequeño lo importante es que todo quede a un paso. Pon la mesa de manicura contra una pared bien iluminada y el esmaltero de pared encima o a un lado, así no ocupa piso. La tarima va en una esquina, con espacio libre al frente para que la clienta suba y baje sin tropezar.",
        ],
        [
          "El auxiliar debe poder moverse entre la mesa y la tarima, y el butaco se guarda debajo o junto a la tarima cuando no lo usas. Deja la entrada despejada y, si no cabe una sala de espera, basta con un par de sillas cerca de la puerta.",
        ],
      ],
    },
    {
      heading: "Cómo repartir los muebles en un espacio mediano",
      paragraphs: [
        [
          "Con más espacio puedes separar las zonas. Deja la sala de espera junto a la entrada, la zona de manicura con una o varias mesas en el centro o contra la pared, y la zona de pedicure al fondo, donde hay más calma para un servicio largo.",
        ],
        [
          "Si trabajan varias personas, cada una necesita su mesa, su butaco y su auxiliar. Un esmaltero de pie puede quedar entre dos puestos para que lo compartan. Deja pasillos libres entre los muebles para moverte con las manos ocupadas.",
        ],
      ],
    },
    {
      heading: "Qué medidas revisar antes de comprar",
      paragraphs: [
        [
          "Mide primero tu local: el largo y el ancho de cada pared, dónde quedan las puertas, las ventanas y los tomacorrientes. Luego compara con el ancho y el fondo de cada mueble y deja espacio para pasar alrededor.",
        ],
        [
          "Revisa también la altura: la mesa de manicura debe quedar cómoda para tus brazos y para los de la clienta, y la tarima junto con el butaco deben dejar los pies de la clienta frente a tus manos. Las medidas exactas de cada mueble están en su ficha técnica, en la página de cada producto. Si una medida no aparece, pídesela a la asesora antes de comprar.",
        ],
      ],
    },
    {
      heading: "Por dónde empezar si vas con poco",
      paragraphs: [
        [
          "Si estás arrancando, empieza por lo que usas en cada servicio: la mesa de manicura, una buena silla o butaco y un esmaltero. Con eso ya atiendes manos con orden y buena imagen.",
        ],
        [
          "Cuando empieces a ofrecer pedicure, suma la tarima y el butaco. Después agrega el auxiliar y, al final, arma la sala de espera. Así inviertes por partes y cada mueble nuevo llega cuando de verdad lo necesitas. Si quieres ver todo junto, mira nuestros ",
          { text: "muebles para spa de uñas", href: "/muebles-para-spa-de-unas" },
          ".",
        ],
      ],
    },
  ] as GuiaSection[],
  faq: [
    {
      question: "¿Qué muebles necesito para empezar un salón de uñas?",
      answer:
        "Una mesa de manicura, un butaco o silla cómoda y un esmaltero. Si haces pedicure, suma una tarima con su butaco.",
    },
    {
      question: "¿Cómo acomodo los muebles en un local pequeño?",
      answer:
        "La mesa contra una pared bien iluminada, el esmaltero en la pared y la tarima en una esquina con espacio libre al frente.",
    },
    {
      question: "¿Dónde veo las medidas de cada mueble?",
      answer: "En la ficha técnica de cada producto, en su página. Si falta una medida, pídesela a la asesora.",
    },
    {
      question: "¿Puedo elegir el color de los muebles?",
      answer: "Sí. El color se elige con la asesora al cotizar.",
    },
  ] as ProductFaqItem[],
  closing: [
    "Mira nuestros ",
    { text: "muebles para spa de uñas", href: "/muebles-para-spa-de-unas" },
    " y, si tienes dudas sobre cómo armar tu salón, escríbenos por WhatsApp: te ayudamos a escoger los muebles que mejor se adaptan a tu espacio.",
  ] as CategorySeoSegment[],
};
