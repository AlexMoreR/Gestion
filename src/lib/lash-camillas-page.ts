// Página propia "Camilla para pestañas" (tarjeta 46f1g6n6, Search Console nov-2026): reúne la camilla
// curva lashista CAV14 y las demás camillas aptas para pestañas. Textos fijos en código, sin precios
// fijos, sin envío gratis y sin promesas (para editarlos hay que cambiar este archivo).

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
  title: "Camilla para pestañas: camilla curva lashista | Magilus",
  description:
    "Camillas para pestañas y extensiones: camilla curva lashista y modelos para tu cabina. Fabricantes en Cali y Bogotá. Cotiza por WhatsApp.",
  h1: "Camillas para pestañas (lashista)",
  paragraphs: [
    [
      "En Magilus somos fabricantes de camillas y aquí reunimos las camillas para pestañas que tenemos: los modelos para tu cabina de extensiones de pestañas, lifting o diseño de cejas, en un solo lugar.",
    ],
    [
      "La ",
      { text: "camilla curva lashista", href: `/camilla/${CAV14_SLUG}` },
      " es nuestro modelo pensado para quienes se dedican a las pestañas. Abajo también encuentras otras camillas y combos que sirven para pestañas. Mira las fotos y las medidas en cada ficha.",
    ],
    [
      "Cada camilla se fabrica en nuestros talleres de Cali y Bogotá. Si quieres comparar con más modelos, mira todas nuestras ",
      { text: "camillas", href: "/camilla" },
      " y los ",
      { text: "combos de camillas", href: "/combo-de-camillas" },
      ". Escríbenos por WhatsApp y una asesora te ayuda a elegir.",
    ],
  ],
  altSuffix: "camilla para pestañas lashista",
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
