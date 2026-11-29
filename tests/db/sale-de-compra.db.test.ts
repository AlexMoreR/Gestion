import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Redireccion, carpetaTemporal, comprobante, llamar, sembrar, sesion } from "./helpers";

// «Sale de: COM-12» (nov-2026, caso ORD-119): una pieza que salió de stock con el costo de la compra vieja
// (235.000) se pasa a la compra nueva (220.000) con la orden ya entregada. Solo cambia el costo de esa
// pieza: la deuda con la proveedora, el inventario, la venta y los abonos quedan igual; quedan nota y bitácora.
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
const { createPrismaBalancesRepository } = await import("@/modules/balances/infrastructure/prisma-balances-repository");

let datos: Awaited<ReturnType<typeof sembrar>>;
const ctx = { saleId: "", orderId: "", itemId: "", compraVieja: "", compraNueva: "", compraVieja_code: "" };

function sinError(resultado: { error: string | null; url: string }) {
  expect(resultado.error, `redirigió con error: ${resultado.url}`).toBeNull();
}

async function vaciarBase() {
  expect(["localhost", "127.0.0.1"]).toContain(new URL(process.env.DATABASE_URL ?? "").hostname);
  const tablas = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tablas.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
}

/** Lo que nunca debe moverse: deuda, inventario, venta y abonos. */
async function intocable() {
  const [ledger, movimientos, sale, abonos] = await Promise.all([
    prisma.supplierLedgerEntry.findMany({ orderBy: { id: "asc" } }),
    prisma.inventoryMovement.findMany({ orderBy: { id: "asc" } }),
    prisma.sale.findUniqueOrThrow({ where: { id: ctx.saleId } }),
    prisma.salePayment.findMany({ orderBy: { id: "asc" } }),
  ]);
  return {
    ledger: ledger.map((l) => [l.id, l.type, Number(l.amount)]),
    movimientos: movimientos.map((m) => [m.id, m.change]),
    venta: [Number(sale.total), sale.status],
    abonos: abonos.map((a) => [a.id, Number(a.amount)]),
  };
}

/** Compra directa a la proveedora: orden PURCHASE con su línea, la entrada al inventario y el cargo. */
async function compra(code: string, purchaseCode: string, costo: number, fecha: Date) {
  const order = await prisma.order.create({
    data: {
      code,
      type: "PURCHASE",
      status: "COMPLETED",
      purchaseCode,
      createdById: datos.admin.id,
      createdAt: fecha,
      subtotal: costo * 2,
      total: costo * 2,
      items: {
        create: {
          productId: datos.producto.id,
          quantity: 2,
          unitPrice: costo,
          lineTotal: costo * 2,
          fulfillmentMode: "STOCK",
          confirmedSupplierId: datos.proveedora.id,
          purchaseCost: costo,
          confirmedAt: fecha,
        },
      },
    },
  });
  await prisma.inventoryMovement.create({
    data: { productId: datos.producto.id, type: "IN", change: 2, purchaseCode, movementDate: fecha, createdById: datos.admin.id },
  });
  await prisma.supplierLedgerEntry.create({
    data: { supplierId: datos.proveedora.id, type: "CHARGE", amount: costo * 2, orderId: order.id, note: "Compra inventario", createdById: datos.admin.id },
  });
  return order;
}

const plan = (compraId: string) => items.previsualizarCompraStockAction(ctx.itemId, compraId);
const cambiar = (campos: Record<string, unknown>) =>
  llamar(items.adminCambiarCompraStockAction, { orderItemId: ctx.itemId, compraId: ctx.compraNueva, motivo: "Combo 1 de 6 de la COM-12", ...campos });

