import type { MetadataRoute } from "next";
import { FACTORY_POINTS } from "@/lib/factory-points";
import { GUIA_CAMILLA_PESTANAS_PATH } from "@/lib/guia-camilla-pestanas";
import { GUIA_CAMILLA_SPA_PATH } from "@/lib/guia-camilla-spa";
import { GUIA_ESMALTERO_PATH } from "@/lib/guia-esmaltero";
import { GUIA_SALON_UNAS_PATH } from "@/lib/guia-salon-unas";
import { GUIA_SILLA_HIDRAULICA_PATH } from "@/lib/guia-silla-hidraulica";
import { GUIA_TARIMA_PEDICURE_PATH } from "@/lib/guia-tarima-pedicure";
import { LASH_CAMILLAS_PATH, pickLashCamillas } from "@/lib/lash-camillas-page";
import { prisma } from "@/lib/prisma";
import { buildProductPath } from "@/lib/product-slugs";
import { SPA_UNAS_PATH } from "@/lib/spa-unas-page";
import { BARBERIA_PATH } from "@/lib/barberia-page";
import { SPA_MASAJES_PATH } from "@/lib/spa-masajes-page";
import { SALON_BELLEZA_PATH } from "@/lib/salon-belleza-page";
import { PELUQUERIA_PATH } from "@/lib/peluqueria-page";
import { sitemapCategories, sitemapProducts } from "@/lib/seo-metadata";
import { getPublicAssetUrl, getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      // Igual que la tienda: los productos ocultos no se publican en el sitemap.
      where: { hiddenFromStore: false },
      select: {
        id: true,
        slug: true,
        name: true,
        code: true,
        updatedAt: true,
        // Foto de portada: va al sitemap para Google Imagenes.
        thumbnailUrl: true,
        // Con la categoria, buildProductPath arma la URL canonica /<categoria>/<slug>
        // (sin ella saldria /productos/<slug>, que redirige).
        category: { select: { slug: true } },
      },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      select: {
        id: true,
        slug: true,
        updatedAt: true,
        _count: { select: { products: { where: { hiddenFromStore: false } } } },
      },
    }),
  ]);

  const indexableCategories = sitemapCategories(
    categories.map((category) => ({ ...category, activeProductCount: category._count.products })),
  );

  const sitemapProductList = sitemapProducts(products);
  // Portada y /catalogo cambian cuando cambia un producto o una categoría: su fecha es la más reciente.
  const catalogLastModified = latestUpdatedAt([...products, ...categories]);
  // /camilla-para-pestanas lista camillas visibles (mismo filtro que la página).
  const lashLastModified = latestUpdatedAt(pickLashCamillas(sitemapProductList));

  return [
    {
      url: getSiteUrl("/"),
      lastModified: catalogLastModified,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: getSiteUrl("/catalogo"),
      lastModified: catalogLastModified,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    ...sitemapProductList.map((product) => ({
      url: getSiteUrl(buildProductPath(product)),
      lastModified: product.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      // Next no escapa <image:loc>: un "&" en la direccion romperia todo el XML.
      images: product.thumbnailUrl?.trim() ? [getPublicAssetUrl(product.thumbnailUrl).replaceAll("&", "&amp;")] : undefined,
    })),
    ...indexableCategories.map((category) => ({
      url: getSiteUrl(`/${category.slug}`),
      lastModified: category.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    {
      url: getSiteUrl(LASH_CAMILLAS_PATH),
      lastModified: lashLastModified,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    // /muebles-para-spa-de-unas agrupa varias categorías; texto fijo en código, sin lastmod (como las sedes).
    {
      url: getSiteUrl(SPA_UNAS_PATH),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    // /muebles-para-barberia: igual que la de uñas.
    {
      url: getSiteUrl(BARBERIA_PATH),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    // /muebles-para-spa: igual que la de uñas.
    {
      url: getSiteUrl(SPA_MASAJES_PATH),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    // /muebles-para-salon-de-belleza: igual que la de uñas.
    {
      url: getSiteUrl(SALON_BELLEZA_PATH),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    // /muebles-para-peluqueria: igual que la de uñas.
    {
      url: getSiteUrl(PELUQUERIA_PATH),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    // Páginas de sede: texto fijo en código, sin fecha real de cambio, así que van sin lastmod.
    ...FACTORY_POINTS.map((point) => ({
      url: getSiteUrl(point.path),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    // Guías SEO: texto fijo en código, sin lastmod (como las sedes).
    {
      url: getSiteUrl(GUIA_CAMILLA_SPA_PATH),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: getSiteUrl(GUIA_CAMILLA_PESTANAS_PATH),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: getSiteUrl(GUIA_TARIMA_PEDICURE_PATH),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: getSiteUrl(GUIA_SALON_UNAS_PATH),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: getSiteUrl(GUIA_ESMALTERO_PATH),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: getSiteUrl(GUIA_SILLA_HIDRAULICA_PATH),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    // Sin lastmod: las tablas de transporte no guardan fecha de cambio.
    {
      url: getSiteUrl("/cobertura"),
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}

// Fecha más reciente; undefined sin filas (Next omite <lastmod>).
function latestUpdatedAt(rows: Array<{ updatedAt: Date }>): Date | undefined {
  return rows.reduce<Date | undefined>((latest, row) => (!latest || row.updatedAt > latest ? row.updatedAt : latest), undefined);
}
