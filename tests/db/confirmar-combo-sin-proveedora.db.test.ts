import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Redireccion, carpetaTemporal, comprobante, llamar, sembrar, sesion } from "./helpers";

// Caso ORD-133 (dic-2026): un combo sin proveedora propia en el catálogo (sus piezas se le pusieron después de
// crear la orden y sí tienen proveedora). «Fabricar» deja elegir a mano cualquier proveedora de fábrica activa
// (Laura) con un solo precio escrito: crea el cargo, la producción y una nota con quién lo hizo. Sin precio
// (vacío o 0) se rechaza sin escribir nada; un producto con proveedora propia sigue rechazando a una ajena.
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

let datos: Awaited<ReturnType<typeof sembrar>>;
const ctx = { saleId: "", orderId: "", comboItemId: "", sillaItemId: "", lauraId: "" };

function sinError(resultado: { error: string | null; url: string }) {
  expect(resultado.error, `redirigió con error: ${resultado.url}`).toBeNull();
}

async function vaciarBase() {
  expect(["localhost", "127.0.0.1"]).toContain(new URL(process.env.DATABASE_URL ?? "").hostname);
  const tablas = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tablas.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
}

const fabricar = (campos: Record<string, unknown>) =>
  llamar(items.adminConfirmOrderItemAction, {
    orderItemId: ctx.comboItemId,
    supplierId: ctx.lauraId,
    purchaseCost: "900000",
    fechaFabricacion: sumarDias(todayInColombia(), 10),
    ...campos,
  });

/** Lo que no debe moverse si se rechaza. */
async function foto() {
  const [combo, silla, cargos, trabajos, notas, venta, abonos] = await Promise.all([
    prisma.orderItem.findUniqueOrThrow({ where: { id: ctx.comboItemId } }),
    prisma.orderItem.findUniqueOrThrow({ where: { id: ctx.sillaItemId } }),
    prisma.supplierLedgerEntry.findMany({ where: { type: "CHARGE" }, orderBy: { id: "asc" } }),
    prisma.productionJob.count(),
    prisma.orderNote.count(),
    prisma.sale.findUniqueOrThrow({ where: { id: ctx.saleId } }),
    prisma.salePayment.findMany({ orderBy: { id: "asc" } }),
  ]);
  return {
    combo: [combo.confirmedSupplierId, combo.purchaseCost === null ? null : Number(combo.purchaseCost)],
    silla: [silla.confirmedSupplierId, silla.purchaseCost === null ? null : Number(silla.purchaseCost)],
    cargos: cargos.map((c) => [c.supplierId, Number(c.amount)]),
    trabajos,
    notas,
    venta: [Number(venta.total), venta.status],
    abonos: abonos.map((a) => [a.id, Number(a.amount)]),
  };
}

beforeAll(async () => {
  carpetaTemporal();
  await vaciarBase();
  datos = await sembrar();
  const laura = await prisma.supplier.create({ data: { name: "Laura", type: "MANUFACTURER" } });
  ctx.lauraId = laura.id;
  // El combo se vende sin piezas ni proveedora (así estaba CMB008 al crear la orden).
  const combo = await prisma.product.create({
    data: {
      code: "CMB-PRUEBA",
      name: "Combo premium prueba",
      slug: "combo-premium-prueba",
      thumbnailUrl: "/sin-foto.png",
      price: 1_600_000,
      baseCost: 1_000_000,
      isBundle: true,
    },
  });
  sinError(
    await llamar(quotes.adminCreateQuoteAction, {
      clientId: "",
      name: "Clienta Combo",
      email: "combo@prueba.local",
      phone: "3000000133",
      address: "Calle 1 # 2-3",
      document: "",
      neighborhood: "",
      city: "Duitama",
      department: "Boyacá",
      items: [
        { productId: combo.id, quantity: 1, unitPrice: 1_600_000, fulfillmentMode: "MANUFACTURE", color: "Negro", additionalCost: 0 },
        {
          productId: datos.producto.id,
          supplierId: datos.proveedora.id,
          quantity: 1,
          unitPrice: 300_000,
          fulfillmentMode: "MANUFACTURE",
          color: "Negro",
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
      paymentReceiptAmounts: "950000",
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
  ctx.comboItemId = order.items.find((i) => i.productId === combo.id)!.id;
  ctx.sillaItemId = order.items.find((i) => i.productId === datos.producto.id)!.id;
  // Después de crear la orden se le ponen piezas al combo; la pieza sí tiene proveedora (Rosa).
  await prisma.productComponent.create({ data: { parentId: combo.id, childId: datos.producto.id, quantity: 1 } });
});

afterAll(async () => {
  await vaciarBase();
  await prisma.$disconnect();
});

describe("fabricar un combo sin proveedora en el catálogo", () => {
  it("con precio vacío o 0 se rechaza sin escribir nada", async () => {
    const antes = await foto();
    expect((await fabricar({ purchaseCost: "" })).error).toMatch(/precio de proveedora/);
    expect((await fabricar({ purchaseCost: "0" })).error).toMatch(/precio de proveedora/);
    expect(await foto()).toEqual(antes);
  });

  it("una transportadora no sirve como proveedora elegida a mano", async () => {
    const antes = await foto();
    expect((await fabricar({ supplierId: datos.transportadora.id })).error).toMatch(/no pertenece/);
    expect(await foto()).toEqual(antes);
  });

  it("con Laura y 900.000: cargo, producción, proveedora y costo guardados, y nota con quién lo hizo", async () => {
    const antes = await foto();
    sinError(await fabricar({}));
    const despues = await foto();
    expect(despues.combo).toEqual([ctx.lauraId, 900_000]);
    expect(despues.cargos).toEqual([...antes.cargos, [ctx.lauraId, 900_000]]);
    expect(despues.trabajos).toBe(antes.trabajos + 1);
    expect(await prisma.productionJob.count({ where: { orderItemId: ctx.comboItemId } })).toBe(1);
    // La venta y sus abonos no cambian.
    expect(despues.venta).toEqual(antes.venta);
    expect(despues.abonos).toEqual(antes.abonos);

    const nota = await prisma.orderNote.findFirstOrThrow({ where: { orderId: ctx.orderId }, include: { createdBy: true } });
    expect(nota.text).toContain("Proveedora y costo elegidos a mano");
    expect(nota.text).toContain("Laura");
    expect(nota.createdBy.name).toBe("Dueño Prueba");
  });

  it("un producto con proveedora propia sigue rechazando a una proveedora ajena", async () => {
    const antes = await foto();
    const r = await llamar(items.adminConfirmOrderItemAction, {
      orderItemId: ctx.sillaItemId,
      supplierId: ctx.lauraId,
      purchaseCost: "100000",
      fechaFabricacion: sumarDias(todayInColombia(), 10),
    });
    expect(r.error).toMatch(/no pertenece al producto/);
    expect(await foto()).toEqual(antes);
  });
});
