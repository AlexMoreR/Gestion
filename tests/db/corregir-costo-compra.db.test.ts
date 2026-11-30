import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Redireccion, carpetaTemporal, comprobante, llamar, sembrar, sesion } from "./helpers";

// «Editar costos» (antes «Corregir costo de compra»; nov-2026, caso ORD-114): una camilla de fabricación confirmada a 370.000 que se
// compró a 340.000 y ya tiene 340.000 pagados. Al corregir: el MISMO cargo baja a 340.000 (no hay cargo nuevo),
// ningún pago cambia, la deuda queda en 0, la ganancia sube 30.000 y quedan nota y bitácora con el motivo.
// Sin motivo, con más pagado que el costo nuevo o con la orden cancelada, se rechaza sin cambiar nada.
vi.mock("@/auth", () => ({ auth: async () => (sesion.user ? { user: sesion.user } : null) }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Redireccion(url);
  },
}));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: () => undefined,
  revalidateTag: () => undefined,
  unstable_cache: <F>(fn: F) => fn,
}));
process.env.RECIBO_CAJA_AVISO = "off";

const { prisma } = await import("@/lib/prisma");
const quotes = await import("@/app/actions/quote-actions");
const sales = await import("@/app/actions/sales-actions");
const orders = await import("@/app/actions/orders-actions");
const items = await import("@/app/actions/order-item-actions");
const { sumarDias } = await import("@/lib/delivery-tracking");
const { todayInColombia } = await import("@/lib/colombia-time");
const { createPrismaBalancesRepository } = await import("@/modules/balances/infrastructure/prisma-balances-repository");

let datos: Awaited<ReturnType<typeof sembrar>>;
const ctx = { saleId: "", orderId: "", itemId: "" };

function sinError(resultado: { error: string | null; url: string }) {
  expect(resultado.error, `redirigió con error: ${resultado.url}`).toBeNull();
}

async function vaciarBase() {
  expect(["localhost", "127.0.0.1"]).toContain(new URL(process.env.DATABASE_URL ?? "").hostname);
  const tablas = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tablas.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
}

const corregir = (campos: Record<string, unknown>) =>
  llamar(orders.adminEditItemCostsAction, { orderItemId: ctx.itemId, costo: "340000", motivo: "Se compró a 340.000", ...campos });

/** Lo que no debe moverse si se rechaza. */
async function foto() {
  const [item, cargos, pagosProveedora, abonos, notas, logs] = await Promise.all([
    prisma.orderItem.findUniqueOrThrow({ where: { id: ctx.itemId } }),
    prisma.supplierLedgerEntry.findMany({ where: { type: "CHARGE" }, orderBy: { id: "asc" } }),
    prisma.supplierLedgerEntry.findMany({ where: { type: "PAYMENT" }, orderBy: { id: "asc" } }),
    prisma.salePayment.findMany({ orderBy: { id: "asc" } }),
    prisma.orderNote.count(),
    prisma.activityLog.count(),
  ]);
  return {
    purchaseCost: Number(item.purchaseCost),
    estadoPago: item.supplierPaymentStatus,
    cargos: cargos.map((c) => [c.id, Number(c.amount)]),
    pagosProveedora: pagosProveedora.map((p) => [p.id, Number(p.amount)]),
    abonos: abonos.map((a) => [a.id, Number(a.amount)]),
    notas,
    logs,
  };
}

const ganancia = async () => (await createPrismaBalancesRepository().calculateSaleProfit(ctx.saleId))?.netProfit;

