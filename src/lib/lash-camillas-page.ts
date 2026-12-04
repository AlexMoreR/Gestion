// Página propia "Camilla para pestañas" (tarjeta 46f1g6n6, Search Console nov-2026): reúne la camilla
// curva lashista CAV14 y las demás camillas aptas para pestañas. Textos fijos en código; el precio
// "desde" sale del catálogo (marca {desde}), nunca escrito a mano (para editarlos hay que cambiar este archivo).

import type { CategorySeoContent } from "./category-seo-content";

export const LASH_CAMILLAS_PATH = "/camilla-para-pestanas";

export const LASH_CAMILLAS_LINK_TEXT = "camillas para pestañas";

/** Enlace de la ficha CAV14: va de primera en la página. */
const CAV14_SLUG = "camilla-curva-lashista-cav14";

// Camillas que su propia ficha dice que sirven para pestañas, aunque el nombre no lo diga.
const EXTRA_SLUGS = new Set([CAV14_SLUG, "camilla-hidraulica-cav16"]);

// Solo entran productos de estas categorías (así un "carrito lashista" no se cuela).
const LASH_CATEGORY_SLUGS = new Set(["camilla", "combo-de-camillas"]);

const LASH_NAME_PATTERN = /lashista|pesta[ñn]a|curva/i;

export const LASH_CAMILLAS_SEO: CategorySeoContent = {
  title: "Camilla para pestañas y lashista de fábrica | Magilus",
  titleWithPrice: "Camilla para pestañas de fábrica desde {desde} | Magilus",
  description:
    "Camilla para pestañas y camilla lashista curva de fábrica. Hecha en Cali y Bogotá, garantía de 1 año. Cotiza por WhatsApp.",
  descriptionWithPrice:
    "Camilla para pestañas y camilla lashista curva de fábrica desde {desde}. Hecha en Cali y Bogotá, garantía de 1 año. Cotiza por WhatsApp.",
  h1: "Camillas para pestañas (lashista)",
  paragraphs: [
    [
      "En Magilus somos fabricantes de camillas y aquí reunimos las camillas para pestañas: los modelos para tu cabina de extensiones de pestañas, lifting o diseño de cejas, en un solo lugar.",
    ],
    [
      "La ",
      { text: "camilla curva lashista", href: `/camilla/${CAV14_SLUG}` },
      " es nuestro modelo pensado para quienes se dedican a las pestañas: su forma curva deja a tu clienta recostada y relajada mientras trabajas desde la cabecera. También encuentras la camilla hidráulica, que sube y baja para que trabajes a tu altura, y combos que sirven para pestañas. Mira las fotos, las medidas y el precio en cada ficha.",
    ],
    [
      "Cada camilla se hace en nuestros talleres de Cali y Bogotá, con garantía de 1 año y envío gratis a ciudades principales. Compara con todas nuestras ",
      { text: "camillas", href: "/camilla" },
      " y con cada ",
      { text: "combo de camillas", href: "/combo-de-camillas" },
      ". Escríbenos por WhatsApp y una asesora te ayuda a elegir.",
    ],
  ],
  altSuffix: "camilla para pestañas lashista",
  faq: [
    {
      question: "¿Qué camilla sirve para pestañas?",
      answer:
        "La camilla curva lashista está hecha para eso. La camilla hidráulica también sirve si quieres subir y bajar la altura.",
    },
    {
      question: "¿Qué garantía tiene?",
      answer: "1 año de garantía. La camilla hidráulica tiene además 5 años en el sistema hidráulico.",
    },
    {
      question: "¿Qué medidas tiene y hacen envíos?",
      answer:
        "Las medidas están en cada ficha. Envío gratis a ciudades principales; para otras ciudades consulta la página de cobertura.",
    },
  ],
};

type LashCandidate = {
  slug?: string | null;
  name: string;
  category?: { slug: string } | null;
};

/** ¿El producto va en la página de camillas para pestañas? */
export function isLashCamilla(product: LashCandidate): boolean {
  const slug = product.slug?.trim() ?? "";
  if (EXTRA_SLUGS.has(slug)) {
    return true;
  }
  return LASH_CATEGORY_SLUGS.has(product.category?.slug ?? "") && LASH_NAME_PATTERN.test(product.name);
}

/** Filtra y ordena: la CAV14 primero y luego por nombre. */
export function pickLashCamillas<T extends LashCandidate>(products: T[]): T[] {
  return products
    .filter(isLashCamilla)
    .sort((left, right) => {
      const leftFirst = left.slug?.trim() === CAV14_SLUG ? 0 : 1;
      const rightFirst = right.slug?.trim() === CAV14_SLUG ? 0 : 1;
      return leftFirst - rightFirst || left.name.localeCompare(right.name, "es");
    });
}
