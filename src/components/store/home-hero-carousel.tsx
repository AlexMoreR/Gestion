"use client";

import { useEffect, useRef, useState } from "react";

export type HomeHeroPhoto = { src: string; alt: string; city: string };

// Fotos de salones que equipó Magilus (carpeta de Drive «mobiliario entregado», elegidas por Alexander, 20-dic-2026).
export const HOME_HERO_PHOTOS: HomeHeroPhoto[] = [
  { src: "/inicio/salon-cali-pedicure.webp", alt: "Salón en Cali con tronos de pedicure, silla de barbería y lavacabezas", city: "Cali" },
  { src: "/inicio/spa-unas-medellin.webp", alt: "Spa de uñas con mesas de manicura y sillas rosadas en Medellín", city: "Medellín" },
  { src: "/inicio/spa-unas-armenia.webp", alt: "Spa de uñas con sillas pedicure negras en Armenia", city: "Armenia" },
  { src: "/inicio/tocadores-medellin.webp", alt: "Tocadores con luces y sillas blancas en Medellín", city: "Medellín" },
  { src: "/inicio/barberia-cali.webp", alt: "Silla de barbería y recepción capitoneada en Cali", city: "Cali" },
];

// Pasa sola cada 4,5 s; se desliza con el dedo; deja de pasar sola al tocarla o si el celular pide menos movimiento.
export function HomeHeroCarousel({ children }: { children: React.ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  const goTo = (index: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
  };

  useEffect(() => {
    const el = track.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % HOME_HERO_PHOTOS.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    }, 4500);
    const stop = () => window.clearInterval(timer);
    el.addEventListener("pointerdown", stop, { once: true });
    return () => {
      stop();
      el.removeEventListener("pointerdown", stop);
    };
  }, []);

  return (
    <div className="relative flex min-h-[540px] flex-col justify-end overflow-hidden md:min-h-[560px]">
      <div
        ref={track}
        onScroll={(event) => {
          const el = event.currentTarget;
          setCurrent(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {HOME_HERO_PHOTOS.map((photo, index) => (
          <div key={photo.src} className="relative h-full w-full shrink-0 snap-start">
            <img
              src={photo.src}
              alt={photo.alt}
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
              decoding="async"
              className="h-full w-full object-cover object-[38%_30%]"
            />
            <span className="absolute left-3 top-3 rounded-full bg-slate-900/70 px-2.5 py-1.5 text-xs text-white">
              Salón equipado en {photo.city}
            </span>
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent from-30% via-[rgba(20,6,32,0.55)] via-55% to-[rgba(20,6,32,0.92)]" />
      <div className="absolute right-3 top-4 z-10 flex gap-1.5">
        {HOME_HERO_PHOTOS.map((photo, index) => (
          <button
            key={photo.src}
            type="button"
            aria-label={`Foto ${index + 1}`}
            onClick={() => goTo(index)}
            className={`relative h-2 rounded-full transition-all after:absolute after:-inset-2 ${index === current ? "w-5 bg-white" : "w-2 bg-white/55"}`}
          />
        ))}
      </div>
      <div className="pointer-events-none relative z-10 [&_a]:pointer-events-auto">{children}</div>
    </div>
  );
}
