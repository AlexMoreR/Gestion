import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { HomeHeroCarousel } from "@/components/store/home-hero-carousel";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HOME_HERO_SUBTITLE } from "@/lib/home-category-links";
import { imageVariantUrl } from "@/lib/image-variants";
import { cn } from "@/lib/utils";

type HomeHeroProps = {
  heading: string;
  whatsAppHref: string;
  categoryCards: { question: string; href: string; text: string; cover: string | null }[];
  // "intro": carrusel de salones con titulo + WhatsApp encima. "negocios": tarjetas por tipo de negocio.
  part: "intro" | "negocios";
};

// Inicio (orden de Alexander, 20-dic-2026): "intro" (carrusel de salones con H1, subtítulo y WhatsApp encima), barra
// morada, combos más pedidos, "negocios" ("¿Qué tipo de negocio tienes?") y al final "Busca tu categoría".
// Los enlaces de las tarjetas son los mismos de antes (SEO).
export function HomeHero({ heading, whatsAppHref, categoryCards, part }: HomeHeroProps) {
  if (part === "intro") {
    return (
      // -mt: pegado a la barra de arriba (el main tiene pt-3 / md:pt-4).
      <div className="relative left-1/2 right-1/2 -mx-[50vw] -mt-3 w-screen md:-mt-4">
        <HomeHeroCarousel>
          <div className="mx-auto max-w-3xl space-y-3 px-4 pb-6 text-center text-white md:space-y-4 md:pb-10">
            <h1 className="text-[1.7rem] font-bold leading-[1.15] tracking-tight [text-wrap:balance] drop-shadow-md md:text-[3rem] md:leading-[1.02]">
              {heading}
            </h1>
            <p className="text-sm leading-[1.45] text-white/90 md:text-base">{HOME_HERO_SUBTITLE}</p>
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
            <p className="text-[11.5px] text-amber-300 md:text-sm">
              <strong>5%</strong> de descuento extra si armas tu salón <strong>completo</strong>
            </p>
          </div>
        </HomeHeroCarousel>
      </div>
    );
  }

  return (
    <div className="relative left-1/2 right-1/2 -mx-[50vw] w-screen">
      <Card className="relative w-full min-w-0 overflow-hidden rounded-none border-0 bg-white p-0 shadow-[0_24px_60px_-42px_rgba(15,23,42,0.18)]">
        <div className="mx-auto w-full min-w-0 max-w-6xl px-4 md:px-6">
          <div className="relative py-4 text-slate-900 md:py-8">
            <nav aria-label="Muebles por tipo de negocio">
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
          </div>
        </div>
      </Card>
    </div>
  );
}
