import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarCategoriaDeTienda, StorefrontCatalog, generateStorefrontMetadata } from "@/components/store/storefront-catalog";

// Lee ?page, asi que Next la arma en cada visita; sus datos salen de la cache de 5 min.
export const revalidate = 300;

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const reservedSlugs = new Set(["favicon.ico", "robots.txt", "sitemap.xml"]);

function pageFromSearchParams(sp: Record<string, string | string[] | undefined>) {
  return typeof sp.page === "string" ? Number.parseInt(sp.page, 10) || 1 : 1;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (reservedSlugs.has(slug)) {
    return {};
  }
  // Cada página (?page=N) es canonical de sí misma; la 1 queda sin parámetro.
  return generateStorefrontMetadata({ categorySlug: slug, page: pageFromSearchParams(await searchParams) });
}

export default async function CategorySlugPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  if (reservedSlugs.has(slug)) {
    notFound();
  }
  const category = await buscarCategoriaDeTienda({ slug });

  if (!category) {
    notFound();
  }

  return <StorefrontCatalog categorySlug={slug} page={pageFromSearchParams(await searchParams)} />;
}
