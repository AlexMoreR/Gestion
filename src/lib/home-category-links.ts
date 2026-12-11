import { BARBERIA_LINK_TEXT, BARBERIA_PATH } from "./barberia-page";
import { isCamillasCombo } from "./product-landing";
import { LASH_CAMILLAS_LINK_TEXT, LASH_CAMILLAS_PATH } from "./lash-camillas-page";
import { PELUQUERIA_LINK_TEXT, PELUQUERIA_PATH } from "./peluqueria-page";
import { SALON_BELLEZA_LINK_TEXT, SALON_BELLEZA_PATH } from "./salon-belleza-page";
import { SPA_MASAJES_LINK_TEXT, SPA_MASAJES_PATH } from "./spa-masajes-page";
import { SPA_UNAS_LINK_TEXT, SPA_UNAS_PATH } from "./spa-unas-page";

// Subtítulo visible del inicio (decisión 8-dic-2026: «fabricantes a nivel nacional»). La descripción
// de Google sigue saliendo de Configuración; esto es solo lo que se ve.
export const HOME_HERO_SUBTITLE =
  "Fabricantes a nivel nacional · Envío a toda Colombia · 1 año de garantía y 5 años en el sistema hidráulico";

/**
 * Foto de arriba del inicio (decisión del dueño, 11-dic-2026: solo fotos de marketing, sin clientas ni
 * nombres de negocios): la portada del Combo Camillas si tiene foto; si no, la del primer producto con foto.
 */
export function pickHomeHeroProduct<T extends { code?: string | null; thumbnailUrl?: string | null }>(
  products: readonly T[],
): T | null {
  const conFoto = products.filter((product) => Boolean(product.thumbnailUrl?.trim()));
  return conFoto.find((product) => isCamillasCombo(product)) ?? conFoto[0] ?? null;
}

/**
 * Tarjetas «¿Tienes…?» del inicio. `href` y `text` son los mismos enlaces internos que tenía el inicio
 * (SEO: no cambiar sin revisar con el Agente SEO). `coverSlug` = categoría cuya portada se muestra.
 */
export const HOME_CATEGORY_LINKS = [
  { question: "¿Haces pestañas?", href: LASH_CAMILLAS_PATH, text: LASH_CAMILLAS_LINK_TEXT, coverSlug: "camilla" },
  { question: "¿Tienes salón de uñas?", href: SPA_UNAS_PATH, text: SPA_UNAS_LINK_TEXT, coverSlug: "poltronas-tipo-spa" },
  { question: "¿Haces manicura?", href: "/mesa-manicura", text: "mesas de manicura", coverSlug: "mesa-manicura" },
  { question: "¿Tienes barbería?", href: BARBERIA_PATH, text: BARBERIA_LINK_TEXT, coverSlug: "sillas-de-barberia" },
  { question: "¿Tienes spa?", href: SPA_MASAJES_PATH, text: SPA_MASAJES_LINK_TEXT, coverSlug: "combo-de-camillas" },
  { question: "¿Tienes salón de belleza?", href: SALON_BELLEZA_PATH, text: SALON_BELLEZA_LINK_TEXT, coverSlug: "tocadores-camerino" },
  { question: "¿Tienes peluquería?", href: PELUQUERIA_PATH, text: PELUQUERIA_LINK_TEXT, coverSlug: "lavacabezas-fibra-de-vidrio" },
] as const;
