import type { Metadata } from "next";
import Link from "next/link";
import { FloatingWhatsAppButton } from "@/components/store/floating-whatsapp-button";
import { ProductFaq } from "@/components/store/product-faq";
import type { CategorySeoSegment } from "@/lib/category-seo-content";
import { GUIA_SILLA_HIDRAULICA as guia, SILLAS_HIDRAULICAS_CATEGORY_SLUG, sillaFichaLinks } from "@/lib/guia-silla-hidraulica";
import { prisma } from "@/lib/prisma";
import { buildBreadcrumbList } from "@/lib/seo-metadata";
import { getSiteUrl, siteConfig } from "@/lib/site";
import { enCacheDeTienda } from "@/lib/storefront-cache";
import { buildStorefrontQuoteWhatsAppHref, getSystemBrandName } from "@/lib/system-settings";

// Guía SEO con texto fijo en guia-silla-hidraulica.ts. Se arma en cada visita (como la guía de camillas) para no
// leer la base al compilar. Las fichas salen de la base: así cada enlace usa el slug real y nunca da 404.
export const dynamic = "force-dynamic";

const leerFichasSilla = enCacheDeTienda(async () => {
  const products = await prisma.product.findMany({
    where: { hiddenFromStore: false, category: { is: { isActive: true, slug: SILLAS_HIDRAULICAS_CATEGORY_SLUG } } },
    select: { id: true, slug: true, name: true, code: true, category: { select: { slug: true } } },
  });
  return sillaFichaLinks(products);
}, "tienda-guia-silla-hidraulica");

export async function generateMetadata(): Promise<Metadata> {
  const brandName = await getSystemBrandName();
  const canonical = getSiteUrl(guia.path);
  return {
    title: { absolute: guia.title },
    description: guia.description,
    alternates: { canonical },
    // Next reemplaza todo el openGraph del layout: repetir marca e idioma.
    openGraph: {
      type: "article",
      siteName: brandName,
      locale: siteConfig.locale,
      title: guia.title,
      description: guia.description,
      url: canonical,
    },
    twitter: { card: "summary_large_image", title: guia.title, description: guia.description },
  };
}

const linkClass = "font-semibold text-[var(--primary-strong)] underline underline-offset-2";

function Paragraph({ segments }: { segments: CategorySeoSegment[] }) {
  return (
    <p className="text-[13px] leading-[1.45] text-muted-foreground md:text-base md:leading-6">
      {segments.map((segment, index) =>
        typeof segment === "string" ? (
          segment
        ) : (
          <Link key={index} href={segment.href} className={linkClass}>
            {segment.text}
          </Link>
        ),
      )}
    </p>
  );
}

export default async function GuiaSillaHidraulicaPage() {
  // Si la base falla, la guía sale igual sin la lista de fichas (el texto ya enlaza a la categoría).
  const [brandName, fichas] = await Promise.all([
    getSystemBrandName(),
    leerFichasSilla().catch((error) => {
      console.error("[guia-silla-hidraulica] no se pudieron leer las fichas", error);
      return [];
    }),
  ]);
  const whatsAppHref = await buildStorefrontQuoteWhatsAppHref(brandName, "Guía cómo elegir una silla hidráulica");
  const url = getSiteUrl(guia.path);
  const home = getSiteUrl("/");
  // Con nombre: la organización completa solo está en el inicio, y Article pide autor con nombre.
  const organization = { "@type": "Organization", "@id": `${home}#organization`, name: brandName, url: home };

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: guia.h1,
        description: guia.description,
        url,
        mainEntityOfPage: url,
        image: getSiteUrl(siteConfig.ogImagePath),
        datePublished: guia.datePublished,
        inLanguage: "es-CO",
        author: organization,
        publisher: organization,
      },
      buildBreadcrumbList(home, [
        { name: "Inicio", path: "/" },
        { name: "Cómo elegir una silla hidráulica", path: guia.path },
      ]),
    ],
  };

  return (
    <article className="app-page space-y-4 md:max-w-3xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />

      <div className="space-y-2.5 py-3 md:py-4">
        <h1 className="text-[1.18rem] font-semibold leading-[0.98] tracking-tight text-foreground md:text-[3rem] md:leading-[0.94]">
          {guia.h1}
        </h1>
        {guia.intro.map((paragraph, index) => (
          <Paragraph key={index} segments={paragraph} />
        ))}
      </div>

      {guia.sections.map((section) => (
        <section key={section.heading} className="space-y-2.5">
          <h2 className="text-[22px] font-extrabold tracking-tight text-foreground lg:text-[26px]">{section.heading}</h2>
          {section.paragraphs.map((paragraph, index) => (
            <Paragraph key={index} segments={paragraph} />
          ))}
        </section>
      ))}

      {fichas.length > 0 ? (
        <section className="space-y-2.5">
          <h2 className="text-[22px] font-extrabold tracking-tight text-foreground lg:text-[26px]">
            Modelos de silla hidráulica
          </h2>
          <p className="text-[13px] leading-[1.45] text-muted-foreground md:text-base md:leading-6">
            Abre la ficha de cada modelo para ver sus fotos, medidas y colores:
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-[1.45] text-muted-foreground md:text-base md:leading-6">
            {fichas.map((ficha) => (
              <li key={ficha.href}>
                <Link href={ficha.href} className={linkClass}>
                  {ficha.text}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-2.5">
        <h2 className="text-[22px] font-extrabold tracking-tight text-foreground lg:text-[26px]">Preguntas frecuentes</h2>
        <ProductFaq items={guia.faq} />
      </section>

      <Paragraph segments={guia.closing} />

      {/* Igual que en una categoría: la burbuja dice de dónde viene el cliente; globals.css esconde la general. */}
      <div data-category-whatsapp="" className="contents">
        <FloatingWhatsAppButton href={whatsAppHref} />
      </div>
    </article>
  );
}