beforeAll(async () => {
  carpetaTemporal();
  await vaciarBase();
  datos = await sembrar();
  // La ficha tiene a la proveedora en 370.000 (el dato que causó el error); la camilla se compró a 340.000.
  const producto = await prisma.product.create({
    data: {
      code: "CAV-PRUEBA",
      name: "Camilla portátil prueba",
      slug: "camilla-portatil-prueba",
      thumbnailUrl: "/sin-foto.png",
      price: 650_000,
      baseCost: 340_000,
      suppliers: { create: { supplierId: datos.proveedora.id, supplierCost: 370_000, isPreferred: true } },
    },
  });
  sinError(
    await llamar(quotes.adminCreateQuoteAction, {
      clientId: "",
      name: "Clienta Costo",
      email: "costo@prueba.local",
      phone: "3000000009",
      address: "Calle 1 # 2-3",
      document: "",
      neighborhood: "",
      city: "Cali",
      department: "Valle del Cauca",
      items: [
        {
          productId: producto.id,
          supplierId: datos.proveedora.id,
          quantity: 1,
          unitPrice: 650_000,
          fulfillmentMode: "MANUFACTURE",
          color: "Beige",
          additionalCost: 0,
        },
      ],
    }),
  );
  const quote = await prisma.quote.findFirstOrThrow({ orderBy: { createdAt: "desc" } });
  sinError(
    await llamar(sales.adminCreateSaleFromQuoteAction, {
      quoteId: quote.id,
      paymentMethod: "ANTICIPO_50_50",
      paymentReceiptAmounts: "325000",
      paymentReceipts: comprobante(),
      paymentReceiptAccounts: datos.cuenta.id,
      paymentReceiptNotes: "",
      paymentReceiptDates: "",
    }),
  );
  const sale = await prisma.sale.findUniqueOrThrow({ where: { quoteId: quote.id } });
  ctx.saleId = sale.id;
  sinError(await llamar(orders.adminCreateOrderFromSaleAction, { saleId: sale.id }));
  const order = await prisma.order.findFirstOrThrow({ where: { saleId: sale.id }, include: { items: true } });
  ctx.orderId = order.id;
  ctx.itemId = order.items[0].id;
  sinError(
    await llamar(items.adminConfirmOrderItemAction, {
      orderItemId: ctx.itemId,
      supplierId: datos.proveedora.id,
      purchaseCost: "370000",
      fechaFabricacion: sumarDias(todayInColombia(), 10),
    }),
  );
  // Los dos pagos reales a la proveedora por esta orden (200.000 + 140.000).
  for (const amount of [200_000, 140_000]) {
    await prisma.supplierLedgerEntry.create({
      data: {
        supplierId: datos.proveedora.id,
        type: "PAYMENT",
        amount,
        orderId: order.id,
        saleId: sale.id,
        accountId: datos.cuenta.id,
        paymentDate: new Date(),
        createdById: datos.admin.id,
      },
    });
  }
});

afterAll(async () => {
  await vaciarBase();
  await prisma.$disconnect();
});

