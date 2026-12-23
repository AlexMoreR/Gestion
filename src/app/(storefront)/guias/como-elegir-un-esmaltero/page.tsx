import type { Metadata } from "next";
import Link from "next/link";
import { FloatingWhatsAppButton } from "@/components/store/floating-whatsapp-button";
import { ProductFaq } from "@/components/store/product-faq";
import type { CategorySeoSegment } from "@/lib/category-seo-content";
import { GUIA_ESMALTERO as guia } from "@/lib/guia-esmaltero";
import { buildBreadcrumbList } from "@/lib/seo-metadata";
import { getSiteUrl, siteConfig } from "@/lib/site";
import { buildStorefrontQuoteWhatsAppHref, getSystemBrandName } from "@/lib/system-settings";

// Guía SEO con texto fijo en guia-esmaltero.ts; no lee fichas de la base (van como enlaces fijos).
// Se arma en cada visita, como las otras guías, para no leer la configuración al compilar.
export const dynamic = "force-dynamic";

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

export default async function GuiaEsmalteroPage() {
  const brandName = await getSystemBrandName();
  const whatsAppHref = await buildStorefrontQuoteWhatsAppHref(brandName, "Guía cómo elegir un esmaltero");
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
      {
        "@type": "FAQPage",
        mainEntity: guia.faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
      buildBreadcrumbList(home, [
        { name: "Inicio", path: "/" },
        { name: "Cómo elegir un esmaltero", path: guia.path },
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
