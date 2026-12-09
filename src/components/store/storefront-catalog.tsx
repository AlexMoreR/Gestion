import type { Metadata } from "next";
import Link from "next/link";
import { Shield, ShoppingCart, Star, Truck } from "lucide-react";
import { categoryFaqJsonLd, fillCategorySeoPrice, getCategorySeoContent, hasFixedSeoMeta } from "@/lib/category-seo-content";
import { LASH_CAMILLAS_LINK_TEXT, LASH_CAMILLAS_PATH } from "@/lib/lash-camillas-page";
import { SPA_UNAS_LINK_TEXT, SPA_UNAS_PATH } from "@/lib/spa-unas-page";
import { BARBERIA_LINK_TEXT, BARBERIA_PATH } from "@/lib/barberia-page";
import { SPA_MASAJES_LINK_TEXT, SPA_MASAJES_PATH } from "@/lib/spa-masajes-page";
import { SALON_BELLEZA_LINK_TEXT, SALON_BELLEZA_PATH } from "@/lib/salon-belleza-page";
import { PELUQUERIA_LINK_TEXT, PELUQUERIA_PATH } from "@/lib/peluqueria-page";
import { CatalogPagination } from "@/components/store/catalog-pagination";
import { CategoriesCarousel } from "@/components/store/categories-carousel";
import { GuaranteeBadge } from "@/components/store/guarantee-badge";
import { FeaturedProductsCarousel } from "@/components/store/featured-products-carousel";
import { FloatingWhatsAppButton } from "@/components/store/floating-whatsapp-button";
import { ProductFaq } from "@/components/store/product-faq";
import { MesaManicuraLinea, NAIL_SALON_CATEGORY_SLUGS, NailSalonLinks } from "@/components/store/nail-salon-links";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";
import { Card } from "@/components/ui/card";
import { formatMoney } from "@/lib/currency";
import { FACTORY_POINTS, factoryPointPostalAddress } from "@/lib/factory-points";
import { imageVariantUrl } from "@/lib/image-variants";
import { prisma } from "@/lib/prisma";
import { HARDWARE_PAYMENT_LABEL, hasHydraulicSystem, isCamillasCombo, isReadyMadeHardware } from "@/lib/product-landing";
import { buildProductPath } from "@/lib/product-slugs";
import {
  buildBreadcrumbList,
  buildProductItemList,
  buildCategorySeoDescription,
  buildCategorySeoTitle,
  buildCatalogSeoTitle,
  buildHomeSeoTitle,
  CATALOG_H1,
  CATALOG_SEO_DESCRIPTION,
  catalogCanonicalPath,
  categoryIsIndexable,
  compactPriceLabel,
  isShortMetaDescription,
  metaDescriptionOrTemplate,
} from "@/lib/seo-metadata";
import { buildWhatsAppBuyMessage, getPublicAssetUrl, getSiteUrl, siteConfig } from "@/lib/site";
import { enCacheDeTienda } from "@/lib/storefront-cache";
import { COMBO_SAVINGS_COMPONENTS_SELECT, comboSavingsFromProduct } from "@/lib/storefront-offer";
import { getActivePromo, getCurrentStorePrice, promoInfoText } from "@/lib/product-promo";
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, ogImageUrl } from "@/lib/og-image";
import {
  buildStorefrontQuoteWhatsAppHref,
  buildSystemWhatsAppHref,
  getSystemBrandName,
  getSystemCurrency,
  getSystemStorefrontHeroDescription,
  getSystemStorefrontHeroTitle,
  getSystemStorefrontLogoPath,
  getSystemStorefrontPromoItems,
  getSystemWhatsAppPhoneDisplay,
} from "@/lib/system-settings";

type StorefrontCatalogProps = {
  query?: string;
  categorySlug?: string;
  showFullCatalog?: boolean;
  page?: number;
  basePath?: string;
};

const PRODUCTS_PER_PAGE = 24;

const naturalCodeCollator = new Intl.Collator("es", {
  numeric: true,
  sensitivity: "base",
});

function compareProductsByNaturalCode(
  a: { code: string | null; name: string },
  b: { code: string | null; name: string },
) {
  const leftCode = a.code?.trim() ?? "";
  const rightCode = b.code?.trim() ?? "";

  if (leftCode && rightCode) {
    const codeComparison = naturalCodeCollator.compare(leftCode, rightCode);
    if (codeComparison !== 0) {
      return codeComparison;
    }
  }

  if (leftCode && !rightCode) {
    return -1;
  }

  if (!leftCode && rightCode) {
    return 1;
  }

  return naturalCodeCollator.compare(a.name, b.name);
}

function formatCatalogPrice(value: number | string, currency: Parameters<typeof formatMoney>[1]) {
  return formatMoney(value, currency).replace(/([.,]00)(?!\d)/, "");
}