describe("corregir el costo de compra de un producto confirmado", () => {
  it("arranca con costo 370.000, un cargo de 370.000 y 340.000 pagados", async () => {
    const antes = await foto();
    expect(antes.purchaseCost).toBe(370_000);
    expect(antes.cargos.map(([, monto]) => monto)).toEqual([370_000]);
    expect(antes.pagosProveedora.map(([, monto]) => monto)).toEqual([200_000, 140_000]);
  });

  it("sin motivo de 3 letras o con más pagado que el costo nuevo se rechaza sin cambiar nada", async () => {
    const antes = await foto();
    expect((await corregir({ motivo: "ok" })).error).toMatch(/motivo/);
    expect((await corregir({ costo: "300000" })).error).toMatch(/ya se le pagaron/);
    expect(await foto()).toEqual(antes);
  });

  it("la vista previa da deuda 30.000 → 0 sin escribir nada", async () => {
    const antes = await foto();
    const form = new FormData();
    form.set("orderItemId", ctx.itemId);
    form.set("costo", "340000");
    const vista = await orders.adminPreviewItemCostsAction(form);
    expect(vista).toMatchObject({ costoAntes: 370_000, costoDespues: 340_000, deudaAntes: 30_000, deudaDespues: 0, cambioGanancia: 30_000 });
    expect(await foto()).toEqual(antes);
  });

  it("370.000 → 340.000: el mismo cargo, mismos pagos, nota, bitácora y la ganancia sube 30.000", async () => {
    const antes = await foto();
    const gananciaAntes = await ganancia();
    const r = await corregir({});
    sinError(r);
    expect(r.ok).toContain("$0");

    const despues = await foto();
    expect(despues.purchaseCost).toBe(340_000);
    expect(despues.cargos).toEqual([[antes.cargos[0][0], 340_000]]);
    expect(despues.pagosProveedora).toEqual(antes.pagosProveedora);
    expect(despues.abonos).toEqual(antes.abonos);
    expect(despues.estadoPago).toBe("PAID");
    expect(await ganancia()).toBe((gananciaAntes ?? 0) + 30_000);

    const nota = await prisma.orderNote.findFirstOrThrow({ where: { orderId: ctx.orderId } });
    expect(nota.text).toContain("$370.000 → $340.000");
    expect(nota.text).toContain("Se compró a 340.000");
    const log = await prisma.activityLog.findFirstOrThrow({ where: { entityType: "ORDER", summary: { startsWith: "Editó costos" } } });
    expect(log.actorId).toBe(datos.admin.id);
    expect(log.before).toMatchObject({ purchaseCost: 370_000, cargo: 370_000 });
    expect(log.after).toMatchObject({ purchaseCost: 340_000, cargo: 340_000, motivo: "Se compró a 340.000" });
  });

  it("volver a poner el mismo costo no hace nada", async () => {
    const antes = await foto();
    expect((await corregir({})).error).toMatch(/No cambiaste/);
    expect(await foto()).toEqual(antes);
  });

  it("ORD-114 silla: quitar el costo de un adicional anula su cargo (copia en Anulados) y el cliente sigue pagando igual", async () => {
    sinError(
      await llamar(orders.adminAddSaleItemExtraAction, { orderItemId: ctx.itemId, descripcion: "Base cromada", precio: "50000", costo: "30000" }),
    );
    const venta = await prisma.sale.findUniqueOrThrow({ where: { id: ctx.saleId } });
    const item = await prisma.orderItem.findUniqueOrThrow({ where: { id: ctx.itemId } });
    expect(Number(item.purchaseCost)).toBe(370_000);
    const cargo = await prisma.supplierLedgerEntry.findFirstOrThrow({ where: { note: "Adicional: Base cromada" } });

    const r = await corregir({ costo: "340000", [`adicional:${item.quoteItemId}:0`]: "0", motivo: "La base ya venía en el precio" });
    sinError(r);
    const despues = await prisma.orderItem.findUniqueOrThrow({ where: { id: ctx.itemId } });
    expect(Number(despues.purchaseCost)).toBe(340_000);
    expect(await prisma.supplierLedgerEntry.findUnique({ where: { id: cargo.id } })).toBeNull();
    expect(await prisma.registroAnulado.count({ where: { tabla: "SupplierLedgerEntry", registroId: cargo.id } })).toBe(1);
    // Solo costos: total de la venta y el adicional al cliente quedan igual; su costo guardado pasa a 0.
    expect(Number((await prisma.sale.findUniqueOrThrow({ where: { id: ctx.saleId } })).total)).toBe(Number(venta.total));
    const linea = await prisma.quoteItem.findUniqueOrThrow({ where: { id: item.quoteItemId as string } });
    expect(JSON.parse(linea.notes ?? "{}").adicionales).toMatchObject([{ descripcion: "Base cromada", precio: 50_000, costo: 0 }]);
  });

  it("una orden cancelada se rechaza sin cambiar nada", async () => {
    await prisma.order.update({ where: { id: ctx.orderId }, data: { status: "CANCELLED" } });
    const antes = await foto();
    expect((await corregir({ costo: "350000" })).error).toMatch(/cancelada/);
    expect(await foto()).toEqual(antes);
  });
});
