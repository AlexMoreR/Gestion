import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { DriveImportByCodes } from "@/components/admin/drive-import-button";
import { ProductsWorkspace } from "@/components/admin/products-workspace";
import { QueryFeedbackToast } from "@/components/ui/query-feedback-toast";
import { hasAdminModuleAccess } from "@/lib/admin-module-access";
import { getProductWorkspaceData } from "@/lib/admin-product-workspace";
import { faltanPiezasCombo } from "@/lib/combo";
import {
  getSystemCurrency,
  getSystemMinRetailMarginPct,
  getSystemMinWholesaleMarginPct,
} from "@/lib/system-settings";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminProductosPage({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/unauthorized");
  }

  const canAccess = await hasAdminModuleAccess(session.user.id, session.user.role, "products");
  if (!canAccess) {
    redirect("/unauthorized");
  }

  const params = await searchParams;
  const okMessage = typeof params.ok === "string" ? params.ok : "";
  const errorMessage = typeof params.error === "string" ? params.error : "";

  const [
    { products, categories, suppliers },
    systemCurrency,
    minRetailMarginPct,
    minWholesaleMarginPct,
  ] = await Promise.all([
    getProductWorkspaceData(),
    getSystemCurrency(),
    getSystemMinRetailMarginPct(),
    getSystemMinWholesaleMarginPct(),
  ]);

  // Productos que parecen combo (CMB, "combo" o "kit") y no tienen sus piezas: se completan uno por uno.
  const combosSinPiezas = products.filter(faltanPiezasCombo);
  // Van en el menú de los 3 puntos (al lado de "Nuevo producto") para no ocupar la pantalla.
  const menuOptions = [
    ...(combosSinPiezas.length > 0
      ? [
          {
            label: `Combos sin piezas (${combosSinPiezas.length})`,
            content: (
              <div className="text-sm">
                <p className="text-xs text-slate-600">
                  Márcalos como combo y agrega sus piezas (mínimo 2). Mientras tanto no se pueden guardar cambios en ellos.
                </p>
                <ul className="mt-2 divide-y divide-[var(--line)]">
                  {combosSinPiezas.map((product) => (
                    <li key={product.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0 truncate">
                        <span className="font-mono text-xs text-slate-500">{product.code ?? "sin código"}</span>{" "}
                        <span className="text-slate-800">{product.name}</span>
                      </span>
                      <Link
                        href={`/admin/productos/${product.id}`}
                        className="shrink-0 font-medium text-[var(--primary)] underline-offset-2 hover:underline"
                      >
                        Completar
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ),
          },
        ]
      : []),
    { label: "Traer fotos de Drive (varios productos)", content: <DriveImportByCodes /> },
  ];

  return (
    <section className="w-full space-y-4 overflow-x-hidden">
      <QueryFeedbackToast
        okMessage={okMessage}
        errorMessage={errorMessage}
        okTitle="Catalogo actualizado"
        errorTitle="Error en productos"
      />

      <ProductsWorkspace
        currency={systemCurrency}
        minRetailMarginPct={minRetailMarginPct}
        minWholesaleMarginPct={minWholesaleMarginPct}
        okMessage={okMessage}
        categories={categories}
        suppliers={suppliers}
        products={products}
        menuOptions={menuOptions}
      />
    </section>
  );
}
