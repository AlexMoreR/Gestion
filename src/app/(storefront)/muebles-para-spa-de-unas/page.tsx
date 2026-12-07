import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShoppingCart } from "lucide-react";
import { FloatingWhatsAppButton } from "@/components/store/floating-whatsapp-button";
import { ProductFaq } from "@/components/store/product-faq";
import { NailSalonLinks } from "@/components/store/nail-salon-links";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";
import { Card } from "@/components/ui/card";
import { formatMoney } from "@/lib/currency";
import { imageVariantUrl } from "@/lib/image-variants";
import { prisma } from "@/lib/prisma";
import { getCurrentStorePrice } from "@/lib/product-promo";
import { buildProductPath } from "@/lib/product-slugs";
import { buildBreadcrumbList, buildProductItemList } from "@/lib/seo-metadata";
import { buildWhatsAppBuyMessage, getPublicAssetUrl, getSiteUrl, siteConfig } from "@/lib/site";
import { buildSpaUnasBlocks, SPA_UNAS_FIXED_SLUGS, SPA_UNAS_PATH, SPA_UNAS_SEO } from "@/lib/spa-unas-page";
import { enCacheDeTienda } from "@/lib/storefront-cache";
import {
  buildStorefrontQuoteWhatsAppHref,
  buildSystemWhatsAppHref,
  getSystemBrandName,
  getSystemCurrency,
} from "@/lib/system-settings";

// Página fija (no es una categoría de la base): agrupa las categorías de uñas. Ver spa-unas-page.ts.
// Se arma en cada visita (como /camilla-para-pestanas) para no leer la base al compilar; datos de la cache de 5 min.
export const dynamic = "force-dynamic";

const leerMueblesSpaUnas = enCacheDeTienda(async () => {
  const products = await prisma.product.findMany({
    where: {
      hiddenFromStore: false,
      category: {
        is: {
          isActive: true,
          OR: [
            { slug: { in: SPA_UNAS_FIXED_SLUGS } },
            // "COMBO MESAS Y SILLAS": se busca por nombre porque su slug no está en el código.
            {
              AND: [
                { name: { contains: "combo", mode: "insensitive" } },
                { name: { contains: "mesa", mode: "insensitive" } },
              ],
            },
          ],
        },
      },
    },
    select: {
      id: true,
      slug: true,
      name: true,
      code: true,
      thumbnailUrl: true,
      price: true,
      regularPrice: true,
      promoPrice: true,
      promoStartsAt: true,
      promoEndsAt: true,
      category: { select: { name: true, slug: true } },
    },
  });
  return buildSpaUnasBlocks(products);
}, "tienda-muebles-spa-unas");

