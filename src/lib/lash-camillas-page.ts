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
  // Tarjeta erq0salw (mapa SEO v2): camilla pestañas curva, camilla curva lashista, silla camilla, cama lashista curva.
  title: "Camilla para pestañas curva | lashista | Magilus",
  // Con precio no cabe "curva |" entera: peor caso $1.234.000 sigue en 60 caracteres.
  titleWithPrice: "Camilla pestañas curva lashista desde {desde} | Magilus",
  description:
    "Camilla pestañas curva de fábrica: camilla curva lashista, silla camilla para pestañas y cama lashista curva. Cali y Bogotá, garantía de 1 año.",
  descriptionWithPrice:
    "Camilla pestañas curva desde {desde}: camilla curva lashista y silla camilla para pestañas. Cali y Bogotá, garantía de 1 año. Cotiza por WhatsApp.",
  h1: "Camilla curva para pestañas (lashista)",
  paragraphs: [
    [
      "En Magilus fabricamos la camilla curva para pestañas: una camilla lashista con forma curva que deja a tu clienta recostada y relajada mientras haces extensiones, lifting o diseño de cejas desde la cabecera. Muchas la llaman silla camilla o cama lashista curva, porque sostiene la espalda como una silla y se recuesta como una camilla.",
    ],
    [
      "La ",
      { text: "camilla curva lashista", href: `/camilla/${CAV14_SLUG}` },
      " es nuestro modelo pensado para quienes se dedican a las pestañas. Entre nuestras camillas para pestañas también está la camilla hidráulica, que sube y baja para que trabajes a tu altura, y combos que traen camilla, silla auxiliar y carrito. Entre una y otra cambian la forma, la altura y las piezas. Mira las fotos, las medidas y el precio en cada ficha; el color y el tapizado los eliges con la asesora al cotizar.",
    ],
    [
      "Cada camilla se hace en nuestros talleres de Cali y Bogotá, con garantía de 1 año y envío gratis a ciudades principales. Compara con todas nuestras ",
      { text: "camillas", href: "/camilla" },
      " y con cada ",
      { text: "combo de camillas", href: "/combo-de-camillas" },
      ". Escríbenos por WhatsApp y una asesora te ayuda a elegir.",
    ],
  ],
  altSuffix: "camilla para pestañas curva lashista",
  faq: [
    {
      question: "¿Qué medidas tiene la camilla curva para pestañas?",
      answer: "Las medidas de cada camilla están en su ficha. Si te falta un dato, pregúntale a la asesora por WhatsApp.",
    },
    {
      question: "¿Qué acabados y colores tiene?",
      answer: "El color y el tapizado se eligen al cotizar con la asesora. En cada ficha ves las fotos del modelo.",
    },
    {
      question: "¿Qué garantía tiene y hacen envíos?",
      answer:
        "1 año de garantía; la camilla hidráulica tiene además 5 años en el sistema hidráulico. Envío gratis a ciudades principales; para otras ciudades consulta la página de cobertura.",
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
