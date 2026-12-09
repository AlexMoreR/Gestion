import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { BatchDispatchPaymentForm } from "@/components/admin/batch-dispatch-payment-form";
import { OperationsTabs } from "@/components/admin/operations-tabs";
import { QueryFeedbackToast } from "@/components/ui/query-feedback-toast";
import { hasAdminModuleAccess } from "@/lib/admin-module-access";
import { displayCode } from "@/lib/code-display";
import { getDispatchStatusLabel } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

/*
  Pagar varias guías con un solo comprobante (pedido de Ingrid, 4-dic-2026). Lista los envíos con
  transportadora que aún no tienen costo de envío; el pago lo registra adminPayDispatchesBatchAction.
*/

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminPagarGuiasPage({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/unauthorized");
  }
  const canAccess = await hasAdminModuleAccess(session.user.id, session.user.role, "dispatches");
  if (!canAccess) {
    redirect("/unauthorized");
  }

  const params = await searchParams;
  const okMessage = typeof params.ok === "string" ? params.ok : "";
  const errorMessage = typeof params.error === "string" ? params.error : "";

  const [dispatches, suppliers, accounts] = await Promise.all([
    prisma.dispatch.findMany({
      where: {
        deliveryType: "SHIPPING",
        status: { notIn: ["CANCELLED", "RETURNED"] },
        order: { status: { not: "CANCELLED" } },
        OR: [{ shippingCost: null }, { shippingCost: 0 }],
        // Un tramo pagado (o con valor) ya es costo registrado: no se vuelve a cobrar.
        shippingLegs: { none: { OR: [{ supplierPaymentId: { not: null } }, { amount: { gt: 0 } }] } },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        code: true,
        status: true,
        carrierSupplierId: true,
        carrierName: true,
        trackingNumber: true,
        createdAt: true,
        order: { select: { code: true, client: { select: { name: true, email: true, city: true } } } },
      },
      take: 300,
    }),
    prisma.supplier.findMany({
      where: { isActive: true },
      select: { id: true, name: true, type: true },
      orderBy: { name: "asc" },
    }),
    prisma.account.findMany({
      where: { isActive: true, type: { not: "OWNER" } },
      select: { id: true, name: true, type: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Transportadoras primero; las demás solo si ya están puestas en un envío pendiente.
  const usedCarriers = new Set(dispatches.map((dispatch) => dispatch.carrierSupplierId).filter(Boolean));
  const carriers = suppliers
    .filter((supplier) => supplier.type === "SHIPPING" || usedCarriers.has(supplier.id))
    .map((supplier) => ({ id: supplier.id, name: supplier.name }));

  return (
    <section className="w-full space-y-4">
      <QueryFeedbackToast okMessage={okMessage} errorMessage={errorMessage} okTitle="Pago de guías" errorTitle="Error" />
      <OperationsTabs />
      <div>
        <h1 className="text-lg font-semibold text-foreground">Pagar varias guías</h1>
        <p className="text-sm text-muted-foreground">
          Un solo pago a la transportadora por varias guías: cada orden recibe el valor de su guía y la cuenta sale con
          un solo movimiento por el total.
        </p>
      </div>
      <BatchDispatchPaymentForm
        key={okMessage}
        carriers={carriers}
        accounts={accounts}
        dispatches={dispatches.map((dispatch) => ({
          id: dispatch.id,
          code: displayCode(dispatch.code),
          orderCode: displayCode(dispatch.order.code),
          clientName: dispatch.order.client?.name || dispatch.order.client?.email || "Sin cliente",
          city: dispatch.order.client?.city ?? null,
          carrierSupplierId: dispatch.carrierSupplierId,
          carrierName: dispatch.carrierName,
          trackingNumber: dispatch.trackingNumber,
          status: getDispatchStatusLabel(dispatch.status),
          createdAt: dispatch.createdAt.toLocaleDateString("es-CO", { timeZone: "America/Bogota" }),
        }))}
      />
    </section>
  );
}
