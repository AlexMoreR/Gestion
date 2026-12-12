import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { FeaturedProductsCarousel } from "@/components/store/featured-products-carousel";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HOME_HERO_SUBTITLE } from "@/lib/home-category-links";
import { imageVariantUrl } from "@/lib/image-variants";
import { cn } from "@/lib/utils";

type HomeHeroProps = {
  heading: string;
  whatsAppHref: string;
  heroProduct: { href: string; name: string; imageUrl: string } | null;
  categoryCards: { question: string; href: string; text: string; cover: string | null }[];
  featuredProducts: React.ComponentProps<typeof FeaturedProductsCarousel>["products"];
  // "intro": titulo + WhatsApp (arriba). "negocios": destacados + tarjetas por tipo de negocio (debajo de la grilla de categorias).
  part: "intro" | "negocios";
};

// Inicio en dos partes (orden de Alexander, 12-dic-2026): "intro" (H1, subtítulo, WhatsApp) va arriba; luego la
// barra morada y la grilla "Busca tu categoría"; después "negocios" (destacados + "¿Qué tipo de negocio tienes?").
// Los enlaces de las tarjetas son los mismos de antes (SEO).
export function HomeHero({ heading, whatsAppHref, categoryCards, featuredProducts, part }: HomeHeroProps) {
  return (
    <div className="relative left-1/2 right-1/2 -mx-[50vw] w-screen">
      <Card className="relative w-full min-w-0 overflow-hidden rounded-none border-0 bg-white p-0 shadow-[0_24px_60px_-42px_rgba(15,23,42,0.18)]">
        <div className="mx-auto w-full min-w-0 max-w-6xl px-4 md:px-6">
          <div className="relative py-4 text-slate-900 md:py-8">
            {part === "intro" ? (
            <div className="grid grid-cols-1 gap-4">
              <div className="min-w-0 space-y-3 text-center md:space-y-4">
                <h1 className="mx-auto w-full max-w-none text-[1.6rem] font-semibold leading-[1.05] tracking-tight md:max-w-3xl md:text-[3rem] md:leading-[0.94]">
                  {heading}
                </h1>
                <p className="mx-auto w-full max-w-none text-sm leading-[1.45] text-slate-600 md:max-w-xl md:text-base md:leading-6">
                  {HOME_HERO_SUBTITLE}
                </p>
                <div className="flex flex-col items-center gap-1 pt-1 sm:flex-row sm:justify-center md:gap-3">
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
                </div>
                <p className="text-xs font-medium text-[var(--primary-strong)] md:text-sm">
                  5% de descuento extra si armas tu salón completo
                </p>
              </div>
            </div>
            ) : (
            <>
            <div className="mx-auto max-w-3xl">
              <FeaturedProductsCarousel products={featuredProducts} />
            </div>

            <nav aria-label="Muebles por tipo de negocio" className="mt-6 md:mt-10">
              <h2 className="mb-3 text-center text-lg font-semibold text-slate-900 md:text-xl">¿Qué tipo de negocio tienes?</h2>
              <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3">
                {categoryCards.map((card) => (
                  <li
                    key={card.href}
                    className="relative overflow-hidden rounded-xl border border-[var(--line)] bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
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
                {/* Cierra la cuadrícula (7 categorías + esta = filas completas en celular y computador). */}
                <li className="relative overflow-hidden rounded-xl border border-[var(--line)] bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex aspect-[3/2] w-full items-center justify-center bg-[var(--primary-soft,#f5f1fa)]">
                    <ShoppingCart className="h-10 w-10 text-[var(--primary-strong)]" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5 px-2 py-2.5 md:p-3">
                    <p className="truncate whitespace-nowrap text-[11px] tracking-tight text-muted-foreground md:text-sm">¿Buscas algo más?</p>
                    <Link
                      href="/catalogo"
                      className="text-sm font-semibold leading-tight text-[var(--primary-strong)] after:absolute after:inset-0 md:text-base"
                    >
                      todo el catálogo
                    </Link>
                  </div>
                </li>
              </ul>
            </nav>
            </>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