// Categoria para el titulo y la descripcion de Google; sus precios visibles solo si hacen falta.
async function leerCategoriaSeo(categorySlug: string) {
  const category = await prisma.category.findUnique({
    where: { slug: categorySlug },
    select: {
      name: true,
      slug: true,
      description: true,
      seoTitle: true,
      seoDescription: true,
      isActive: true,
      // Solo productos visibles: misma regla que el sitemap.
      _count: {
        select: {
          products: { where: { hiddenFromStore: false } },
        },
      },
      logoUrl: true,
      products: {
        take: 1,
        orderBy: { createdAt: "desc" },
        select: {
          thumbnailUrl: true,
        },
      },
    },
  });
  const needsPriceRange = Boolean(
    category &&
      (getCategorySeoContent(categorySlug)?.titleWithPrice ||
        !category.seoTitle?.trim() ||
        isShortMetaDescription(category.seoDescription?.trim() || category.description?.trim())),
  );
  const visibleCategoryProducts = needsPriceRange
    ? await prisma.product.findMany({
        where: { hiddenFromStore: false, category: { is: { slug: categorySlug } } },
        select: { price: true, regularPrice: true, promoPrice: true, promoStartsAt: true, promoEndsAt: true },
      })
    : [];
  return { category, visibleCategoryProducts };
}

const leerCategoriaSeoEnCache = enCacheDeTienda(leerCategoriaSeo, "tienda-categoria-seo");

// Si existe la categoria (la usan /[slug], su metadata y el ?category= viejo del inicio). Se guarda
// UNA lista con todas y se busca en memoria: un slug o id inventado en la URL no crea otra entrada.
const listarCategoriasEnCache = enCacheDeTienda(
  () => prisma.category.findMany({ select: { id: true, slug: true } }),
  "tienda-categorias",
);

export async function buscarCategoriaDeTienda(where: { slug: string } | { id: string }) {
  const categorias = await listarCategoriasEnCache();
  return (
    categorias.find((categoria) => ("slug" in where ? categoria.slug === where.slug : categoria.id === where.id)) ??
    null
  );
}

// Lo que el catalogo lee de la base. Sin busqueda va en la cache de 5 min (llave: categoria y
// si es el catalogo completo; la pagina se corta despues). Las busquedas ?q= van directo.
async function leerCatalogo(categorySlug: string, query: string, showFullCatalog: boolean) {
  const [category, categoryNavItems, totalProducts, totalCategories] = await Promise.all([
    categorySlug
      ? prisma.category.findUnique({
          where: { slug: categorySlug },
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            seoTitle: true,
          },
        })
      : Promise.resolve(null),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        products: {
          take: 1,
          orderBy: { createdAt: "desc" },
          select: {
            thumbnailUrl: true,
          },
        },
      },
    }),
    prisma.product.count({ where: { hiddenFromStore: false } }),
    prisma.category.count({ where: { isActive: true } }),
  ]);

  // El grid completo (pesado) solo se renderiza en búsquedas, categorías o la página /catalogo.
  // En el inicio basta con los destacados, evitando traer todo el catálogo y mejorando la carga.
  const showCatalogGrid = Boolean(category || query || showFullCatalog);

  const productsResult = await prisma.product.findMany({
    where: {
      // No mostrar en la tienda principal los productos marcados como ocultos.
      hiddenFromStore: false,
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" as const } },
              { code: { contains: query, mode: "insensitive" as const } },
              { description: { contains: query, mode: "insensitive" as const } },
              { category: { is: { name: { contains: query, mode: "insensitive" as const } } } },
            ],
          }
        : {}),
      ...(category ? { categoryId: category.id } : {}),
    },
    orderBy: { createdAt: "desc" },
    ...(showCatalogGrid ? {} : { take: 5 }),
    // Sin `images`: la cuadricula solo usa la miniatura (thumbnailUrl).
    include: {
      category: true,
      bundleComponents: COMBO_SAVINGS_COMPONENTS_SELECT,
    },
  });

  return { category, categoryNavItems, totalProducts, totalCategories, showCatalogGrid, productsResult };
}

const leerCatalogoEnCache = enCacheDeTienda(
  (categorySlug: string, showFullCatalog: boolean) => leerCatalogo(categorySlug, "", showFullCatalog),
  "tienda-catalogo",
);

