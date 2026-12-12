import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { FeaturedProductsCarousel } from "@/components/store/featured-products-carousel";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HOME_HERO_SUBTITLE } from "@/lib/home-category-links";
import { imageVariantSrcSet, imageVariantUrl } from "@/lib/image-variants";
import { cn } from "@/lib/utils";

type HomeHeroProps = {
  heading: string;
  whatsAppHref: string;
  heroProduct: { href: string; name: string; imageUrl: string } | null;
  categoryCards: { question: string; href: string; text: string; cover: string | null }[];
  featuredProducts: React.ComponentProps<typeof FeaturedProductsCarousel>["products"];
};

// Arriba del inicio: H1 (de Configuración), subtítulo, un botón principal de WhatsApp, la portada de un
// producto del catálogo (solo fotos de marketing, sin clientas) y las tarjetas por tipo de negocio.
// Los enlaces de las tarjetas son los mismos de antes (SEO).
export function HomeHero({ heading, whatsAppHref, heroProduct, categoryCards, featuredProducts }: HomeHeroProps) {
  return (
    <div className="relative left-1/2 right-1/2 -mx-[50vw] w-screen">
      <Card className="relative w-full min-w-0 overflow-hidden rounded-none border-0 bg-white p-0 shadow-[0_24px_60px_-42px_rgba(15,23,42,0.18)]">
        <div className="mx-auto w-full min-w-0 max-w-6xl px-4 md:px-6">
          <div className="relative py-4 text-slate-900 md:py-8">
            <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-[minmax(0,1.02fr)_minmax(300px,0.98fr)] md:gap-8">
              <div className="min-w-0 space-y-3 text-center md:space-y-4 md:text-left">
                <h1 className="mx-auto w-full max-w-none text-[1.6rem] font-semibold leading-[1.05] tracking-tight md:mx-0 md:max-w-xl md:text-[3rem] md:leading-[0.94]">
                  {heading}
                </h1>
                <p className="mx-auto w-full max-w-none text-sm leading-[1.45] text-slate-600 md:mx-0 md:max-w-lg md:text-base md:leading-6">
                  {HOME_HERO_SUBTITLE}
                </p>
                <div className="flex flex-col items-center gap-1 pt-1 sm:flex-row md:justify-start md:gap-3">
                  <Link
                    href={whatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "h-12 w-full max-w-sm gap-2 rounded-full bg-green-700 px-6 text-base font-semibold text-white shadow-[0_10px_24px_-12px_rgba(21,128,61,0.9)] hover:bg-green-800 sm:w-auto",
                    )}
                  >
                    <WhatsAppIcon className="h-5 w-5 shrink-0 fill-current" />
                    Cotiza por WhatsApp
                  </Link>
                  <Link
                    href="/catalogo"
                    className={cn(buttonVariants({ variant: "link", size: "lg" }), "h-11 px-3 font-semibold text-[var(--primary-strong)]")}
                  >
                    <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                    Ver catálogo
                  </Link>
                </div>
              </div>

              {heroProduct ? (
                // Foto completa (sin recortar el producto) sobre fondo claro; abre la ficha.
                <Link
                  href={heroProduct.href}
                  className="block min-w-0 overflow-hidden rounded-2xl bg-slate-50 shadow-[0_24px_50px_-30px_rgba(15,23,42,0.55)]"
                >
                  <img
                    src={imageVariantUrl(heroProduct.imageUrl, "large")}
                    srcSet={imageVariantSrcSet(heroProduct.imageUrl)}
                    sizes="(min-width: 768px) 520px, 100vw"
                    width={960}
                    height={640}
                    alt={heroProduct.name}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    className="aspect-[3/2] h-auto w-full object-contain"
                  />
                </Link>
              ) : (
                // Si ningún producto tiene foto, el destacado ocupa su lugar.
                <FeaturedProductsCarousel products={featuredProducts} eagerFirst />
              )}
            </div>

            <nav aria-label="Muebles por tipo de negocio" className="mt-6 md:mt-10">
              <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3">
                {categoryCards.map((card) => (
                  <li
                    key={card.href}
                    className="relative self-start overflow-hidden rounded-xl border border-[var(--line)] bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    {card.cover ? (
                      <img
                        src={imageVariantUrl(card.cover, "thumb")}
                        alt=""
                        width={240}
                        height={160}
                        loading="lazy"
                        decoding="async"
                        className="aspect-[3/2] h-auto w-full object-cover"
                      />
                    ) : null}
                    <div className="space-y-0.5 px-2 py-2.5 md:p-3">
                      <p className="truncate whitespace-nowrap text-[11px] tracking-tight text-muted-foreground md:text-sm">{card.question}</p>
                      {/* Toda la tarjeta se toca (after:inset-0), pero el texto del enlace es solo el de antes. */}
                      <Link
                        href={card.href}
                        className="text-sm font-semibold leading-tight text-[var(--primary-strong)] after:absolute after:inset-0 md:text-base"
                      >
                        {card.text}
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </nav>

            {heroProduct ? (
              <div className="mx-auto mt-6 max-w-3xl md:mt-10">
                <FeaturedProductsCarousel products={featuredProducts} />
              </div>
            ) : null}
          </div>
        </div>
      </Card>
    </div>
  );
}
