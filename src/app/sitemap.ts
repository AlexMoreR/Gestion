import type { MetadataRoute } from "next";
import { LASH_CAMILLAS_PATH } from "@/lib/lash-camillas-page";
import { prisma } from "@/lib/prisma";
import { buildProductPath } from "@/lib/product-slugs";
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

  return [
    {
      url: getSiteUrl("/"),
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: getSiteUrl("/catalogo"),
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    ...sitemapProducts(products).map((product) => ({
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
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: getSiteUrl("/cobertura"),
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}
