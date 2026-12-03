import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
// Sedes de fabrica que se muestran con mapa de Google al final de la pagina.
import { FACTORY_POINTS } from "@/lib/factory-points";
import { getPublicAssetUrl, getSiteUrl, SALES_LINE_WHATSAPP } from "@/lib/site";
import {
  getSystemBrandName,
  getSystemStorefrontLogoPath,
  getSystemWhatsAppPhoneHref,
} from "@/lib/system-settings";
import {
  ensureTransportSeed,
  listDepartmentOptions,
} from "@/modules/transporte/infrastructure/transporte-repository";
import { ServiceLookup } from "@/modules/transporte/presentation/service-lookup";
import { GoogleTag } from "@/components/store/google-tag";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const brandName = await getSystemBrandName();
  // El layout raiz agrega "| Marca" (template); aqui va sin marca para no repetirla.
  const pageTitle = "Consulta el envío a tu ciudad";
  const title = `${pageTitle} | ${brandName}`;
  const description = `Consulta el envío de ${brandName} a tu ciudad o corregimiento.`;
  return {
    title: pageTitle,
    description,
    // Canonical propio: sin esto hereda "/" del layout raiz (copia del inicio).
    alternates: {
      canonical: getSiteUrl("/cobertura"),
    },
    // La imagen de vista previa (og:image) la aporta opengraph-image.tsx.
    openGraph: {
      title,
      description,
      url: getSiteUrl("/cobertura"),
      siteName: brandName,
      type: "website",
      locale: "es_CO",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ServicioTransportePage({ searchParams }: PageProps) {
  // Carga los datos DANE la primera vez que alguien visita la pagina.
  await ensureTransportSeed();

  const params = await searchParams;
  const ref = typeof params.ref === "string" ? params.ref : "";

  const [brandName, logoPath, systemWhatsAppHref, departments] = await Promise.all([
    getSystemBrandName(),
    getSystemStorefrontLogoPath(),
    getSystemWhatsAppPhoneHref(),
    listDepartmentOptions(),
  ]);

  // Numero segun la linea de venta del enlace (?ref=1 / ?ref=2); sin ref (o desconocido), el general.
  const whatsAppHref = SALES_LINE_WHATSAPP[ref] ?? systemWhatsAppHref;
  const waZoneLink = `https://wa.me/${whatsAppHref}?text=${encodeURIComponent(`Hola *${brandName}*, no encuentro mi zona en la página de cobertura y quiero consultar el envío.`)}`;

  return (
    <div className="min-h-screen bg-slate-50">
      <GoogleTag />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4 md:px-6">
          <Image
            src={getPublicAssetUrl(logoPath)}
            alt={brandName}
            width={140}
            height={48}
            className="h-9 w-auto object-contain"
            unoptimized
          />
          <div className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">
            <MapPin className="h-3.5 w-3.5" />
            Cobertura de envío
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-6 md:py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Consulta el envío a tu ciudad</h1>
          <p className="mt-1 text-sm text-slate-600">
            Elige tu ubicación y te decimos al instante cómo llega tu pedido de {brandName} a tu
            zona.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <ServiceLookup departments={departments} brandName={brandName} whatsAppHref={whatsAppHref} />
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Cobertura basada en la división oficial de Colombia (DANE). Si no encuentras tu zona,{" "}
          <a href={waZoneLink} target="_blank" rel="noopener noreferrer" className="font-medium text-emerald-700 underline">
            escríbenos
          </a>{" "}
          y te ayudamos.
        </p>

        {/* Puntos de fabrica */}
        <section className="mt-12">
          <h2 className="mb-6 text-center text-xl font-bold tracking-tight text-slate-900">
            Nuestros puntos de fábrica
          </h2>

          <div className="grid gap-6 sm:grid-cols-2">
            {FACTORY_POINTS.map((point) => (
              <div
                key={point.title}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="border-b border-slate-100 px-4 py-3 text-center">
                  <h3 className="text-base font-bold uppercase tracking-wide text-slate-900">
                    <Link href={point.path} className="underline-offset-2 hover:underline">
                      {point.title}
                    </Link>
                  </h3>
                </div>
                <iframe
                  title={`Mapa ${point.title}`}
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(point.query)}&z=16&output=embed`}
                  className="h-64 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <div className="space-y-0.5 px-4 py-3 text-center">
                  <p className="text-sm font-semibold text-slate-800">Dirección: {point.address}</p>
                  <p className="text-sm text-slate-600">Barrio: {point.neighborhood}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="mx-auto mt-6 max-w-2xl text-center text-sm text-slate-600">
            Por favor tener en cuenta que somos punto de fábrica en Bogotá y no manejamos mobiliario para exhibición,
            ya que todo se fabrica sobre pedido, según el requerimiento de cada cliente.
          </p>
        </section>
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-slate-900 text-slate-300">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-2 px-4 py-8 text-center md:px-6">
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} {brandName}. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
