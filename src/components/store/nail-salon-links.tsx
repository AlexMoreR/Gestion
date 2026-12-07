import Link from "next/link";
import { GUIA_SALON_UNAS_PATH } from "@/lib/guia-salon-unas";

// Categorías de uñas que se enlazan entre sí (SEO). Una categoría nueva de uñas se suma solo aquí.
export const NAIL_SALON_LINKS = [
  { slug: "tarimas-pedicure", text: "tarima para pedicure" },
  { slug: "esmalteros", text: "esmalteros de madera" },
  { slug: "mesa-manicura", text: "mesa de manicura" },
  { slug: "butacos-mani-y-pedy", text: "butacos para manicure y pedicure" },
] as const;

export const NAIL_SALON_CATEGORY_SLUGS: readonly string[] = NAIL_SALON_LINKS.map((link) => link.slug);

// Fichas que muestran el bloque (slug guardado, igual que en product-seo-content.ts); todas son mesas de manicura.
export const NAIL_SALON_PRODUCT_SLUGS: readonly string[] = ["mesa-manicura-mmv10", "mesa-manicura-mmv004"];

/** Enlaces del bloque sin la página actual (`currentSlug` = slug de la categoría en la que se está). */
export function nailSalonLinksFor(currentSlug?: string) {
  return NAIL_SALON_LINKS.filter((link) => link.slug !== currentSlug);
}

export function NailSalonLinks({ currentSlug, className }: { currentSlug?: string; className?: string }) {
  return (
    <nav aria-labelledby="completa-salon-unas" className={className}>
      <h2
        id="completa-salon-unas"
        className="mb-3.5 text-[22px] font-extrabold tracking-tight text-foreground lg:text-[26px]"
      >
        Completa tu salón de uñas
      </h2>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm md:text-base">
        {nailSalonLinksFor(currentSlug).map((link) => (
          <li key={link.slug}>
            <Link
              href={`/${link.slug}`}
              className="font-semibold text-[var(--primary-strong)] underline underline-offset-2"
            >
              {link.text}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted-foreground md:text-base">
        Si estás empezando, mira{" "}
        <Link
          href={GUIA_SALON_UNAS_PATH}
          className="font-semibold text-[var(--primary-strong)] underline underline-offset-2"
        >
          cómo montar un salón de uñas
        </Link>
        .
      </p>
    </nav>
  );
}
