import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { QueryFeedbackToast } from "@/components/ui/query-feedback-toast";
import { SalesWorkspace } from "@/components/admin/sales-workspace";
import { canHardDelete, hasAdminModuleAccess } from "@/lib/admin-module-access";
import { comboStock } from "@/lib/combo";
import { colombiaMonthKey } from "@/lib/colombia-time";
import { prisma } from "@/lib/prisma";
import { getPublicAssetUrl } from "@/lib/site";
import { getSystemCurrency } from "@/lib/system-settings";
import {
  COMBO_CHECK_PRODUCT_SELECT,
  isCamillaComboProduct,
  toComboCheckProduct,
} from "@/modules/ventas/domain/payment-method";
import { avisosOFCombo } from "@/modules/ventas/application/aviso-of-combo";
import { esComboCamillas, itemsParaPlan, necesitaAlertaCombo } from "@/modules/ventas/domain/combo-camillas";
import { badgeOriginDetail, parseOriginFilter } from "@/modules/ventas/domain/sale-origin";
import { SaleOriginFilterBar } from "@/modules/ventas/presentation/sale-origin-filter-bar";
import { SalesStatsPanel } from "@/modules/ventas/presentation/sales-stats-panel";
import { loadSalesStats } from "@/modules/ventas/infrastructure/sales-stats.server";
import { paymentMethodLabel } from "@/modules/ventas/domain/withholding";
import { countReversedItems, reversalMoneyWarning } from "@/lib/order-item-reversal";

type SaleWithDiscountFields = {
  salePayments?: Array<{
    id?: unknown;
    amount: unknown;
    paymentMethod?: unknown;
    note?: unknown;
    receiptUrl?: unknown;
    receiptName?: unknown;
    receiptType?: unknown;
    paymentDate?: unknown;
    createdAt?: unknown;
    isWithholding?: boolean | null;
    withholdingCertificate?: string | null;
    reciboCajaEstado?: string | null;
    accountId?: string | null;
    account?: { name: string } | null;
  }>;
};

