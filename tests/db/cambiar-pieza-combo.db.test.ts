import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Redireccion, carpetaTemporal, comprobante, llamar, sembrar, sesion } from "./helpers";

// «Cambiar pieza» (nov-2026, caso ORD-119): en un combo vendido de stock, el butaco que salió (corazón, de la COM-A
// a 210.000) se cambia por el cuadrado (alterna del combo, de la COM-B a 220.000) con la orden entregada. El
// corazón vuelve al inventario, sale el cuadrado, el costo de la pieza pasa a 220.000; la venta, los abonos y la
// deuda con la proveedora no cambian; quedan nota y bitácora.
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

let datos: Awaited<ReturnType<typeof sembrar>>;
const ctx = { saleId: "", orderId: "", itemId: "", corazon: "", cuadrado: "", compraCuadrado: "" };

function sinError(resultado: { error: string | null; url: string }) {
  expect(resultado.error, `redirigió con error: ${resultado.url}`).toBeNull();
}

async function vaciarBase() {
  expect(["localhost", "127.0.0.1"]).toContain(new URL(process.env.DATABASE_URL ?? "").hostname);
  const tablas = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tablas.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
}

const stock = async (productId: string) =>
  (await prisma.inventoryMovement.aggregate({ where: { productId }, _sum: { change: true } }))._sum.change ?? 0;

async function plata() {
  const [ledger, sale, abonos] = await Promise.all([
    prisma.supplierLedgerEntry.findMany({ orderBy: { id: "asc" } }),
    prisma.sale.findUniqueOrThrow({ where: { id: ctx.saleId } }),
    prisma.salePayment.findMany({ orderBy: { id: "asc" } }),
  ]);
  return { ledger: ledger.map((l) => [l.id, Number(l.amount)]), venta: [Number(sale.total), sale.status], abonos: abonos.map((a) => [a.id, Number(a.amount)]) };
}

async function compra(code: string, purchaseCode: string, productId: string, costo: number) {
  const order = await prisma.order.create({
    data: {
      code,
      type: "PURCHASE",
      status: "COMPLETED",
      purchaseCode,
      createdById: datos.admin.id,
      subtotal: costo * 3,
      total: costo * 3,
      items: {
        create: {
          productId,
          quantity: 3,
          unitPrice: costo,
          lineTotal: costo * 3,
          fulfillmentMode: "STOCK",
          confirmedSupplierId: datos.proveedora.id,
          purchaseCost: costo,
          confirmedAt: new Date(),
        },
      },
    },
  });
  await prisma.inventoryMovement.create({ data: { productId, type: "IN", change: 3, purchaseCode, createdById: datos.admin.id } });
  await prisma.supplierLedgerEntry.create({
    data: { supplierId: datos.proveedora.id, type: "CHARGE", amount: costo * 3, orderId: order.id, note: "Compra inventario", createdById: datos.admin.id },
  });
  return order;
}

beforeAll(async () => {
  carpetaTemporal();
  await vaciarBase();
  datos = await sembrar();
  const pieza = (code: string, name: string) =>
    prisma.product.create({ data: { code, name, slug: code.toLowerCase(), thumbnailUrl: "/sin-foto.png", price: 349_000, baseCost: 200_000 } });
  ctx.corazon = (await pieza("BMV016", "NEUT CORAZON ALTA")).id;
  ctx.cuadrado = (await pieza("BMV003", "BUTACO NEUT CUADRADO")).id;
  const combo = await prisma.product.create({
    data: { code: "CMB005", name: "COMBO CAMILLA DIVAN", slug: "cmb005", thumbnailUrl: "/sin-foto.png", price: 989_000, baseCost: 580_000, isBundle: true },
  });
  await prisma.productComponent.create({
    data: { parentId: combo.id, childId: ctx.corazon, quantity: 1, alternates: { create: { productId: ctx.cuadrado } } },
  });
  await compra("ORD-00116", "COM-00012", ctx.corazon, 210_000);
  ctx.compraCuadrado = (await compra("ORD-00092", "COM-00010", ctx.cuadrado, 220_000)).id;

  sinError(
    await llamar(quotes.adminCreateQuoteAction, {
      clientId: "",
      name: "Clienta Pieza",
      email: "pieza@prueba.local",
      phone: "3000000011",
      address: "Calle 1 # 2-3",
      document: "",
      neighborhood: "",
      city: "Cali",
      department: "Valle del Cauca",
      items: [{ productId: combo.id, quantity: 1, unitPrice: 989_000, fulfillmentMode: "STOCK", color: "Negro", additionalCost: 0 }],
    }),
  );
  const quote = await prisma.quote.findFirstOrThrow({ orderBy: { createdAt: "desc" } });
  sinError(
    await llamar(sales.adminCreateSaleFromQuoteAction, {
      quoteId: quote.id,
      paymentMethod: "ANTICIPO_50_50",
      paymentReceiptAmounts: "989000",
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
  ctx.itemId = order.items.find((i) => i.productId === ctx.corazon)!.id;
  sinError(await llamar(items.adminConfirmStockOrderItemAction, { orderItemId: ctx.itemId }));
  await prisma.order.update({ where: { id: order.id }, data: { status: "COMPLETED", completedAt: new Date() } });
});

afterAll(async () => {
  await vaciarBase();
  await prisma.$disconnect();
});

describe("«Cambiar pieza» de un combo de stock", () => {
  it("el combo acepta el cuadrado en el puesto del corazón, con sus compras", async () => {
    const opciones = await items.opcionesCambioPiezaAction(ctx.itemId);
    expect(opciones).toMatchObject({ combo: "COMBO CAMILLA DIVAN", actual: "NEUT CORAZON ALTA" });
    if ("error" in opciones) throw new Error(opciones.error);
    expect(opciones.piezas.map((p) => [p.nombre, p.stock, p.compras.map((c) => c.corto)])).toEqual([["BUTACO NEUT CUADRADO", 3, ["COM-10"]]]);
  });

  it("cambia la pieza: corazón vuelve, sale el cuadrado, costo 220.000; plata intacta; nota y bitácora", async () => {
    const antes = await plata();
    const [corazonAntes, cuadradoAntes] = [await stock(ctx.corazon), await stock(ctx.cuadrado)];
    const r = await llamar(items.adminCambiarPiezaAction, {
      orderItemId: ctx.itemId,
      productId: ctx.cuadrado,
      compraId: ctx.compraCuadrado,
      motivo: "Le llegó el cuadrado",
    });
    sinError(r);

    const item = await prisma.orderItem.findUniqueOrThrow({ where: { id: ctx.itemId } });
    expect(item.productId).toBe(ctx.cuadrado);
    expect(Number(item.purchaseCost)).toBe(220_000);
    expect(item.stockCostSource).toBe("ORD-00092");
    expect(await stock(ctx.corazon)).toBe(corazonAntes + 1);
    expect(await stock(ctx.cuadrado)).toBe(cuadradoAntes - 1);
    expect(await plata()).toEqual(antes);
    const nota = await prisma.orderNote.findFirstOrThrow({ where: { orderId: ctx.orderId } });
    expect(nota.text).toContain("Cambió la pieza NEUT CORAZON ALTA");
    expect(nota.text).toContain("Le llegó el cuadrado");
  });

  it("sin motivo se rechaza", async () => {
    const r = await llamar(items.adminCambiarPiezaAction, { orderItemId: ctx.itemId, productId: ctx.corazon, compraId: "", motivo: "x" });
    expect(r.error).toMatch(/motivo/);
  });
});
