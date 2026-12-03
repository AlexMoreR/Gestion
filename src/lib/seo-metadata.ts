// Reglas puras de SEO (titles, descriptions y sitemap). Sin Prisma ni Next.

import { isCamillasCombo, WARRANTY_BASE_TEXT } from "./product-landing";

export const PRODUCT_TITLE_MAX_LENGTH = 60;
export const META_DESCRIPTION_MAX_LENGTH = 155;

/** Title del inicio (y por defecto del sitio): ~60 car. para que Google no lo corte. */
export function buildHomeSeoTitle(brandName: string): string {
  return `${brandName.trim()} | Fábrica de muebles para peluquería, barbería y spa`;
}

/** H1 de /catalogo (todo el catálogo). Sin precios ni promesas. */
export const CATALOG_H1 = "Catálogo de muebles para peluquería, barbería y spa";

export const CATALOG_SEO_DESCRIPTION =
  "Todos los muebles de fábrica Magilus: sillas, camillas, lavacabezas, tocadores, mesas de manicura y más. Cotiza por WhatsApp.";

/** Title de /catalogo: "Catálogo de muebles para peluquería, barbería y spa | <marca>". */
export function buildCatalogSeoTitle(brandName: string): string {
  return `${CATALOG_H1} | ${brandName.trim()}`;
}

/** Canonical de un listado paginado (/catalogo o /<categoria>): la página 1 sin parámetro; desde la 2, ?page=N. */
export function catalogCanonicalPath(page?: number, basePath = "/catalogo"): string {
  return page && Number.isInteger(page) && page > 1 ? `${basePath}?page=${page}` : basePath;
}

// Palabras que se dejan como estan (codigos, medidas): tienen digitos o son siglas cortas
// con digitos, ej. "CAV14", "3", "2x1".
function keepsOriginalCase(word: string): boolean {
  return /\d/.test(word);
}

/**
 * Nombre de producto en "Capitalizacion de oracion": primera letra en mayuscula y el resto
 * en minuscula, salvo palabras con digitos (codigos). Ej. "CAMILLA CURVA LASHISTA" ->
 * "Camilla curva lashista".
 */
export function toSentenceCase(value: string): string {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return "";
  }
  const lowered = normalized
    .split(" ")
    .map((word) => (keepsOriginalCase(word) ? word : word.toLocaleLowerCase("es")))
    .join(" ");
  return lowered.charAt(0).toLocaleUpperCase("es") + lowered.slice(1);
}

// Recorta en el ultimo espacio que quepa y quita conectores sueltos al final ("+", "-", "y", ",").
function cutAtWord(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }
  const slice = value.slice(0, maxLength + 1);
  const lastSpace = slice.lastIndexOf(" ");
  let cut = (lastSpace > 0 ? slice.slice(0, lastSpace) : value.slice(0, maxLength)).trim();
  // Quita restos que no aportan al final del recorte.
  for (;;) {
    const cleaned = cut.replace(/(\s+(\+|-|\/|&|y|e|o|de|del|con|para|en|la|el|los|las))+$/i, "").replace(/[\s,;:+\-/&]+$/, "");
    if (cleaned === cut) {
      break;
    }
    cut = cleaned;
  }
  return cut;
}

/**
 * Title de producto cuando no hay seoTitle: "<Nombre> | <precio> | <marca>", max ~60 car.
 * Si no cabe, se recorta el nombre por palabras; precio y marca siempre quedan.
 */
export function buildProductSeoTitle(input: {
  name: string;
  priceLabel: string;
  brandName: string;
  categoryName?: string | null;
  maxLength?: number;
}): string {
  const maxLength = input.maxLength ?? PRODUCT_TITLE_MAX_LENGTH;
  const name = toSentenceCase(expandProductNameForSeo(input.name, input.categoryName));
  const priceLabel = input.priceLabel.trim();
  const suffix = [priceLabel, input.brandName.trim()].filter(Boolean).join(" | ");
  const separator = name && suffix ? " | " : "";
  const budget = Math.max(12, maxLength - suffix.length - separator.length);
  const shortName = cutAtWord(name, budget);
  return `${shortName}${separator}${suffix}`;
}