export async function generateStorefrontMetadata({
  query = "",
  categorySlug,
  showFullCatalog = false,
  page = 1,
}: StorefrontCatalogProps): Promise<Metadata> {
  const [brandName, storefrontHeroDescription] = await Promise.all([
    getSystemBrandName(),
    getSystemStorefrontHeroDescription(),
  ]);
  const normalizedQuery = query.trim();
  const normalizedCategorySlug = categorySlug?.trim() ?? "";
  // Solo se guarda en cache la SEO de una categoria que existe (no la de cualquier slug de la URL).
  const { category, visibleCategoryProducts: categoryProducts } =
    normalizedCategorySlug && (await buscarCategoriaDeTienda({ slug: normalizedCategorySlug }))
      ? await leerCategoriaSeoEnCache(normalizedCategorySlug)
      : { category: null, visibleCategoryProducts: [] };

  // Categoria sin seoTitle o sin descripcion: se arman solos con el rango de precios actual
  // de la tienda (oferta vigente si la hay) de sus productos visibles.
  const categorySeoTitle = category?.seoTitle?.trim() ?? "";
  const writtenCategoryDescription = category?.seoDescription?.trim() || category?.description?.trim() || "";
  const categoryHasDescription = !isShortMetaDescription(writtenCategoryDescription);
  // Texto SEO fijo en el código (ej. /esmalteros): gana sobre lo escrito en /admin/categorias.
  const fixedSeo = category && !normalizedQuery ? getCategorySeoContent(category.slug) : null;
  const needsPriceRange = Boolean(
    category && !normalizedQuery && (fixedSeo?.titleWithPrice || !categorySeoTitle || !categoryHasDescription),
  );
  const currency = needsPriceRange ? await getSystemCurrency() : null;
  const visibleCategoryProducts = needsPriceRange ? categoryProducts : [];
  const now = new Date();
  const storePrices = visibleCategoryProducts
    .map((product) => getCurrentStorePrice(product, now))
    .filter((value) => value > 0);
  const toPriceLabel = (value: number) => (currency ? compactPriceLabel(formatMoney(String(value), currency)) : null);
  const minPriceLabel = storePrices.length > 0 ? toPriceLabel(Math.min(...storePrices)) : null;
  const maxPriceLabel = storePrices.length > 0 ? toPriceLabel(Math.max(...storePrices)) : null;

  const fixedMeta = fixedSeo && hasFixedSeoMeta(fixedSeo) ? fillCategorySeoPrice(fixedSeo, minPriceLabel) : null;
  // /catalogo sin búsqueda: título, descripción y canonical propios (no es una copia del inicio).
  const isFullCatalog = showFullCatalog && !normalizedQuery && !category;
  const title = fixedMeta
    ? { absolute: fixedMeta.title }
    : isFullCatalog
    ? { absolute: buildCatalogSeoTitle(brandName) }
    : normalizedQuery
    ? `Resultados para ${normalizedQuery}`
    : category
      ? categorySeoTitle || {
          absolute: buildCategorySeoTitle({ categoryName: category.name, minPriceLabel, brandName }),
        }
      : {
          absolute: buildHomeSeoTitle(brandName),
        };
  const description = fixedMeta
    ? fixedMeta.description
    : isFullCatalog
    ? CATALOG_SEO_DESCRIPTION
    : normalizedQuery
    ? `Explora en ${brandName} resultados para ${normalizedQuery} en sillas, estaciones y mobiliario profesional para salón y barbería.`
    : category
      ? metaDescriptionOrTemplate(
          writtenCategoryDescription ||
            buildCategorySeoDescription({
              categoryName: category.name,
              productCount: visibleCategoryProducts.length,
              minPriceLabel,
              maxPriceLabel,
            }),
          { name: category.name, priceLabel: minPriceLabel ? `Desde ${minPriceLabel}` : null },
        )
      : storefrontHeroDescription;
  // Las busquedas (?q=) no se indexan: canonical al inicio y noindex,follow (ver robots abajo).
  const canonical = normalizedQuery
    ? getSiteUrl("/")
    : category
      ? getSiteUrl(catalogCanonicalPath(page, `/${category.slug}`))
      : isFullCatalog
        ? getSiteUrl(catalogCanonicalPath(page))
        : getSiteUrl("/");
  const socialTitle =
    typeof title === "string" ? `${title} | ${brandName}` : title.absolute;
  const socialImagePath =
    category?.logoUrl?.trim() || category?.products[0]?.thumbnailUrl?.trim() || siteConfig.ogImagePath;
  // Foto de /uploads: copia liviana JPEG 1200x630 para WhatsApp/Facebook.
  const socialOgPath = ogImageUrl(socialImagePath, siteConfig.domain);
  const socialImage = socialOgPath
    ? getSiteUrl(socialOgPath)
    : socialImagePath.startsWith("http")
      ? socialImagePath
      : getSiteUrl(socialImagePath);
  const socialImageAlt = category ? `${category.name} | ${brandName}` : brandName;

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    // Next reemplaza todo el openGraph del layout: repetir tipo, marca e idioma para la vista previa.
    openGraph: {
      type: "website",
      siteName: brandName,
      locale: siteConfig.locale,
      title: socialTitle,
      description,
      url: canonical,
      images: [
        {
          url: socialImage,
          alt: socialImageAlt,
          ...(socialOgPath ? { width: OG_IMAGE_WIDTH, height: OG_IMAGE_HEIGHT } : {}),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [socialImage],
    },
    ...(normalizedQuery ||
    (category && !categoryIsIndexable({ isActive: category.isActive, activeProductCount: category._count.products }))
      ? {
          robots: {
            index: false,
            follow: true,
          },
        }
      : {}),
  };
}

export async function StorefrontCatalog({
  query = "",
  categorySlug,
  showFullCatalog = false,
  page = 1,
  basePath = "/",
}: StorefrontCatalogProps) {
  const normalizedQuery = query.trim();
  const normalizedCategorySlug = categorySlug?.trim() ?? "";
  const [
    { category, categoryNavItems, totalProducts, totalCategories, showCatalogGrid, productsResult },
    systemCurrency,
    brandName,
    whatsAppPhoneDisplay,
    storefrontLogoPath,
    storefrontHeroTitle,
    storefrontHeroDescription,
    storefrontPromoItems,
  ] = await Promise.all([
    normalizedQuery
      ? leerCatalogo(normalizedCategorySlug, normalizedQuery, showFullCatalog)
      : leerCatalogoEnCache(normalizedCategorySlug, showFullCatalog),
    getSystemCurrency(),
    getSystemBrandName(),
    getSystemWhatsAppPhoneDisplay(),
    getSystemStorefrontLogoPath(),
    getSystemStorefrontHeroTitle(),
    getSystemStorefrontHeroDescription(),
    getSystemStorefrontPromoItems(),
  ]);

  const products =
    category && !normalizedQuery
      ? [...productsResult].sort((left, right) => compareProductsByNaturalCode(left, right))
      : productsResult;

  // Una sola "hora actual" para toda la pagina (ofertas vigentes).
  const now = new Date();
  // Texto automatico de la categoria (el mismo de Google) para las que no tienen descripcion propia.
  const categoryStorePrices = products
    .map((product) => getCurrentStorePrice(product, now))
    .filter((value) => value > 0);
  const toCategoryPriceLabel = (value: number) => compactPriceLabel(formatMoney(String(value), systemCurrency));
  const autoCategoryDescription = category ? buildCategorySeoDescription({
    categoryName: category.name,
    productCount: products.length,
    minPriceLabel: categoryStorePrices.length > 0 ? toCategoryPriceLabel(Math.min(...categoryStorePrices)) : null,
    maxPriceLabel: categoryStorePrices.length > 0 ? toCategoryPriceLabel(Math.max(...categoryStorePrices)) : null,
  }) : "";
  const featuredProducts = products.slice(0, 5).map((product) => ({
    id: product.id,
    href: buildProductPath(product),
    name: product.name,
    thumbnailUrl: getPublicAssetUrl(product.thumbnailUrl),
    priceLabel: formatCatalogPrice(String(getCurrentStorePrice(product, now)), systemCurrency),
  }));

  // Paginado del catálogo: solo se renderiza y procesa la página visible.
  const totalPages = Math.max(1, Math.ceil(products.length / PRODUCTS_PER_PAGE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const pagedProducts = showCatalogGrid
    ? products.slice((currentPage - 1) * PRODUCTS_PER_PAGE, currentPage * PRODUCTS_PER_PAGE)
    : products;

  // Repetimos los mensajes hasta tener suficientes para llenar pantallas anchas,
  // y luego duplicamos ese bloque para el desplazamiento continuo sin huecos.
  const basePromoItems = storefrontPromoItems;
  const promoRepeat = basePromoItems.length > 0 ? Math.max(2, Math.ceil(14 / basePromoItems.length)) : 0;
  const promoGroup = Array.from({ length: promoRepeat }).flatMap(() => basePromoItems);
  const promoItems = [...promoGroup, ...promoGroup];
  // Velocidad constante: ~8 s por mensaje, sin importar cuantos se repitan.
  const promoDurationSeconds = Math.max(20, promoGroup.length * 8);

  const categoriesCarousel = categoryNavItems.map((item) => ({
    id: item.id,
    name: item.name,
    slug: item.slug,
    cover: getPublicAssetUrl(item.logoUrl || item.products[0]?.thumbnailUrl || "/file.svg"),
  }));

  const fixedSeo = category && !normalizedQuery ? getCategorySeoContent(category.slug) : null;
  const pageHeading = fixedSeo
    ? fixedSeo.h1
    : category
    ? category.name
    : storefrontHeroTitle;
  const pageIntro = category
    ? category.description?.trim() || autoCategoryDescription
    : storefrontHeroDescription;
  const collectionDescription = fixedSeo?.description
    ? fixedSeo.description
    : category
    ? category.description?.trim() || autoCategoryDescription
    : "Catálogo de sillas, estaciones y mobiliario profesional premium para salón de belleza, barbería y espacios de alto nivel.";
  const baseUrl = category ? `/${category.slug}` : basePath;
  // Los mensajes de WhatsApp dicen que vienen de magilus.com (y de que categoria o ficha).
  const storefrontWhatsAppHref = await buildStorefrontQuoteWhatsAppHref(brandName, category?.name);
  const productWhatsAppHrefById = new Map(
    showCatalogGrid
      ? await Promise.all(
          pagedProducts.map(async (product) => [
            product.id,
            await buildSystemWhatsAppHref(
              buildWhatsAppBuyMessage(brandName, product.name, product.code),
            ),
          ] as const),
        )
      : [],
  );

  // Construye el enlace de cada página conservando la categoría y la búsqueda actual.
  const paginationBase = category ? `/${category.slug}` : basePath;
  const buildPageHref = (targetPage: number) => {
    const searchParams = new URLSearchParams();
    if (normalizedQuery) {
      searchParams.set("q", normalizedQuery);
    }
    if (targetPage > 1) {
      searchParams.set("page", String(targetPage));
    }
    const queryString = searchParams.toString();
    return queryString ? `${paginationBase}?${queryString}` : paginationBase;
  };

  const storefrontSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        // Organization + FurnitureStore (LocalBusiness) con las sedes de fabrica de /cobertura.
        "@type": ["Organization", "FurnitureStore"],
        "@id": `${getSiteUrl("/")}#organization`,
        name: brandName,
        legalName: brandName,
        url: getSiteUrl("/"),
        logo: getSiteUrl(storefrontLogoPath),
        image: getSiteUrl(siteConfig.ogImagePath),
        description: `${brandName} ofrece mobiliario profesional para peluquería, barbería y salón de belleza.`,
        telephone: whatsAppPhoneDisplay,
        address: factoryPointPostalAddress(FACTORY_POINTS[0], siteConfig.country),
        // Mismo @id que el FurnitureStore de la página de cada sede (sede-page.tsx).
        location: FACTORY_POINTS.map((point) => ({
          "@type": "Place",
          "@id": `${getSiteUrl(point.path)}#sede`,
          url: getSiteUrl(point.path),
          name: `${brandName} - ${point.title}`,
          address: factoryPointPostalAddress(point, siteConfig.country),
        })),
        areaServed: siteConfig.country,
        sameAs: ["https://instagram.com/magilus.co", "https://tiktok.com/@magilusoficial"],
      },
      {
        "@type": "CollectionPage",
        "@id": `${getSiteUrl(baseUrl)}#catalog`,
        url: getSiteUrl(baseUrl),
        name: category ? `${category.name} | ${brandName}` : `Catálogo de ${brandName}`,
        description: collectionDescription,
        // Lista de productos de esta página, en el orden de la cuadrícula (solo en una categoría).
        ...(category && !normalizedQuery
          ? { mainEntity: buildProductItemList(getSiteUrl("/"), pagedProducts.map((product) => buildProductPath(product))) }
          : {}),
      },
      // Migas de pan solo en una categoría (no en inicio ni búsquedas).
      ...(category && !normalizedQuery
        ? [
            buildBreadcrumbList(getSiteUrl("/"), [
              { name: "Inicio", path: "/" },
              { name: category.name, path: `/${category.slug}` },
            ]),
          ]
        : []),
    ],
  };

  // Seccion "Busca tu categoria": arriba en el inicio y debajo de los
  // productos en una busqueda o en una categoria. Arriba se cargan de una vez
  // solo las que caben en la primera pantalla del celular (4: la fila de 3
  // columnas y una mas); las demas, y todas las de abajo, cargan al bajar.
  const categoriesSection = (eagerCount = 0) => (
    <div className="space-y-2">
      <div className="flex items-center justify-center gap-2 px-0.5 text-center">
        <span className="text-sm md:text-base">📱</span>
        <h2 className="text-sm font-normal tracking-tight text-foreground md:text-lg">
          Busca tu <strong className="font-semibold">categoría</strong>
        </h2>
      </div>
      <CategoriesCarousel categories={categoriesCarousel} eagerCount={eagerCount} />
      {category?.slug !== "mesa-manicura" ? <MesaManicuraLinea /> : null}
    </div>
  );

  return (
    <section className="app-page space-y-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(storefrontSchema) }}
      />

      {!normalizedQuery && !showFullCatalog ? (
        <div className="relative left-1/2 right-1/2 -mx-[50vw] w-screen">
          <Card className="relative overflow-hidden rounded-none border-0 bg-white p-0 shadow-[0_24px_60px_-42px_rgba(15,23,42,0.18)]">
            <div className="mx-auto max-w-6xl px-4 md:px-6">
              <div className="relative py-3 text-slate-900 md:py-4">
                <div className="grid items-center gap-2.5 md:grid-cols-[minmax(0,1.02fr)_minmax(300px,0.98fr)] md:gap-6">
                  <div className="space-y-2.5 text-center md:space-y-4 md:text-left">
                    <h1 className="mx-auto w-full max-w-none text-[1.18rem] font-semibold leading-[0.98] tracking-tight md:mx-0 md:max-w-xl md:text-[3rem] md:leading-[0.94]">
                      {pageHeading}
                    </h1>
                    {fixedSeo ? (
                      fixedSeo.paragraphs.map((paragraph, paragraphIndex) => (
                        <p
                          key={paragraphIndex}
                          className="mx-auto w-full max-w-none text-[13px] leading-[1.45] text-slate-600 md:mx-0 md:max-w-lg md:text-base md:leading-6"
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
                      ))
                    ) : (
                      <p className="mx-auto w-full max-w-none text-[13px] leading-[1.45] text-slate-600 md:mx-0 md:max-w-lg md:text-base md:leading-6">
                        {pageIntro}
                      </p>
                    )}
                    {!category || category.slug === "camilla" ? (
                      <p className="mx-auto w-full max-w-none text-[13px] leading-[1.45] text-slate-600 md:mx-0 md:max-w-lg md:text-base md:leading-6">
                        ¿Haces pestañas? Mira nuestras{" "}
                        <Link
                          href={LASH_CAMILLAS_PATH}
                          className="font-semibold text-[var(--primary-strong)] underline underline-offset-2"
                        >
                          {LASH_CAMILLAS_LINK_TEXT}
                        </Link>
                        .
                      </p>
                    ) : null}
                    {!category ? (
                      <p className="mx-auto w-full max-w-none text-[13px] leading-[1.45] text-slate-600 md:mx-0 md:max-w-lg md:text-base md:leading-6">
                        ¿Tienes salón de uñas? Mira nuestros{" "}
                        <Link
                          href={SPA_UNAS_PATH}
                          className="font-semibold text-[var(--primary-strong)] underline underline-offset-2"
                        >
                          {SPA_UNAS_LINK_TEXT}
                        </Link>{" "}
                        y las{" "}
                        <Link
                          href="/mesa-manicura"
                          className="font-semibold text-[var(--primary-strong)] underline underline-offset-2"
                        >
                          mesas de manicura
                        </Link>
                        .
                      </p>
                    ) : null}
                    {!category ? (
                      <p className="mx-auto w-full max-w-none text-[13px] leading-[1.45] text-slate-600 md:mx-0 md:max-w-lg md:text-base md:leading-6">
                        ¿Tienes barbería? Mira nuestros{" "}
                        <Link
                          href={BARBERIA_PATH}
                          className="font-semibold text-[var(--primary-strong)] underline underline-offset-2"
                        >
                          {BARBERIA_LINK_TEXT}
                        </Link>
                        .
                      </p>
                    ) : null}
                    {!category ? (
                      <p className="mx-auto w-full max-w-none text-[13px] leading-[1.45] text-slate-600 md:mx-0 md:max-w-lg md:text-base md:leading-6">
                        ¿Tienes spa o centro de estética? Mira nuestros{" "}
                        <Link
                          href={SPA_MASAJES_PATH}
                          className="font-semibold text-[var(--primary-strong)] underline underline-offset-2"
                        >
                          {SPA_MASAJES_LINK_TEXT}
                        </Link>
                        .
                      </p>
                    ) : null}
                    {!category ? (
                      <p className="mx-auto w-full max-w-none text-[13px] leading-[1.45] text-slate-600 md:mx-0 md:max-w-lg md:text-base md:leading-6">
                        ¿Tienes salón de belleza? Mira nuestros{" "}
                        <Link
                          href={SALON_BELLEZA_PATH}
                          className="font-semibold text-[var(--primary-strong)] underline underline-offset-2"
                        >
                          {SALON_BELLEZA_LINK_TEXT}
                        </Link>
                        .
                      </p>
                    ) : null}
                    {!category ? (
                      <p className="mx-auto w-full max-w-none text-[13px] leading-[1.45] text-slate-600 md:mx-0 md:max-w-lg md:text-base md:leading-6">
                        ¿Tienes peluquería? Mira nuestros{" "}
                        <Link
                          href={PELUQUERIA_PATH}
                          className="font-semibold text-[var(--primary-strong)] underline underline-offset-2"
                        >
                          {PELUQUERIA_LINK_TEXT}
                        </Link>
                        .
                      </p>
                    ) : null}
                    {!category ? (
                      <div className="hidden flex-wrap items-center gap-2 pt-0.5 text-xs text-slate-200 md:flex">
                      <Link
                        href={storefrontWhatsAppHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-2 rounded-full bg-[var(--primary)] px-3.5 text-[13px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--primary-strong)] active:translate-y-0 md:h-10 md:px-4.5"
                      >
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white">
                          <WhatsAppIcon className="h-3.5 w-3.5 fill-current text-[#25D366]" />
                        </span>
                        Cotiza por WhatsApp
                      </Link>
                      <Link
                        href="/catalogo"
                        className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--primary)]/30 bg-[var(--primary)]/5 px-3.5 text-[13px] font-semibold text-[var(--primary)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]/50 hover:bg-[var(--primary)]/10 active:translate-y-0 md:h-10 md:px-4.5"
                      >
                        <ShoppingCart className="h-4 w-4" />
                        Ver catálogo
                      </Link>
                      </div>
                    ) : null}
                  </div>

                  {!category ? (
                    <div className="grid min-w-0 gap-2 md:gap-2.5">
                    <FeaturedProductsCarousel products={featuredProducts} />
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-0.5 text-xs text-slate-200 md:hidden">
                      <Link
                        href={storefrontWhatsAppHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-2 rounded-full bg-[var(--primary)] px-3.5 text-[13px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--primary-strong)] active:translate-y-0"
                      >
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white">
                          <WhatsAppIcon className="h-3.5 w-3.5 fill-current text-[#25D366]" />
                        </span>
                        Cotiza por WhatsApp
                      </Link>
                      <Link
                        href="/catalogo"
                        className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--primary)]/30 bg-[var(--primary)]/5 px-3.5 text-[13px] font-semibold text-[var(--primary)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]/50 hover:bg-[var(--primary)]/10 active:translate-y-0"
                      >
                        <ShoppingCart className="h-4 w-4" />
                        Ver catálogo
                      </Link>
                    </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </Card>
        </div>
      ) : null}

      {!normalizedQuery ? (
        <div className="relative left-1/2 right-1/2 -mx-[50vw] w-screen">
          <div
            className="overflow-hidden rounded-none border-0"
            style={{
              backgroundImage:
                "linear-gradient(90deg, var(--primary-strong) 0%, var(--primary) 50%, var(--primary-strong) 100%)",
            }}
          >
            <div className="promo-marquee-track" style={{ animationDuration: `${promoDurationSeconds}s` }}>
              {promoItems.map((item, index) => (
                <div
                  key={`${item}-${index}`}
                  // Solo la primera copia se lee; las repetidas son de la animación (SEO y lectores de pantalla).
                  aria-hidden={index < basePromoItems.length ? undefined : true}
                  className="inline-flex h-9 items-center gap-2 border-r border-white/20 px-3 text-[11px] font-semibold text-white md:h-10 md:px-4 md:text-xs"
                >
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* En el inicio las categorias van arriba; en una busqueda o una
          categoria van debajo de los productos. */}
      {!category && !normalizedQuery ? categoriesSection(4) : null}

      {!showCatalogGrid ? null : products.length === 0 ? (
        <div className="space-y-6">
          <Card>
            <p className="text-sm text-muted-foreground">
              {normalizedQuery
                ? `No encontramos productos para “${normalizedQuery}”. Prueba con otra palabra o busca por categoría.`
                : "No hay productos publicados todavia."}
            </p>
          </Card>
          {normalizedQuery ? categoriesSection() : null}
        </div>
      ) : (
        <div className="space-y-3" id="catalogo">
          {false && !normalizedQuery && !category ? (
            <div className="rounded-2xl border border-[var(--line)] bg-card px-4 py-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
                Mobiliario profesional premium
              </p>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-foreground md:text-2xl">
                Mobiliario profesional para peluquería, barbería y salón de belleza
              </h2>
              <p className="mt-2 max-w-4xl text-sm leading-6 text-muted-foreground">
                {`En ${brandName} encuentras sillas, estaciones y mobiliario profesional para equipar tu negocio con imagen, funcionalidad y respaldo.`}
              </p>
            </div>
          ) : null}

          {normalizedQuery ? (
            <div className="flex items-center justify-center gap-2 px-0.5 text-center">
              <span className="text-sm md:text-base">🔎</span>
              <h2 className="text-sm font-normal tracking-tight text-foreground md:text-lg">
                Resultados para <strong className="font-semibold">“{normalizedQuery}”</strong>
                <span className="ml-1 text-muted-foreground">({products.length})</span>
              </h2>
            </div>
          ) : !category ? (
            <div className="flex items-center justify-center gap-2 px-0.5 text-center">
              <span className="text-sm md:text-base">🛍️</span>
              {/* Solo sale en /catalogo: es su único H1. */}
              <h1 className="text-sm font-normal tracking-tight text-foreground md:text-lg">{CATALOG_H1}</h1>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
            {pagedProducts.map((product, index) => {
              const activePromo = getActivePromo(product, now);
              const retailPrice = getCurrentStorePrice(product, now);
              const comboSavings = comboSavingsFromProduct(product, now);
              const productHref = buildProductPath(product);
              const whatsAppHref = productWhatsAppHrefById.get(product.id) ?? storefrontWhatsAppHref;
              const hydraulic = hasHydraulicSystem({
                name: product.name,
                description: product.description,
                categoryName: product.category?.name,
              });

              return (
                <Card
                  key={product.id}
                  className="flex h-full flex-col overflow-hidden rounded-xl p-0 transition duration-300 hover:translate-y-[-3px] hover:shadow-[0_22px_40px_-30px_rgba(15,23,42,0.55)]"
                >
                  <Link href={productHref} className="group flex flex-1 flex-col">
                    <div className="relative">
                      <img
                        src={imageVariantUrl(getPublicAssetUrl(product.thumbnailUrl), "thumb")}
                        alt={fixedSeo ? `${product.name} – ${fixedSeo.altSuffix}` : product.name}
                        className="h-40 w-full bg-card object-contain p-2 transition duration-500 group-hover:scale-[1.02] md:h-52"
                        // La primera fila se ve al abrir; el resto carga al bajar.
                        loading={index < 4 ? "eager" : "lazy"}
                        // Las 2 primeras son las que se ven en el celular: que bajen primero (LCP).
                        fetchPriority={index < 2 ? "high" : "auto"}
                        decoding="async"
                      />
                      <span className="absolute left-2 top-2 rounded-full border border-white/20 bg-slate-900/85 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                        {product.code?.trim() || "SKU"}
                      </span>
                      <div className="pointer-events-none absolute right-2 top-2 flex flex-col items-end gap-1">
                        <GuaranteeBadge hydraulic={hydraulic} className="h-11 w-11 text-slate-900 md:h-12 md:w-12" />
                        {hydraulic ? (
                          <span
                            aria-hidden="true"
                            className="whitespace-nowrap rounded-full bg-slate-900/85 px-2 py-0.5 text-[10px] font-semibold text-white"
                          >
                            +5 años hidráulico
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col space-y-1.5 px-3 pb-1 pt-2.5">
                      <p className="line-clamp-1 text-xs font-medium text-muted-foreground">
                        {product.category?.name ?? "Sin categoría"}
                      </p>
                      <h3 className="min-h-[2rem] text-[13px] font-semibold leading-4 normal-case tracking-normal text-foreground">
                        {product.name}
                      </h3>
                      <div className="flex items-start justify-between gap-2 pt-0">
                        <div className="space-y-0.5">
                          <p className="text-xl font-bold tracking-tight text-foreground">
                            {formatCatalogPrice(String(retailPrice), systemCurrency)}
                          </p>
                          {activePromo ? (
                            <p
                              className="flex flex-wrap items-center gap-1 text-[12px] font-medium text-muted-foreground"
                              title={promoInfoText(activePromo, (value) => formatCatalogPrice(String(value), systemCurrency))}
                            >
                              <span className="line-through">
                                {formatCatalogPrice(String(activePromo.normalPrice), systemCurrency)}
                              </span>
                              <span className="rounded bg-red-100 px-1 text-[10px] font-semibold text-red-600">
                                {formatCatalogPrice(String(activePromo.off), systemCurrency)} OFF
                              </span>
                            </p>
                          ) : null}
                          {comboSavings != null ? (
                            <p className="text-[11px] font-semibold leading-4 text-red-600">
                              Ahorras {formatCatalogPrice(String(comboSavings), systemCurrency)} frente a comprar por
                              separado
                            </p>
                          ) : null}
                        </div>
                        <p className="text-right text-[9px] font-semibold leading-3 text-muted-foreground">
                          Pago
                          <br />
                          {/* Mismo texto que el cuadro "Pago" de la ficha; espacios duros para que "50 % y 50 %" no se parta */}
                          {isReadyMadeHardware({ categoryName: product.category?.name })
                            ? HARDWARE_PAYMENT_LABEL
                            : isCamillasCombo(product)
                              ? "50/50 o contraentrega"
                              : "50\u00a0%\u00a0y\u00a050\u00a0%"}
                        </p>
                      </div>
                    </div>
                  </Link>

                  <div className="grid grid-cols-1 gap-1.5 px-3 pb-3 pt-0.5">
                    <Link
                      href={whatsAppHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 text-center text-xs font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-700 active:translate-y-0 active:scale-[0.98]"
                    >
                      Comprar por
                      <WhatsAppIcon className="h-4 w-4 fill-current" />
                    </Link>
                    <Link
                      href={productHref}
                      className="cta-float cta-float-delay inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[var(--primary)] px-2.5 text-xs font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--primary-strong)] active:translate-y-0 active:scale-[0.98]"
                    >
                      Comprar
                      <ShoppingCart className="h-4 w-4" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
          <CatalogPagination
            currentPage={currentPage}
            totalPages={totalPages}
            buildHref={buildPageHref}
          />
          {fixedSeo?.secciones?.map((seccion) => (
            <div key={seccion.titulo} className="max-w-3xl space-y-2">
              <h2 className="text-[22px] font-extrabold tracking-tight text-foreground lg:text-[26px]">
                {seccion.titulo}
              </h2>
              {seccion.parrafos.map((paragraph, paragraphIndex) => (
                <p key={paragraphIndex} className="text-[13px] leading-[1.45] text-slate-600 md:text-base md:leading-6">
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
          ))}
          {fixedSeo?.faq ? (
            <div>
              <h2 className="mb-3.5 text-[22px] font-extrabold tracking-tight text-foreground lg:text-[26px]">
                Preguntas frecuentes
              </h2>
              <ProductFaq items={fixedSeo.faq} />
              {fixedSeo.faqJsonLd ? (
                <script
                  type="application/ld+json"
                  dangerouslySetInnerHTML={{ __html: JSON.stringify(categoryFaqJsonLd(fixedSeo.faq)) }}
                />
              ) : null}
            </div>
          ) : null}
          {!normalizedQuery && category && NAIL_SALON_CATEGORY_SLUGS.includes(category.slug) ? (
            <NailSalonLinks currentSlug={category.slug} />
          ) : null}
          {category || normalizedQuery ? categoriesSection() : null}
          {!normalizedQuery && category && !fixedSeo ? (
            <div className="rounded-2xl border border-[var(--line)] bg-card px-4 py-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
                {category.name}
              </p>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-foreground md:text-2xl">
                {category.seoTitle?.trim() || `${category.name} en ${brandName}: fábrica en Cali y Bogotá`}
              </h2>
              <p className="mt-2 max-w-4xl text-sm leading-6 text-muted-foreground">
                {category.description?.trim() || autoCategoryDescription}
              </p>
            </div>
          ) : null}
        </div>
      )}

      {!normalizedQuery && !category ? (
        <div className="relative left-1/2 right-1/2 -mx-[50vw] w-screen bg-muted py-6">
          <div className="mx-auto max-w-6xl px-4 md:px-6">
            <div className="grid grid-cols-3 gap-4 text-center md:grid-cols-3">
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--primary)]/10">
                  <Star className="h-5 w-5 text-[var(--primary-strong)]" />
                </div>
                <p className="text-lg font-bold text-foreground">500+</p>
                <p className="text-xs text-muted-foreground">Salones equipados</p>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--primary)]/10">
                  <Truck className="h-5 w-5 text-[var(--primary-strong)]" />
                </div>
                <p className="text-lg font-bold text-foreground">Todo Colombia</p>
                <p className="text-xs text-muted-foreground">Envío a tu ciudad</p>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--primary)]/10">
                  <Shield className="h-5 w-5 text-[var(--primary-strong)]" />
                </div>
                <p className="text-lg font-bold text-foreground">Garantía</p>
                <p className="text-xs text-muted-foreground">Respaldo postventa</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* En una categoria la burbuja dice de cual viene el cliente; globals.css esconde la general del layout. */}
      {category ? (
        <div data-category-whatsapp="" className="contents">
          <FloatingWhatsAppButton href={storefrontWhatsAppHref} />
        </div>
      ) : null}
    </section>
  );
}