beforeAll(async () => {
  carpetaTemporal();
  await vaciarBase();
  datos = await sembrar();
  // Compra vieja a 235.000 y nueva a 220.000; con 4 en bodega la salida toma la vieja (como pasó en la ORD-119).
  ctx.compraVieja = (await compra("ORD-00099", "COM-00011", 235_000, new Date("2026-11-03T15:00:00Z"))).id;
  ctx.compraNueva = (await compra("ORD-00116", "COM-00012", 220_000, new Date("2026-11-22T15:00:00Z"))).id;

  sinError(
    await llamar(quotes.adminCreateQuoteAction, {
      clientId: "",
      name: "Clienta Compra",
      email: "compra@prueba.local",
      phone: "3000000010",
      address: "Calle 1 # 2-3",
      document: "",
      neighborhood: "",
      city: "Cali",
      department: "Valle del Cauca",
      items: [{ productId: datos.producto.id, quantity: 1, unitPrice: 300_000, fulfillmentMode: "STOCK", color: "Negro", additionalCost: 0 }],
    }),
  );
  const quote = await prisma.quote.findFirstOrThrow({ orderBy: { createdAt: "desc" } });
  sinError(
    await llamar(sales.adminCreateSaleFromQuoteAction, {
      quoteId: quote.id,
      paymentMethod: "ANTICIPO_50_50",
      paymentReceiptAmounts: "300000",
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
  sinError(await llamar(items.adminConfirmStockOrderItemAction, { orderItemId: ctx.itemId }));
  // Orden cerrada: el cambio debe funcionar igual.
  await prisma.order.update({ where: { id: order.id }, data: { status: "COMPLETED", completedAt: new Date() } });
});

afterAll(async () => {
  await vaciarBase();
  await prisma.$disconnect();
});

describe("«Sale de»: cambiar de qué compra sale una pieza de stock", () => {
  it("la salida tomó la compra vieja (235.000)", async () => {
    const item = await prisma.orderItem.findUniqueOrThrow({ where: { id: ctx.itemId } });
    expect(Number(item.purchaseCost)).toBe(235_000);
    expect(item.stockCostSource).toBe("ORD-00099");
  });

  it("la vista previa da 235.000 → 220.000 y la ganancia +15.000, sin escribir nada", async () => {
    const antes = await intocable();
    const vista = await plan(ctx.compraNueva);
    expect(vista).toMatchObject({
      origenAntes: "ORD-99",
      cuenta: true,
      vista: { costoPiezaAntes: 235_000, costoPiezaDespues: 220_000, gananciaAntes: 65_000, gananciaDespues: 80_000, comisionAntes: 9_750, comisionDespues: 12_000 },
    });
    expect(await intocable()).toEqual(antes);
    expect((await prisma.orderItem.findUniqueOrThrow({ where: { id: ctx.itemId } })).stockCostSource).toBe("ORD-00099");
  });

  it("sin motivo o con la misma compra se rechaza", async () => {
    expect((await cambiar({ motivo: "ok" })).error).toMatch(/motivo/);
    expect((await cambiar({ compraId: ctx.compraVieja })).error).toMatch(/Ya sale de esa compra/);
  });

  it("al guardar: cambia solo el costo de la pieza, la ganancia sube 15.000 y quedan nota y bitácora", async () => {
    const antes = await intocable();
    const ganancia = async () => (await createPrismaBalancesRepository().calculateSaleProfit(ctx.saleId))?.netProfit ?? 0;
    const gananciaAntes = await ganancia();
    sinError(await cambiar({}));

    const item = await prisma.orderItem.findUniqueOrThrow({ where: { id: ctx.itemId } });
    expect(Number(item.purchaseCost)).toBe(220_000);
    expect(item.stockCostSource).toBe("ORD-00116");
    expect(await intocable()).toEqual(antes);
    expect(await ganancia()).toBe(gananciaAntes + 15_000);

    const nota = await prisma.orderNote.findFirstOrThrow({ where: { orderId: ctx.orderId } });
    expect(nota.text).toContain("ORD-99 $235.000 → COM-12 (ORD-116) $220.000");
    expect(nota.text).toContain("Combo 1 de 6 de la COM-12");
    const log = await prisma.activityLog.findFirstOrThrow({ where: { entityId: ctx.orderId }, orderBy: { createdAt: "desc" } });
    expect(log.summary).toContain("Cambió de qué compra sale");
  });

  it("con la venta cancelada se rechaza", async () => {
    await prisma.sale.update({ where: { id: ctx.saleId }, data: { status: "CANCELLED" } });
    expect(await plan(ctx.compraVieja)).toEqual({ error: "La venta está cancelada." });
  });
});