/**
 * Cambia las abreviaturas internas del inicio del nombre por lo que la gente busca, solo para
 * el title (no toca el nombre ni el slug): "NEUT ..." -> "Silla neumática ...",
 * "HIDRAU ..." -> "Silla hidráulica ...". En categorías de butacos: "Butaco neumático/hidráulico"
 * (también "BUTACO NEUT ..."). Otros nombres quedan igual.
 */
export function expandProductNameForSeo(name: string, categoryName?: string | null): string {
  const normalized = name.replace(/\s+/g, " ").trim();
  const isButaco = /butaco/i.test(categoryName ?? "") || /^butaco\s/i.test(normalized);
  const rest = normalized.replace(/^butaco\s+(?=(neut|hidrau)\b)/i, "");
  const match = rest.match(/^(neut|hidrau)\b\s*(.*)$/i);
  if (!match) {
    return normalized;
  }
  const isNeut = match[1].toLowerCase() === "neut";
  const prefix = isButaco
    ? isNeut
      ? "Butaco neumático"
      : "Butaco hidráulico"
    : isNeut
      ? "Silla neumática"
      : "Silla hidráulica";
  return match[2] ? `${prefix} ${match[2]}` : prefix;
}

/**
 * Title de categoria cuando no hay seoTitle: "<Nombre> desde <precio min> | <marca>", max ~60.
 * Sin precio (categoria vacia): "<Nombre> | <marca>".
 */
export function buildCategorySeoTitle(input: {
  categoryName: string;
  minPriceLabel?: string | null;
  brandName: string;
  maxLength?: number;
}): string {
  const maxLength = input.maxLength ?? PRODUCT_TITLE_MAX_LENGTH;
  const name = toSentenceCase(input.categoryName);
  const price = input.minPriceLabel?.trim();
  const priceSuffix = price ? ` desde ${price}` : "";
  const brandSuffix = ` | ${input.brandName.trim()}`;
  const budget = Math.max(12, maxLength - priceSuffix.length - brandSuffix.length);
  return `${cutAtWord(name, budget)}${priceSuffix}${brandSuffix}`;
}

/**
 * Description de categoria cuando no hay seoDescription ni descripcion:
 * "<N> modelos de <categoria> de $X a $Y. Fábrica en Cali y Bogotá. Cotiza por WhatsApp."
 */
export function buildCategorySeoDescription(input: {
  categoryName: string;
  productCount: number;
  minPriceLabel?: string | null;
  maxPriceLabel?: string | null;
}): string {
  const sentence = toSentenceCase(input.categoryName);
  const name = sentence.charAt(0).toLocaleLowerCase("es") + sentence.slice(1);
  const min = input.minPriceLabel?.trim();
  const max = input.maxPriceLabel?.trim();
  const count = Math.max(0, Math.floor(input.productCount));
  const models = count === 1 ? "1 modelo" : `${count} modelos`;
  const range = min && max && min !== max ? ` de ${min} a ${max}` : min ? ` por ${min}` : "";
  const head = count > 0 ? `${models} de ${name}${range}.` : `${sentence}.`;
  return truncateMetaDescription(`${head} Fábrica en Cali y Bogotá. Cotiza por WhatsApp.`);
}

/**
 * Texto de respaldo para fichas sin descripcion (meta description y la ficha):
 * "<Nombre> para <categoria>, fabricado por <marca> en Cali y Bogotá. $<precio>. Garantía 1 año.
 * Cotiza por WhatsApp."
 */
