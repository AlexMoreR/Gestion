import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Redireccion, carpetaTemporal, comprobante, llamar, sembrar, sesion } from "./helpers";

// Caso SAL-133: una venta contraentrega quedó sin orden de venta. Toda venta nueva nace con su orden
// en la misma transacción, sin tocar abonos ni inventario.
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

let datos: Awaited<ReturnType<typeof sembrar>>;

function sinError(resultado: { error: string | null; url: string }) {
  expect(resultado.error, `redirigió con error: ${resultado.url}`).toBeNull();
}

async function vender(nombre: string, telefono: string, paymentMethod: string, monto: string) {
  sinError(
    await llamar(quotes.adminCreateQuoteAction, {
      clientId: "",
      name: nombre,
      email: `${telefono}@prueba.local`,
      phone: telefono,
      address: "Calle 1 # 2-3",
      document: "",
      neighborhood: "",
      city: "Neiva",
      department: "Huila",
      items: [{ productId: datos.producto.id, supplierId: datos.proveedora.id, quantity: 1, unitPrice: 300_000, fulfillmentMode: "MANUFACTURE" }],
    }),
  );
  const quote = await prisma.quote.findFirstOrThrow({ orderBy: { createdAt: "desc" } });
  sinError(
    await llamar(sales.adminCreateSaleFromQuoteAction, {
      quoteId: quote.id,
      paymentMethod,
      paymentReceiptAmounts: monto,
      paymentReceipts: comprobante(),
      paymentReceiptAccounts: datos.cuenta.id,
      paymentReceiptNotes: "",
      paymentReceiptDates: "",
    }),
  );
  return prisma.sale.findUniqueOrThrow({ where: { quoteId: quote.id }, include: { order: { include: { items: true, history: true } } } });
}

beforeAll(async () => {
  carpetaTemporal();
  expect(["localhost", "127.0.0.1"]).toContain(new URL(process.env.DATABASE_URL ?? "").hostname);
  const tablas = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tablas.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
  datos = await sembrar();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("la venta nace con su orden", () => {
  it.each([
    ["CONTRAENTREGA", "100000"],
    ["PAGO_TOTAL", "300000"],
    ["ANTICIPO_50_50", "150000"],
  ])("%s: la venta tiene su orden de venta y no cambia abonos ni stock", async (forma, monto) => {
    const movimientos = await prisma.inventoryMovement.count();
    const sale = await vender(`Clienta ${forma}`, forma === "PAGO_TOTAL" ? "3000000001" : forma === "CONTRAENTREGA" ? "3000000002" : "3000000003", forma, monto);
    expect(sale.order, "la venta quedó sin orden").not.toBeNull();
    expect(sale.order?.type).toBe("SALE");
    expect(sale.order?.status).toBe("RELEASED");
    expect(sale.order?.items).toHaveLength(1);
    expect(sale.order?.history).toHaveLength(1);
    expect(Number(sale.downPaymentAmount)).toBe(Number(monto));
    expect(await prisma.salePayment.count({ where: { saleId: sale.id } })).toBe(1);
    expect(await prisma.inventoryMovement.count()).toBe(movimientos);
    expect(await prisma.activityLog.count({ where: { entityType: "ORDER", entityCode: sale.order?.code } })).toBe(1);
  });
});