function formatPaymentDate(value: unknown): string | null {
  if (value instanceof Date) {
    return value.toLocaleDateString("es-CO");
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toLocaleDateString("es-CO");
  }
  return null;
}

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminVentasPage({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/unauthorized");
  }

  const canAccess = await hasAdminModuleAccess(session.user.id, session.user.role, "sales");
  if (!canAccess) {
    redirect("/unauthorized");
  }

  const params = await searchParams;
  const okMessage = typeof params.ok === "string" ? params.ok : "";
  const errorMessage = typeof params.error === "string" ? params.error : "";
  const initialSearch = typeof params.q === "string" ? params.q : "";
  // ?origen=META_ADS|MARKETPLACE|...|SIN_DATO. "Sin dato" incluye las ventas viejas (NULL).
  const originFilter = parseOriginFilter(params.origen);
  const originWhere: Prisma.SaleWhereInput | undefined = originFilter
    ? originFilter === "SIN_DATO"
      ? { OR: [{ origin: null }, { origin: "SIN_DATO" }] }
      : { origin: originFilter }
    : undefined;

  // Panel de estadísticas (dinero hoy, gastos, retenciones): solo para quien ve Balances. Corre en paralelo.
  const statsPromise = hasAdminModuleAccess(session.user.id, session.user.role, "balances").then((ok) => (ok ? loadSalesStats() : null));
  const [sales, products, clients, currency, accounts, stockRows] = await Promise.all([
    prisma.sale.findMany({
      where: originWhere,
      orderBy: { createdAt: "desc" },
      include: {
        client: true,
        quote: {
          include: {
            items: { select: { quantity: true, notes: true, product: { select: COMBO_CHECK_PRODUCT_SELECT } } },
          },
        },
        order: true,
        salePayments: {
          orderBy: { sortOrder: "asc" },
          include: { account: { select: { name: true } } },
        },
      },
      take: 200,
    }),
    prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        bundleComponents: {
          orderBy: { sortOrder: "asc" },
          include: {
            child: true,
            alternates: { orderBy: { sortOrder: "asc" }, include: { product: true } },
          },
        },
        category: { select: { name: true } },
        partOfBundles: COMBO_CHECK_PRODUCT_SELECT.partOfBundles,
      },
      take: 500,
    }),
    prisma.user.findMany({
      where: { role: "CLIENTE" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        document: true,
        phone: true,
      },
      take: 400,
    }),
    getSystemCurrency(),
    prisma.account.findMany({
      where: { isActive: true, type: { not: "OWNER" } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, type: true },
    }),
    // Stock por producto (suma de movimientos) para la bolita del selector.
    prisma.inventoryMovement.groupBy({
      by: ["productId"],
      _sum: { change: true },
    }),
  ]);

  // Meses con cierre con el banco (cerrar_mes deja la nota "Cierre de mes AAAA-MM: …"): avisa al cambiar la cuenta de un abono.
  const cierres = await prisma.accountMovement.findMany({
    where: { note: { startsWith: "Cierre de mes " } },
    select: { note: true },
    distinct: ["note"],
  });
  const mesesCerrados = new Set(cierres.map((row) => row.note?.slice("Cierre de mes ".length, "Cierre de mes ".length + 7)));
  const mesCerradoDe = (fecha: unknown) => fecha instanceof Date && mesesCerrados.has(colombiaMonthKey(fecha));

  // Stock de productos normales; para combos, cuantos se pueden armar con sus
  // piezas (cada pieza suma sus alternas), ver comboStock.
  const stockByProduct = new Map(stockRows.map((row) => [row.productId, row._sum.change ?? 0]));
  const stockOf = (productId: string) => stockByProduct.get(productId) ?? 0;
  const stockFor = (product: (typeof products)[number]): number =>
    product.isBundle ? comboStock(product.bundleComponents, stockOf) : stockOf(product.id);

  // Combo con orden abierta: por qué su OF aún no se le puede mandar sola a Laura (al vuelo, no se guarda).
  const avisosOFPromise = avisosOFCombo(
    sales.flatMap((sale) =>
      sale.order &&
      sale.status !== "CANCELLED" &&
      sale.order.status !== "COMPLETED" &&
      sale.order.status !== "CANCELLED" &&
      itemsParaPlan(sale.quote.items).some(esComboCamillas)
        ? [sale.order.id]
        : [],
    ),
  );
  // Contraentregas ya entregadas (cuentan en Balances) con productos reversados: solo para el aviso, no recalcula nada.
  const reversedLines = await prisma.dispatchItem.findMany({
    where: {
      deliveryReversedAt: { not: null },
      dispatch: {
        status: "DELIVERED",
        orderId: {
          in: sales.flatMap((sale) =>
            sale.paymentMethod === "CONTRAENTREGA" && sale.order?.status === "COMPLETED" ? [sale.order.id] : [],
          ),
        },
      },
    },
    select: { orderItemId: true, deliveryReversedAt: true, dispatch: { select: { orderId: true, status: true } } },
  });
  const avisosOF = await avisosOFPromise;
  const reversedCountOf = (orderId: string) =>
    countReversedItems(
      reversedLines
        .filter((line) => line.dispatch.orderId === orderId)
        .map((line) => ({
          orderItemId: line.orderItemId,
          dispatchStatus: line.dispatch.status,
          deliveryReversedAt: line.deliveryReversedAt,
        })),
    );

  return (
    <section className="w-full space-y-4">
      <QueryFeedbackToast
        okMessage={okMessage}
        errorMessage={errorMessage}
        okTitle="Ventas actualizadas"
        errorTitle="Error en ventas"
      />

      {await statsPromise.then((stats) => (stats ? <SalesStatsPanel stats={stats} currency={currency} /> : null))}

      <SaleOriginFilterBar active={originFilter} search={initialSearch} />

      <SalesWorkspace
        currency={currency}
        canHardDelete={await canHardDelete(session.user.id, session.user.role)}
        accounts={accounts}
        initialSearch={initialSearch}
        clients={clients.map((client) => ({
          id: client.id,
          name: client.name || "Cliente sin nombre",
          email: client.email,
          document: client.document ?? "",
          phone: client.phone ?? "",
        }))}
        products={products.map((product) => ({
          id: product.id,
          name: product.name,
          code: product.code,
          stock: stockFor(product),
          retailPrice: Number(product.price),
          wholesalePrice: Number(product.wholesalePrice),
          minWholesaleQty: product.minWholesaleQty,
          thumbnailUrl: getPublicAssetUrl(product.thumbnailUrl),
          isBundle: product.isBundle,
          isCamillaCombo: isCamillaComboProduct(toComboCheckProduct(product)),
          components: product.bundleComponents.map((component) => ({
            productId: component.childId,
            name: component.child.name,
            code: component.child.code,
            quantity: component.quantity,
            retailPrice: Number(component.child.price),
            stock: stockOf(component.childId),
            alternates: component.alternates.map((alt) => ({
              productId: alt.productId,
              name: alt.product.name,
              code: alt.product.code,
              retailPrice: Number(alt.product.price),
              stock: stockOf(alt.productId),
            })),
          })),
        }))}
        sales={sales.map((sale) => ({
          id: sale.id,
          code: sale.code,
          quoteCode: sale.quote.code,
          clientName: sale.client.name || sale.client.email,
          total: Number(sale.total),
          downPaymentAmount: Array.isArray((sale as SaleWithDiscountFields).salePayments)
            ? (sale as SaleWithDiscountFields).salePayments!.reduce((sum, payment) => sum + Number(payment.amount ?? 0), 0)
            : Number(sale.downPaymentAmount),
          remainingBalance: Math.max(
            Number(sale.total) -
              (Array.isArray((sale as SaleWithDiscountFields).salePayments)
                ? (sale as SaleWithDiscountFields).salePayments!.reduce((sum, payment) => sum + Number(payment.amount ?? 0), 0)
                : Number(sale.downPaymentAmount)),
            0,
          ),
          status: sale.status,
          createdAt: sale.createdAt.toLocaleDateString("es-CO"),
          createdAtISO: sale.createdAt.toISOString(),
          invoiceToken: sale.invoiceToken,
          paymentReceiptUrl: sale.paymentReceiptUrl,
          paymentReceiptType: sale.paymentReceiptType,
          salePayments: Array.isArray((sale as SaleWithDiscountFields).salePayments)
            ? (sale as SaleWithDiscountFields).salePayments!.map((payment) => ({
                id: typeof payment.id === "string" ? payment.id : "",
                amount: Number(payment.amount ?? 0),
                // La cuenta actual manda (el medio guardado es la cuenta original y no cambia con «Cambiar cuenta»).
                paymentMethod: paymentMethodLabel({
                  isWithholding: payment.isWithholding,
                  withholdingCertificate: payment.withholdingCertificate,
                  accountName: payment.account?.name ?? null,
                  paymentMethod: typeof payment.paymentMethod === "string" ? payment.paymentMethod : null,
                }),
                note: typeof payment.note === "string" && payment.note.trim() ? payment.note.trim() : null,
                receiptUrl: typeof payment.receiptUrl === "string" && payment.receiptUrl.trim() ? payment.receiptUrl.trim() : null,
                receiptName: typeof payment.receiptName === "string" && payment.receiptName.trim() ? payment.receiptName.trim() : null,
                receiptType: typeof payment.receiptType === "string" && payment.receiptType.trim() ? payment.receiptType.trim() : null,
                paidAt: formatPaymentDate(payment.paymentDate ?? payment.createdAt),
                reciboCajaEstado: payment.reciboCajaEstado ?? null,
                accountId: payment.accountId ?? null,
                accountName: payment.account?.name ?? null,
                isWithholding: Boolean(payment.isWithholding),
                mesCerrado: mesCerradoDe(payment.paymentDate ?? payment.createdAt),
              }))
            : [],
          hasOrder: Boolean(sale.order),
          orderId: sale.order?.id ?? null,
          pendingDelivery:
            sale.status === "INVOICED" &&
            Boolean(sale.order) &&
            sale.order?.status !== "COMPLETED" &&
            sale.order?.status !== "CANCELLED",
          salePaymentMethod: sale.paymentMethod ?? null,
          saleOrigin: sale.origin ?? null,
          saleOriginDetail: badgeOriginDetail(sale.originDetail),
          hasCamillaCombo: sale.quote.items.some((item) => isCamillaComboProduct(toComboCheckProduct(item.product))),
          // Calculada al vuelo, no se guarda: desaparece sola cuando la venta ya tiene orden.
          alertaCombo: necesitaAlertaCombo({
            items: itemsParaPlan(sale.quote.items),
            tieneOrden: Boolean(sale.order),
            cancelada: sale.status === "CANCELLED",
          }),
          alertaAvisoOF: sale.order ? (avisosOF.get(sale.order.id) ?? null) : null,
          alertaReversa: sale.order
            ? reversalMoneyWarning({
                paymentMethod: sale.paymentMethod,
                orderStatus: sale.order.status,
                reversedItems: reversedCountOf(sale.order.id),
              })
            : null,
        }))}
      />
    </section>
  );
}
