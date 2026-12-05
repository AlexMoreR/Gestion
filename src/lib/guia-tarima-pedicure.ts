// Guía SEO "Medidas de tarima para pedicure" (tarjeta k5ubhlsg, mapa SEO v2), con el formato de la guía de
// camillas (guia-camilla-spa.ts). Sin cifras: las medidas de cada tarima están en la imagen de su ficha técnica,
// no en un campo de texto, así que la guía remite a cada ficha (lo revisa la prueba). Tampoco lleva precios,
// garantía ni envío.

import type { CategorySeoSegment } from "./category-seo-content";
import type { GuiaSection } from "./guia-camilla-spa";
import type { ProductFaqItem } from "./product-landing";
import { buildProductPath } from "./product-slugs";

export const GUIA_TARIMA_PEDICURE_PATH = "/guias/medidas-de-tarima-para-pedicure";

/** Texto del enlace de vuelta desde /tarimas-pedicure. */
export const GUIA_TARIMA_PEDICURE_LINK_TEXT = "medidas de tarima para pedicure";

/** Categoría de las tarimas: la guía lista sus fichas visibles con el slug real de la base. */
export const TARIMAS_CATEGORY_SLUG = "tarimas-pedicure";

export const GUIA_TARIMA_PEDICURE = {
  path: GUIA_TARIMA_PEDICURE_PATH,
  // Título pedido en el plan; H1 igual, como en la guía de camillas. Va como `absolute`.
  title: "Medidas de tarima para pedicure: alto, ancho y fondo | Magilus",
  h1: "Medidas de tarima para pedicure: alto, ancho y fondo | Magilus",
  description:
    "Qué medir en una tarima para pedicure: alto, ancho y fondo, altura según la clienta y el sillón, madera y cuándo sumar un butaco.",
  datePublished: "2026-12-05",
  intro: [
    [
      "Antes de comprar una tarima para pedicure conviene mirar tres medidas: el alto, el ancho y el fondo. De ellas depende que tu clienta quede cómoda, que tú trabajes sin forzar la espalda y que la tarima quepa bien en tu salón. En esta guía te contamos qué significa cada medida, cómo elegir la altura según la clienta y el sillón, qué revisar en la madera y cuándo conviene sumar un butaco.",
    ],
  ] as CategorySeoSegment[][],
  sections: [
    {
      heading: "Medidas de una tarima para pedicure",
      paragraphs: [
        [
          "El alto es la distancia del piso al asiento de la clienta. Una tarima sube a la persona para que sus pies queden frente a tus manos y no tengas que agacharte en cada servicio.",
        ],
        [
          "El ancho es el espacio de lado a lado. Una tarima de un puesto ocupa menos que una de dos, y si el puesto trae brazos la clienta queda mejor apoyada. El fondo es lo que mide de adelante hacia atrás: tiene que dar lugar al asiento, al espacio para los pies y a la ponchera o el apoyapiés.",
        ],
        [
          "Las medidas exactas de cada modelo están en su ficha técnica, que ves en la página de cada tarima. Mide el espacio de tu salón, deja lugar para pasar alrededor y compara. Si una medida no aparece, pídesela a la asesora antes de comprar.",
        ],
      ],
    },
    {
      heading: "Altura según la clienta y el sillón",
      paragraphs: [
        [
          "La altura buena es la que deja los pies de la clienta a la altura de tus manos mientras tú estás sentada. Si la tarima queda baja, te toca encorvarte; si queda alta, trabajas con los brazos levantados y te cansas antes.",
        ],
        [
          "Piensa también en tus clientas. A una persona bajita le cuesta subir a un asiento muy alto, y a una persona mayor le ayudan los brazos del puesto para sentarse y levantarse. Si la tarima trae sillón, mira que el espaldar sostenga la espalda y que la clienta pueda recostarse sin quedar con las piernas colgando.",
        ],
      ],
    },
    {
      heading: "Madera y acabados",
      paragraphs: [
        [
          "Una tarima de madera bien armada se siente firme: no se mueve cuando la clienta sube o baja, y aguanta el trabajo de todos los días. En pedicure hay agua, cremas y productos, así que el acabado tiene que estar bien sellado y el tapizado del asiento debe limpiarse fácil.",
        ],
        [
          "Escoge un color que combine con tu salón. Los tonos claros se ven limpios y amplios; los oscuros disimulan mejor las manchas. En Magilus fabricamos cada tarima en nuestros talleres de Cali y Bogotá, y el color lo eliges con la asesora al cotizar.",
        ],
      ],
    },
    {
      heading: "Cuándo conviene tarima más butaco",
      paragraphs: [
        [
          "La tarima sube a la clienta, y el butaco pone a la pedicurista a la altura justa de sus pies. Si trabajas varias horas al día, la pareja tarima más butaco es la que más cuida tu espalda. Algunas tarimas ya traen su puf; si la tuya no lo trae, o si en tu salón trabajan varias personas, mira nuestros ",
          { text: "butacos para mani y pedi", href: "/butacos-mani-y-pedy" },
          ".",
        ],
        [
          "Si ya tienes una silla baja cómoda y atiendes pocas clientas, puedes empezar solo con la tarima y sumar el butaco después.",
        ],
      ],
    },
  ] as GuiaSection[],
  faq: [
    {
      question: "¿Cuánto mide una tarima para pedicure?",
      answer:
        "Depende del modelo: una tarima de un puesto mide menos de ancho que una de dos. Las medidas de cada una están en su ficha técnica.",
    },
    {
      question: "¿Qué altura debe tener la tarima?",
      answer:
        "La que deja los pies de la clienta frente a tus manos mientras estás sentada. Compara el alto de la tarima con el de tu butaco o silla.",
    },
    {
      question: "¿Necesito butaco si compro la tarima?",
      answer:
        "Si la tarima no trae puf, sí conviene: el butaco te deja trabajar a la altura de los pies sin encorvarte.",
    },
    {
      question: "¿Puedo elegir el color?",
      answer: "Sí. El color se elige con la asesora al cotizar.",
    },
  ] as ProductFaqItem[],
  closing: [
    "Mira todas nuestras ",
    { text: "tarimas para pedicure", href: `/${TARIMAS_CATEGORY_SLUG}` },
    ", compara sus medidas con calma y, si tienes dudas, escríbenos por WhatsApp: te ayudamos a escoger la que mejor se adapta a tu salón.",
  ] as CategorySeoSegment[],
};

type TarimaProduct = {
  id: string;
  slug: string | null;
  name: string;
  code: string | null;
  category: { slug: string } | null;
};

/** Enlaces a las fichas TPV visibles, con su ruta real (la misma que usa la tienda), ordenados por código. */
export function tarimaFichaLinks(products: TarimaProduct[]): { text: string; href: string }[] {
  return products
    .filter((p) => p.code?.trim().toUpperCase().startsWith("TPV"))
    .sort((a, b) => (a.code ?? "").localeCompare(b.code ?? ""))
    .map((p) => ({ text: p.name, href: buildProductPath(p) }));
}
