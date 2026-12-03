import type { Metadata } from "next";
import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import { FloatingWhatsAppButton } from "@/components/store/floating-whatsapp-button";
import { ProductFaq } from "@/components/store/product-faq";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";
import { Card } from "@/components/ui/card";
import { factoryPointPostalAddress } from "@/lib/factory-points";
import { SEDE_HOURS_TEXT, SEDE_OPENING_HOURS_SCHEMA, SEDE_PAGES, type SedeKey } from "@/lib/sede-pages";
import { buildBreadcrumbList } from "@/lib/seo-metadata";
import { getSiteUrl, siteConfig } from "@/lib/site";
import {
  buildStorefrontQuoteWhatsAppHref,
  getSystemBrandName,
  getSystemWhatsAppPhoneHref,
} from "@/lib/system-settings";

// Página local de una sede (/muebles-peluqueria-cali y /muebles-peluqueria-bogota). Textos en sede-pages.ts.

export async function sedePageMetadata(sede: SedeKey): Promise<Metadata> {
  const brandName = await getSystemBrandName();
  const { point, title, description } = SEDE_PAGES[sede];
  const canonical = getSiteUrl(point.path);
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

export async function SedePage({ sede }: { sede: SedeKey }) {
  const page = SEDE_PAGES[sede];
  const { point } = page;
  const [brandName, phoneDigits] = await Promise.all([getSystemBrandName(), getSystemWhatsAppPhoneHref()]);
  const whatsAppHref = await buildStorefrontQuoteWhatsAppHref(brandName, `Sede ${point.city}`);
  const url = getSiteUrl(point.path);

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        // @id propio de la sede; la organización (storefront-catalog.tsx) apunta a este mismo @id.
        "@type": "FurnitureStore",
        "@id": `${url}#sede`,
        name: `${brandName} ${point.city}`,
        url,
        image: getSiteUrl(siteConfig.ogImagePath),
        telephone: `+${phoneDigits}`,
        address: factoryPointPostalAddress(point, siteConfig.country),
        areaServed: { "@type": "City", name: point.city },
        openingHoursSpecification: SEDE_OPENING_HOURS_SCHEMA,
        parentOrganization: { "@id": `${getSiteUrl("/")}#organization` },
      },
      buildBreadcrumbList(getSiteUrl("/"), [
        { name: "Inicio", path: "/" },
        { name: page.h1, path: point.path },
      ]),
    ],
  };

  return (
    <section className="app-page space-y-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />

      <div className="space-y-2.5 py-3 text-center md:py-4 md:text-left">
        <h1 className="text-[1.18rem] font-semibold leading-[0.98] tracking-tight text-foreground md:text-[3rem] md:leading-[0.94]">
          {page.h1}
        </h1>
        {page.paragraphs.map((paragraph, paragraphIndex) => (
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

      <Card className="overflow-hidden p-0 md:max-w-3xl">
        <iframe
          title={`Mapa ${point.title}`}
          src={`https://maps.google.com/maps?q=${encodeURIComponent(point.query)}&z=16&output=embed`}
          className="h-64 w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="space-y-2 px-4 py-3">
          <h2 className="text-base font-bold text-foreground">{point.title}</h2>
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            {point.address}, barrio {point.neighborhood}, {point.city}
          </p>
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            {SEDE_HOURS_TEXT}
          </p>
          <Link
            href={whatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            Cotizar por
            <WhatsAppIcon className="h-4 w-4 fill-current" />
          </Link>
        </div>
      </Card>

      <div>
        <h2 className="mb-3.5 text-[22px] font-extrabold tracking-tight text-foreground lg:text-[26px]">
          Preguntas frecuentes
        </h2>
        <ProductFaq items={page.faq} />
      </div>

      {/* Igual que en una categoría: la burbuja dice de dónde viene el cliente; globals.css esconde la general. */}
      <div data-category-whatsapp="" className="contents">
        <FloatingWhatsAppButton href={whatsAppHref} />
      </div>
    </section>
  );
}