export function buildProductFallbackDescription(input: {
  name: string;
  categoryName?: string | null;
  priceLabel?: string | null;
  brandName: string;
}): string {
  const name = toSentenceCase(expandProductNameForSeo(input.name, input.categoryName));
  const categorySentence = toSentenceCase(input.categoryName ?? "");
  const category = categorySentence
    ? categorySentence.charAt(0).toLocaleLowerCase("es") + categorySentence.slice(1)
    : "";
  const price = input.priceLabel?.trim();
  return [
    `${name}${category ? ` para ${category}` : ""}, fabricado por ${input.brandName.trim()} en Cali y Bogotá.`,
    price ? `${price}.` : "",
    "Garantía 1 año. Cotiza por WhatsApp.",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Menos de esto (ej. solo el nombre) no sirve como meta description: se usa la plantilla. */
export const META_DESCRIPTION_MIN_LENGTH = 70;

export function isShortMetaDescription(value: string | null | undefined): boolean {
  return (value ?? "").replace(/\s+/g, " ").trim().length < META_DESCRIPTION_MIN_LENGTH;
}

/**
 * Meta description de ficha o categoría: si la que hay es corta, plantilla
 * "<Nombre> de fábrica en Cali y Bogotá. <precio>. 1 año de garantía. Consulta el envío y cotiza por WhatsApp."
 * (máx. 155 car.). Las descripciones buenas quedan igual.
 */
export function metaDescriptionOrTemplate(
  description: string,
  input: { name: string; categoryName?: string | null; priceLabel?: string | null },
): string {
  if (!isShortMetaDescription(description)) {
    return description;
  }
  const price = input.priceLabel?.trim();
  return truncateMetaDescription(
    [
      `${toSentenceCase(expandProductNameForSeo(input.name, input.categoryName))} de fábrica en Cali y Bogotá.`,
      price ? `${price}.` : "",
      `${WARRANTY_BASE_TEXT.charAt(0).toLocaleUpperCase("es")}${WARRANTY_BASE_TEXT.slice(1)}. Consulta el envío y cotiza por WhatsApp.`,
    ]
      .filter(Boolean)
      .join(" "),
  );
}

/** Precio para el title: "$1.099.000" (sin espacio tras el signo). */
export function compactPriceLabel(formatted: string): string {
  return formatted.replace(/\s+/g, "");
}

/** Description recortada a ~155 car. por palabras, con "…" si se corto. */
export function truncateMetaDescription(value: string, maxLength = META_DESCRIPTION_MAX_LENGTH): string {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }
  const cut = cutAtWord(normalized, maxLength - 1).replace(/[.,;:]+$/, "");
  return `${cut}…`;
}

// --- Sitemap ---

export type SitemapProductSource = {
  id: string;
  slug?: string | null;
  name: string;
  code?: string | null;
  updatedAt: Date;
  category?: { slug: string } | null;
};

export type SitemapCategorySource = {
  slug: string;
  updatedAt: Date;
  activeProductCount: number;
};

/** Productos con URL canonica (/<categoria>/<slug>): los que no tienen categoria se omiten. */
export function sitemapProducts<T extends SitemapProductSource>(products: T[]): Array<T & { category: { slug: string } }> {
  return products.filter(
    (product): product is T & { category: { slug: string } } => Boolean(product.category?.slug?.trim()),
  );
}

/** Google guarda la categoria solo si esta activa y tiene productos visibles (misma regla del sitemap). */
export function categoryIsIndexable(category: { isActive: boolean; activeProductCount: number }): boolean {
  return category.isActive && category.activeProductCount > 0;
}

/** Solo categorias con al menos un producto visible en la tienda. */
export function sitemapCategories<T extends SitemapCategorySource>(categories: T[]): T[] {
  return categories.filter((category) => category.activeProductCount > 0);
}

export type BreadcrumbStep = { name: string; path: string };

// JSON-LD BreadcrumbList (migas de pan para Google): un ListItem por paso, posición 1..n y URL absoluta.
export function buildBreadcrumbList(origin: string, steps: BreadcrumbStep[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: steps.map((step, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: step.name,
      item: new URL(step.path, origin).toString(),
    })),
  };
}

// Lista de productos de una categoría para Google (ItemList): posición y URL completa, máx. 50.
export function buildProductItemList(origin: string, paths: string[]) {
  return {
    "@type": "ItemList",
    itemListElement: paths.slice(0, 50).map((path, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: new URL(path, origin).toString(),
    })),
  };
}

// Envío gratis a Colombia en los datos para Google (decisión del dueño, 27-nov-2026): solo camillas
// y combo de camillas. Sin tiempo de entrega: el dueño no lo dio (devoluciones: MERCHANT_RETURN_POLICY).
const FREE_SHIPPING_CATEGORY_SLUGS = ["camilla", "combo-de-camillas"];

// Igual que /legal/garantia: se fabrica sobre pedido y no se aceptan devoluciones por cambio de opinión
// (los defectos de fabricación los cubre la garantía, que no es una devolución).
export const MERCHANT_RETURN_POLICY = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "CO",
  returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
} as const;

export function freeShippingDetailsFor(categorySlug: string | null | undefined, code: string | null | undefined) {
  if (!FREE_SHIPPING_CATEGORY_SLUGS.includes(categorySlug ?? "") && !isCamillasCombo({ code })) return undefined;
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "COP" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "CO" },
  };
}
