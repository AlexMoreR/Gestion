"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";
import { Button } from "../ui/button";
import { imageVariantUrl } from "@/lib/image-variants";

type FeaturedProductItem = {
  id: string;
  href: string;
  name: string;
  thumbnailUrl: string;
  priceLabel: string;
};

type FeaturedProductsCarouselProps = {
  products: FeaturedProductItem[];
  // La primera foto carga de una vez solo si el destacado se ve al abrir (sin foto de producto arriba).
  eagerFirst?: boolean;
};

// Foto arriba sobre fondo claro, nombre completo (sin cortar) y precio debajo. Todas las tarjetas
// van en una sola fila flex, así que miden lo mismo y la caja no salta al pasar de una a otra.
export function FeaturedProductsCarousel({ products, eagerFirst = false }: FeaturedProductsCarouselProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const touchStartX = React.useRef<number | null>(null);
  const touchDeltaX = React.useRef(0);
  const isSwiping = React.useRef(false);

  React.useEffect(() => {
    if (products.length < 2) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % products.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [products.length]);

  if (products.length === 0) {
    return null;
  }

  const goTo = (index: number) => {
    setActiveIndex(index);
  };

  const goPrev = () => {
    setActiveIndex((current) => (current - 1 + products.length) % products.length);
  };

  const goNext = () => {
    setActiveIndex((current) => (current + 1) % products.length);
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
    touchDeltaX.current = 0;
    isSwiping.current = false;
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) {
      return;
    }

    touchDeltaX.current = (event.touches[0]?.clientX ?? 0) - touchStartX.current;

    if (Math.abs(touchDeltaX.current) > 10) {
      isSwiping.current = true;
    }
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null) {
      return;
    }

    if (touchDeltaX.current <= -40) {
      goNext();
    } else if (touchDeltaX.current >= 40) {
      goPrev();
    }

    touchStartX.current = null;
    touchDeltaX.current = 0;
    window.setTimeout(() => {
      isSwiping.current = false;
    }, 0);
  };

  const handleSlideClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isSwiping.current) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div className="relative min-w-0">
      <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-card shadow-sm">
        <div
          className="flex w-full touch-pan-y transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
        >
          {products.map((product, index) => {
            const eager = eagerFirst && index === 0;
            return (
              <Link
                key={product.id}
                href={product.href}
                className="group flex w-full shrink-0 basis-full flex-col"
                onClick={handleSlideClick}
              >
                <div className="relative aspect-[16/10] bg-[radial-gradient(circle_at_50%_40%,#ffffff_0%,#f5f1fa_55%,#ebe4f3_100%)]">
                  <img
                    src={imageVariantUrl(product.thumbnailUrl, "thumb")}
                    alt={product.name}
                    width={320}
                    height={200}
                    loading={eager ? "eager" : "lazy"}
                    fetchPriority={eager ? "high" : "auto"}
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-contain p-4 drop-shadow-[0_14px_18px_rgba(15,23,42,0.18)] transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-1 px-4 pt-3 pb-8 text-left">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">Destacada</p>
                  <p className="break-words text-base font-semibold leading-snug text-foreground md:text-lg">{product.name}</p>
                  <p className="text-base font-semibold tabular-nums text-foreground">
                    {product.priceLabel}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">Garantía 1 año</span>
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {products.length > 1 ? (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-[16/10] items-center justify-between px-2">
            <Button
              type="button"
              onClick={goPrev}
              className="pointer-events-auto relative inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[rgba(24,8,44,0.42)] text-white/84 backdrop-blur-md transition duration-200 after:absolute after:-inset-2 hover:border-white/16 hover:bg-[rgba(16,5,31,0.58)] md:h-9 md:w-9 md:after:-inset-1"
              aria-label="Producto destacado anterior"
            >
              <ChevronLeft className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              onClick={goNext}
              className="pointer-events-auto relative inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[rgba(24,8,44,0.42)] text-white/84 backdrop-blur-md transition duration-200 after:absolute after:-inset-2 hover:border-white/16 hover:bg-[rgba(16,5,31,0.58)] md:h-9 md:w-9 md:after:-inset-1"
              aria-label="Siguiente producto destacado"
            >
              <ChevronRight className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
            </Button>
          </div>

          {/* Cada punto es un boton de 24x24 (minimo tactil) con la pastilla adentro, del mismo tamaño que antes. */}
          <div className="absolute bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-1 md:gap-1.5">
            {products.map((product, index) => (
              <button
                key={product.id}
                type="button"
                onClick={() => goTo(index)}
                className="group/dot inline-flex h-6 min-w-6 items-center justify-center"
                aria-label={`Ver producto destacado ${index + 1} de ${products.length}`}
                aria-current={index === activeIndex ? "true" : undefined}
              >
                <span
                  aria-hidden="true"
                  className={`block h-2 rounded-full border border-transparent bg-clip-padding px-2.5 transition-all ${
                    index === activeIndex
                      ? "w-5 bg-[var(--primary)] md:w-6"
                      : "w-1.5 bg-[var(--primary)]/25 group-hover/dot:bg-[var(--primary)]/50 md:w-2"
                  }`}
                />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