export async function generateMetadata(): Promise<Metadata> {
  const brandName = await getSystemBrandName();
  const canonical = getSiteUrl(SPA_UNAS_PATH);
  // Título y descripción fijos, sin "desde $X": el título pedido es exacto.
  const { title, description } = SPA_UNAS_SEO;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    // Next reemplaza todo el openGraph del layout: repetir tipo, marca e idioma.
    openGraph: {
      type: "website",
      siteName: brandName,
      locale: siteConfig.locale,
      title,
      description,
      url: canonical,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

function formatCatalogPrice(value: number, currency: Parameters<typeof formatMoney>[1]) {
  return formatMoney(String(value), currency).replace(/([.,]00)(?!\d)/, "");
}

const linkClass = "font-semibold text-[var(--primary-strong)] underline underline-offset-2";

export default async function MueblesParaSpaDeUnasPage() {
  const [blocks, brandName, currency] = await Promise.all([
    leerMueblesSpaUnas(),
    getSystemBrandName(),
    getSystemCurrency(),
  ]);
  const seo = SPA_UNAS_SEO;
  const now = new Date();
  const products = blocks.flatMap((block) => block.products);
  const storefrontWhatsAppHref = await buildStorefrontQuoteWhatsAppHref(brandName, "Muebles para spa de uñas");
  const whatsAppHrefList = await Promise.all(
    products.map((product) => buildSystemWhatsAppHref(buildWhatsAppBuyMessage(brandName, product.name, product.code))),
  );
  const whatsAppHrefs = new Map(products.map((product, index) => [product.id, whatsAppHrefList[index]]));
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${getSiteUrl(SPA_UNAS_PATH)}#catalog`,
        url: getSiteUrl(SPA_UNAS_PATH),
        name: `${seo.h1} | ${brandName}`,
        description: seo.description,
        mainEntity: buildProductItemList(getSiteUrl("/"), products.map((product) => buildProductPath(product))),
      },
      buildBreadcrumbList(getSiteUrl("/"), [
        { name: "Inicio", path: "/" },
        { name: seo.h1, path: SPA_UNAS_PATH },
      ]),
    ],
  };

  return (
    <section className="app-page space-y-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />

      <div className="space-y-2.5 py-3 text-center md:py-4 md:text-left">
        <h1 className="text-[1.18rem] font-semibold leading-[0.98] tracking-tight text-foreground md:text-[3rem] md:leading-[0.94]">
          {seo.h1}
        </h1>
        {seo.paragraphs.map((paragraph, paragraphIndex) => (
          <p
            key={paragraphIndex}
            className="mx-auto max-w-none text-[13px] leading-[1.45] text-muted-foreground md:mx-0 md:max-w-3xl md:text-base md:leading-6"
          >
            {paragraph.map((segment, segmentIndex) =>
              typeof segment === "string" ? (
                segment
              ) : (
                <Link key={segmentIndex} href={segment.href} className={linkClass}>
                  {segment.text}
                </Link>
              ),
            )}
          </p>
        ))}
      </div>

      {blocks.length === 0 ? (
        <Card>
          <p className="text-sm text-muted-foreground">
            En este momento no hay muebles para spa de uñas publicados. Mira todo el{" "}
            <Link href="/catalogo" className={linkClass}>
              catálogo
            </Link>{" "}
            o escríbenos por WhatsApp.
          </p>
        </Card>
      ) : (
        blocks.map((block, blockIndex) => (
          <div key={block.key} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h2 className="text-[20px] font-extrabold tracking-tight text-foreground lg:text-[24px]">
                <Link href={block.href} className="hover:text-[var(--primary-strong)]">
                  {block.title}
                </Link>
              </h2>
              <Link href={block.href} className={`inline-flex items-center gap-1 text-sm ${linkClass}`}>
                Ver todos
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
              {block.products.map((product, index) => {
                const productHref = buildProductPath(product);
                const eager = blockIndex === 0 && index < 4;
                return (
                  <Card
                    key={product.id}
                    className="flex h-full flex-col overflow-hidden rounded-xl p-0 transition duration-300 hover:translate-y-[-3px] hover:shadow-[0_22px_40px_-30px_rgba(15,23,42,0.55)]"
                  >
                    <Link href={productHref} className="group flex flex-1 flex-col">
                      <div className="relative">
                        <img
                          src={imageVariantUrl(getPublicAssetUrl(product.thumbnailUrl), "thumb")}
                          alt={`${product.name} – ${seo.altSuffix}`}
                          className="h-40 w-full bg-card object-contain p-2 transition duration-500 group-hover:scale-[1.02] md:h-52"
                          loading={eager ? "eager" : "lazy"}
                          fetchPriority={blockIndex === 0 && index < 2 ? "high" : "auto"}
                          decoding="async"
                        />
                        <span className="absolute left-2 top-2 rounded-full border border-white/20 bg-slate-900/85 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                          {product.code?.trim() || "SKU"}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col space-y-1.5 px-3 pb-1 pt-2.5">
                        <p className="line-clamp-1 text-xs font-medium text-muted-foreground">{product.category?.name}</p>
                        <h3 className="min-h-[2rem] text-[13px] font-semibold leading-4 normal-case tracking-normal text-foreground">
                          {product.name}
                        </h3>
                        <p className="text-xl font-bold tracking-tight text-foreground">
                          {formatCatalogPrice(getCurrentStorePrice(product, now), currency)}
                        </p>
                      </div>
                    </Link>
                    <div className="grid grid-cols-1 gap-1.5 px-3 pb-3 pt-0.5">
                      <Link
                        href={whatsAppHrefs.get(product.id) ?? storefrontWhatsAppHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 text-center text-xs font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-700 active:translate-y-0 active:scale-[0.98]"
                      >
                        Comprar por
                        <WhatsAppIcon className="h-4 w-4 fill-current" />
                      </Link>
                      <Link
                        href={productHref}
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[var(--primary)] px-2.5 text-xs font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--primary-strong)] active:translate-y-0 active:scale-[0.98]"
                      >
                        Ver detalles
                        <ShoppingCart className="h-4 w-4" />
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        ))
      )}

      {seo.faq ? (
        <div>
          <h2 className="mb-3.5 text-[22px] font-extrabold tracking-tight text-foreground lg:text-[26px]">
            Preguntas frecuentes
          </h2>
          <ProductFaq items={seo.faq} />
        </div>
      ) : null}

      <NailSalonLinks />

      {/* Igual que en una categoría: la burbuja dice de dónde viene el cliente; globals.css esconde la general. */}
      <div data-category-whatsapp="" className="contents">
        <FloatingWhatsAppButton href={storefrontWhatsAppHref} />
      </div>
    </section>
  );
}
