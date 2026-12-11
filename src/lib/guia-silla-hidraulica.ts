// Guía SEO "Cómo elegir una silla hidráulica para peluquería" (tarjeta 095qr3lr, búsqueda "silla hidraulica"), con
// el formato de la guía de tarimas (guia-tarima-pedicure.ts). Enfoque de guía para elegir, no de compra, para no
// competir con /sillas-hidraulicas. Sin cifras, precios, garantía ni envío (lo revisa la prueba).

import type { CategorySeoSegment } from "./category-seo-content";
import type { GuiaSection } from "./guia-camilla-spa";
import type { ProductFaqItem } from "./product-landing";
import { buildProductPath } from "./product-slugs";

export const GUIA_SILLA_HIDRAULICA_PATH = "/guias/como-elegir-una-silla-hidraulica-para-peluqueria";

/** Texto del enlace de vuelta desde /sillas-hidraulicas. */
export const GUIA_SILLA_HIDRAULICA_LINK_TEXT = "cómo elegir una silla hidráulica para peluquería";

/** Categoría de las sillas hidráulicas: la guía lista sus fichas visibles con el slug real de la base. */
export const SILLAS_HIDRAULICAS_CATEGORY_SLUG = "sillas-hidraulicas";

/** Máximo de fichas en la lista (no hay datos de visitas: se toman las primeras por código). */
const MAX_FICHAS = 6;

export const GUIA_SILLA_HIDRAULICA = {
  path: GUIA_SILLA_HIDRAULICA_PATH,
  // Va como `absolute`.
  title: "Cómo elegir una silla hidráulica para peluquería | Magilus",
  h1: "Cómo elegir una silla hidráulica para peluquería",
  description:
    "Qué mirar en una silla hidráulica para peluquería: asiento, base, altura y giro, usos en barbería y estética, y los errores más comunes al comprar.",
  datePublished: "2026-12-11",
  intro: [
    [
      "Una silla hidráulica es la pieza que más usas en tu salón: ahí se sienta cada clienta mientras cortas, peinas o pintas. Escoger bien te ahorra dolores de espalda y le da a tu puesto una imagen seria. En esta guía te contamos qué es una silla hidráulica, cómo elegir el asiento y la base, por qué importan la altura y el giro, para qué sirve en peluquería, barbería y estética, y qué errores conviene evitar.",
    ],
  ] as CategorySeoSegment[][],
  sections: [
    {
      heading: "Qué es una silla hidráulica",
      paragraphs: [
        [
          "Es una silla de trabajo con un pistón hidráulico en la base. Con un pedal subes a la clienta hasta la altura que necesitas, y con una palanca o el mismo pedal la bajas despacio. A diferencia de una silla común, también gira sobre su eje, así que tú te mueves alrededor de la cabeza y la clienta no tiene que levantarse.",
        ],
        [
          "Por eso es distinta de una silla neumática, que sube con aire y suele ser más sencilla y liviana. La hidráulica aguanta mejor el uso de todo el día y se siente más firme cuando la clienta se acomoda.",
        ],
      ],
    },
    {
      heading: "Cómo elegir el asiento y la base",
      paragraphs: [
        [
          "Empieza por el asiento. Mira que el espaldar sostenga bien la espalda y que los brazos dejen apoyar los codos sin estorbarte cuando trabajas a los lados. El tapizado debe ser fácil de limpiar, porque en peluquería caen tintes, agua y pelo todo el tiempo. Escoge un color que combine con tu salón y que no muestre cada mancha.",
        ],
        [
          "Después mira la base. Una base redonda y pesada se ve elegante y no se voltea; una base de estrella se mueve con más facilidad si cambias la silla de lugar. Lo importante es que quede firme cuando la clienta sube o baja y que el pedal responda sin golpes.",
        ],
      ],
    },
    {
      heading: "Altura y giro",
      paragraphs: [
        [
          "La altura buena es la que deja la cabeza de la clienta frente a tus manos sin que levantes los hombros ni te encorves. Si trabajas de pie muchas horas, ese detalle cuida tu espalda más que cualquier otra cosa. Antes de comprar, revisa en la ficha de cada modelo hasta dónde sube y baja, y pruébalo con tu estatura en mente.",
        ],
        [
          "El giro te deja trabajar por todos los lados sin moverte de tu sitio. Mira que gire suave y que tenga freno o traba para que la silla no se mueva mientras haces un corte de precisión.",
        ],
      ],
    },
    {
      heading: "Para qué sirve en peluquería, barbería y estética",
      paragraphs: [
        [
          "En peluquería es la silla de cada puesto: para cortar, secar, peinar y aplicar color frente al tocador. En barbería se busca una silla más robusta, a veces reclinable para el afeitado y el arreglo de barba; si ese es tu negocio, mira nuestras ",
          { text: "sillas de barbería", href: "/sillas-de-barberia" },
          ".",
        ],
        [
          "En estética la silla hidráulica sirve para maquillaje, cejas y pestañas, porque subes a la clienta hasta que su cara quede a la altura de tus ojos y trabajas con más detalle.",
        ],
      ],
    },
    {
      heading: "Errores comunes al comprar una silla hidráulica",
      paragraphs: [
        [
          "El primero es fijarse solo en la foto. Una silla puede verse bonita y quedar baja para tu estatura, o tener brazos que no te dejan acercarte. El segundo es no medir el espacio: entre el tocador y la silla tiene que quedar lugar para girarla y para pasar por detrás.",
        ],
        [
          "Otro error es escoger un tapizado claro en un salón donde se pinta mucho, o uno que no se limpia fácil. Y el último es comprar sillas distintas para cada puesto: el salón se ve desordenado. Si tienes dudas, pídele a la asesora las medidas del modelo antes de decidir.",
        ],
      ],
    },
  ] as GuiaSection[],
  faq: [
    {
      question: "¿Cuál es la diferencia entre una silla hidráulica y una neumática?",
      answer:
        "La hidráulica sube con un pistón de aceite y aguanta mejor el uso diario; la neumática sube con aire y es más sencilla.",
    },
    {
      question: "¿Sirve la misma silla para peluquería y barbería?",
      answer:
        "Sí, para cortar y peinar. Si haces afeitado y barba, conviene una silla de barbería reclinable.",
    },
    {
      question: "¿Puedo elegir el color del tapizado?",
      answer: "Sí. El color se elige con la asesora al cotizar.",
    },
  ] as ProductFaqItem[],
  closing: [
    "Mira todas nuestras ",
    { text: "sillas hidráulicas", href: `/${SILLAS_HIDRAULICAS_CATEGORY_SLUG}` },
    ", fabricadas en nuestros talleres de Cali y Bogotá, y si tienes dudas escríbenos por WhatsApp: te ayudamos a escoger la que mejor se adapta a tu salón.",
  ] as CategorySeoSegment[],
};

type SillaProduct = {
  id: string;
  slug: string | null;
  name: string;
  code: string | null;
  category: { slug: string } | null;
};

/** Enlaces a las fichas visibles de la categoría, con su ruta real (la misma de la tienda), por código y con tope. */
export function sillaFichaLinks(products: SillaProduct[]): { text: string; href: string }[] {
  return [...products]
    .sort((a, b) => (a.code ?? "").localeCompare(b.code ?? ""))
    .slice(0, MAX_FICHAS)
    .map((p) => ({ text: p.name, href: buildProductPath(p) }));
}
