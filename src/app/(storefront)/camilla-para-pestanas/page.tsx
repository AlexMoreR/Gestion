import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { FloatingWhatsAppButton } from "@/components/store/floating-whatsapp-button";
import { ProductFaq } from "@/components/store/product-faq";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";
import { Card } from "@/components/ui/card";
import { fillCategorySeoPrice } from "@/lib/category-seo-content";
import { formatMoney } from "@/lib/currency";
import { imageVariantUrl } from "@/lib/image-variants";
import { LASH_CAMILLAS_PATH, LASH_CAMILLAS_SEO, pickLashCamillas } from "@/lib/lash-camillas-page";
import { prisma } from "@/lib/prisma";
import { getCurrentStorePrice } from "@/lib/product-promo";
import { buildProductPath } from "@/lib/product-slugs";
import { buildBreadcrumbList, buildProductItemList, compactPriceLabel } from "@/lib/seo-metadata";
import { buildWhatsAppBuyMessage, getPublicAssetUrl, getSiteUrl, siteConfig } from "@/lib/site";
import { enCacheDeTienda } from "@/lib/storefront-cache";
import {
  buildStorefrontQuoteWhatsAppHref,
  buildSystemWhatsAppHref,
  getSystemBrandName,
  getSystemCurrency,
} from "@/lib/system-settings";

// Página fija (no es una categoría de la base): reúne las camillas para pestañas. Ver lash-camillas-page.ts.
// Se arma en cada visita (como /cobertura) para no leer la base al compilar; los datos salen de la cache de 5 min.
export const dynamic = "force-dynamic";

const leerCamillasParaPestanas = enCacheDeTienda(async () => {
  const products = await prisma.product.findMany({
    where: {
      hiddenFromStore: false,
      category: { is: { slug: { in: ["camilla", "combo-de-camillas"] } } },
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
  return pickLashCamillas(products);
}, "tienda-camillas-pestanas");

export async function generateMetadata(): Promise<Metadata> {
  const [brandName, products, currency] = await Promise.all([
    getSystemBrandName(),
    leerCamillasParaPestanas(),
    getSystemCurrency(),
  ]);
  const canonical = getSiteUrl(LASH_CAMILLAS_PATH);
  // "desde $X": precio más bajo de la tienda (oferta vigente si la hay), igual que en una categoría.
  const now = new Date();
  const prices = products.map((product) => getCurrentStorePrice(product, now)).filter((value) => value > 0);
  const minPriceLabel =
    prices.length > 0 ? compactPriceLabel(formatMoney(String(Math.min(...prices)), currency)) : null;
  const { title, description } = fillCategorySeoPrice(LASH_CAMILLAS_SEO, minPriceLabel);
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

export default async function CamillaParaPestanasPage() {
  const [products, brandName, currency] = await Promise.all([
    leerCamillasParaPestanas(),
    getSystemBrandName(),
    getSystemCurrency(),
  ]);
  const seo = LASH_CAMILLAS_SEO;
  const now = new Date();
  const storefrontWhatsAppHref = await buildStorefrontQuoteWhatsAppHref(brandName, "Camillas para pestañas");
  const whatsAppHrefs = await Promise.all(
    products.map((product) => buildSystemWhatsAppHref(buildWhatsAppBuyMessage(brandName, product.name, product.code))),
  );
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${getSiteUrl(LASH_CAMILLAS_PATH)}#catalog`,
        url: getSiteUrl(LASH_CAMILLAS_PATH),
        name: `${seo.h1} | ${brandName}`,
        description: seo.description,
        mainEntity: buildProductItemList(getSiteUrl("/"), products.map((product) => buildProductPath(product))),
      },
      buildBreadcrumbList(getSiteUrl("/"), [
        { name: "Inicio", path: "/" },
        { name: "Camillas", path: "/camilla" },
        { name: seo.h1, path: LASH_CAMILLAS_PATH },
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
                <Link
                  key={segmentIndex}
                  href={segment.href}
                  className="font-semibold text-[var(--primary-strong)] underline underline-offset-2"
                >
                  {segment.text}
                </Link>
              ),
            )}
          </p>
        ))}
      </div>

      {products.length === 0 ? (
        <Card>
          <p className="text-sm text-muted-foreground">
            En este momento no hay camillas para pestañas publicadas. Mira todas nuestras{" "}
            <Link href="/camilla" className="font-semibold text-[var(--primary-strong)] underline underline-offset-2">
              camillas
            </Link>{" "}
            o escríbenos por WhatsApp.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product, index) => {
            const productHref = buildProductPath(product);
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
                      loading={index < 4 ? "eager" : "lazy"}
                      fetchPriority={index < 2 ? "high" : "auto"}
                      decoding="async"
                    />
                    <span className="absolute left-2 top-2 rounded-full border border-white/20 bg-slate-900/85 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                      {product.code?.trim() || "SKU"}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col space-y-1.5 px-3 pb-1 pt-2.5">
                    <p className="line-clamp-1 text-xs font-medium text-muted-foreground">{product.category?.name}</p>
                    <h2 className="min-h-[2rem] text-[13px] font-semibold leading-4 normal-case tracking-normal text-foreground">
                      {product.name}
                    </h2>
                    <p className="text-xl font-bold tracking-tight text-foreground">
                      {formatCatalogPrice(getCurrentStorePrice(product, now), currency)}
                    </p>
                  </div>
                </Link>
                <div className="grid grid-cols-1 gap-1.5 px-3 pb-3 pt-0.5">
                  <Link
                    href={whatsAppHrefs[index] ?? storefrontWhatsAppHref}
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
      )}

      {seo.faq ? (
        <div>
          <h2 className="mb-3.5 text-[22px] font-extrabold tracking-tight text-foreground lg:text-[26px]">
            Preguntas frecuentes
          </h2>
          <ProductFaq items={seo.faq} />
        </div>
      ) : null}

      {/* Igual que en una categoría: la burbuja dice de dónde viene el cliente; globals.css esconde la general. */}
      <div data-category-whatsapp="" className="contents">
        <FloatingWhatsAppButton href={storefrontWhatsAppHref} />
      </div>
    </section>
  );
}
