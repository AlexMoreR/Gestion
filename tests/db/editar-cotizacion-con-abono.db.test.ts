import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Redireccion, carpetaTemporal, comprobante, llamar, sembrar, sesion } from "./helpers";

// Editar una cotización que ya es venta con abono (nov-2026): la vendedora quita, cambia y agrega productos desde
// el editor. Lo quitado se cancela en la orden (cargo a la proveedora anulado, aviso en la OF, copia en Anulados),
// lo nuevo se agrega, el total y el saldo se recalculan y los abonos no se tocan. Todo o nada.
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
  // Sin caché en las pruebas: lee directo.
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
const { AVISO_PRODUCTO_CANCELADO } = await import("@/lib/sale-item-cancel");

let datos: Awaited<ReturnType<typeof sembrar>>;
const ctx = { quoteId: "", clientId: "", saleId: "", orderId: "", tocadorId: "", espejoId: "", sillaQuoteItemId: "" };

function sinError(resultado: { error: string | null; url: string }) {
  expect(resultado.error, `redirigió con error: ${resultado.url}`).toBeNull();
}

async function vaciarBase() {
  expect(["localhost", "127.0.0.1"]).toContain(new URL(process.env.DATABASE_URL ?? "").hostname);
  const tablas = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tablas.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
}

async function producto(code: string, name: string, price: number) {
  return prisma.product.create({
    data: {
      code,
      name,
      slug: code.toLowerCase(),
      thumbnailUrl: "/sin-foto.png",
      price,
      baseCost: price / 2,
      suppliers: { create: { supplierId: datos.proveedora.id, supplierCost: price / 2, isPreferred: true } },
    },
  });
}

// Las líneas tal cual las manda el editor.
const silla = (unitPrice = 300_000) => ({
  productId: datos.producto.id,
  supplierId: null,
  quantity: 1,
  unitPrice,
  fulfillmentMode: "MANUFACTURE",
  color: "Negro",
});
const tocador = () => ({ productId: ctx.tocadorId, supplierId: null, quantity: 1, unitPrice: 500_000, fulfillmentMode: "MANUFACTURE", color: "Blanco" });
const espejo = () => ({ productId: ctx.espejoId, supplierId: null, quantity: 1, unitPrice: 200_000, fulfillmentMode: "STOCK", color: "Dorado" });

const guardar = (lineas: unknown[], extra: Record<string, unknown> = {}) =>
  llamar(quotes.adminUpdateQuoteFullAction, {
    quoteId: ctx.quoteId,
    clientId: ctx.clientId,
    status: "ACCEPTED",
    returnTo: "/admin/cotizaciones",
    items: lineas,
    ...extra,
  });

/** Lo que no debe moverse si la edición se rechaza. */
async function foto() {
  const [sale, quote, order, pagos, cargos] = await Promise.all([
    prisma.sale.findUniqueOrThrow({ where: { id: ctx.saleId } }),
    prisma.quote.findUniqueOrThrow({ where: { id: ctx.quoteId }, include: { items: { orderBy: { id: "asc" } } } }),
    prisma.order.findUniqueOrThrow({ where: { id: ctx.orderId }, include: { items: { orderBy: { id: "asc" } } } }),
    prisma.salePayment.findMany({ orderBy: { id: "asc" } }),
    prisma.supplierLedgerEntry.findMany({ where: { type: "CHARGE" }, orderBy: { id: "asc" } }),
  ]);
  return {
    ventaTotal: Number(sale.total),
    ventaEstado: sale.status,
    cotizacionTotal: Number(quote.total),
    lineasCotizacion: quote.items.map((i) => i.id),
    ordenTotal: Number(order.total),
    lineasOrden: order.items.map((i) => i.id),
    pagos: pagos.map((p) => [p.id, Number(p.amount)]),
    cargos: cargos.map((c) => [c.id, Number(c.amount)]),
    anulados: await prisma.registroAnulado.count(),
  };
}

beforeAll(async () => {
  carpetaTemporal();
  await vaciarBase();
  datos = await sembrar();
  ctx.tocadorId = (await producto("TOC-PRUEBA", "Tocador prueba", 500_000)).id;
  ctx.espejoId = (await producto("ESP-PRUEBA", "Espejo prueba", 200_000)).id;
  sinError(
    await llamar(quotes.adminCreateQuoteAction, {
      clientId: "",
      name: "Clienta Prueba",
      email: "clienta@prueba.local",
      phone: "3000000002",
      address: "Calle 1 # 2-3",
      document: "",
      neighborhood: "",
      city: "Cali",
      department: "Valle del Cauca",
      items: [silla(), tocador()],
    }),
  );
  const quote = await prisma.quote.findFirstOrThrow({ orderBy: { createdAt: "desc" }, include: { items: true } });
  ctx.quoteId = quote.id;
  ctx.clientId = quote.clientId;
  ctx.sillaQuoteItemId = quote.items.find((i) => i.productId === datos.producto.id)!.id;
  // La clienta pagó el 50 %: 400.000 de 800.000.
  sinError(
    await llamar(sales.adminCreateSaleFromQuoteAction, {
      quoteId: quote.id,
      paymentMethod: "ANTICIPO_50_50",
      paymentReceiptAmounts: "400000",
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
  // Las dos confirmadas en fabricación con la proveedora: quedan en su OF.
  for (const item of order.items) {
    sinError(
      await llamar(items.adminConfirmOrderItemAction, {
        orderItemId: item.id,
        supplierId: datos.proveedora.id,
        purchaseCost: String(Number(item.unitPrice) / 2),
        fechaFabricacion: sumarDias(todayInColombia(), 10),
      }),
    );
  }
});

afterAll(async () => {
  await vaciarBase();
  await prisma.$disconnect();
});

describe("editar una cotización con abono", () => {
  it("arranca con 800.000, un abono de 400.000 y los dos productos en la OF", async () => {
    const antes = await foto();
    expect(antes.ventaTotal).toBe(800_000);
    expect(antes.pagos.map(([, monto]) => monto)).toEqual([400_000]);
    expect(antes.cargos).toHaveLength(2);
    expect(await prisma.manufacturingOrder.count({ where: { orderId: ctx.orderId } })).toBe(1);
  });

  it("quitar sin motivo o sin aceptar el aviso de la OF se rechaza y no cambia nada", async () => {
    const antes = await foto();
    expect((await guardar([silla(), espejo()], { motivoCambio: "no", aceptaOFCambio: "1" })).error).toMatch(/mínimo 3/);
    expect((await guardar([silla(), espejo()], { motivoCambio: "Ya no quiere el tocador" })).error).toMatch(/OF/);
    expect(await foto()).toEqual(antes);
  });

  it("con la orden entregada no se edita", async () => {
    await prisma.order.update({ where: { id: ctx.orderId }, data: { status: "COMPLETED" } });
    const antes = await foto();
    const r = await guardar([silla(), espejo()], { motivoCambio: "Ya no quiere el tocador", aceptaOFCambio: "1" });
    expect(r.error).toMatch(/entregó/);
    expect(await foto()).toEqual(antes);
    await prisma.order.update({ where: { id: ctx.orderId }, data: { status: "IN_PRODUCTION" } });
  });

  it("quita el tocador y agrega un espejo: total 500.000, abono intacto, saldo 100.000 y todo queda anotado", async () => {
    const pagosAntes = await prisma.salePayment.findMany();
    const r = await guardar([silla(), espejo()], { motivoCambio: "Ya no quiere el tocador", aceptaOFCambio: "1" });
    sinError(r);
    expect(r.url.startsWith("/admin/cotizaciones?")).toBe(true);
    expect(new URL(r.url, "http://local").searchParams.get("enviar")).toBe(ctx.quoteId);
    expect(r.ok).toContain("Saldo $100.000");

    const sale = await prisma.sale.findUniqueOrThrow({ where: { id: ctx.saleId } });
    expect(Number(sale.total)).toBe(500_000);
    expect(sale.status).toBe("ACTIVE");
    expect(await prisma.salePayment.findMany()).toEqual(pagosAntes);

    // La silla no se tocó (misma línea); el tocador se fue y el espejo entró en la cotización y en la orden.
    const quote = await prisma.quote.findUniqueOrThrow({ where: { id: ctx.quoteId }, include: { items: true } });
    expect(Number(quote.total)).toBe(500_000);
    expect(quote.items.map((i) => i.productId).sort()).toEqual([datos.producto.id, ctx.espejoId].sort());
    expect(quote.items.some((i) => i.id === ctx.sillaQuoteItemId)).toBe(true);
    const order = await prisma.order.findUniqueOrThrow({ where: { id: ctx.orderId }, include: { items: true } });
    expect(Number(order.total)).toBe(500_000);
    expect(order.items.map((i) => i.productId).sort()).toEqual([datos.producto.id, ctx.espejoId].sort());

    // El tocador: copia en Anulados con el motivo, cargo con la proveedora anulado y aviso en la OF.
    const anulados = await prisma.registroAnulado.findMany({ where: { tabla: { in: ["OrderItem", "QuoteItem"] } } });
    expect(anulados).toHaveLength(2);
    expect(anulados.every((a) => a.motivo.includes("Ya no quiere el tocador"))).toBe(true);
    expect(await prisma.supplierLedgerEntry.count({ where: { orderId: ctx.orderId, type: "CHARGE" } })).toBe(1);
    const aviso = await prisma.avisoColorOF.findFirstOrThrow({ where: { manufacturingOrder: { orderId: ctx.orderId } } });
    expect(aviso.colorNuevo).toBe(AVISO_PRODUCTO_CANCELADO);
    expect(aviso.producto).toBe("Tocador prueba");

    // Una sola nota y una sola entrada en la bitácora: quién, qué quitó y agregó, y el total antes y después.
    const notas = await prisma.orderNote.findMany({ where: { orderId: ctx.orderId } });
    expect(notas).toHaveLength(1);
    expect(notas[0].text).toContain("Motivo: Ya no quiere el tocador.");
    expect(notas[0].text).toContain("Quitó: Tocador prueba.");
    expect(notas[0].text).toContain("Agregó: Espejo prueba.");
    expect(notas[0].text).toContain("Total: antes $800.000 → ahora $500.000 · Abonado $400.000 · Saldo $100.000");
    const log = await prisma.activityLog.findFirstOrThrow({ where: { entityType: "QUOTE", summary: { startsWith: "Editó la cotización" } } });
    expect(log.actorId).toBe(datos.admin.id);
    expect(log.entityId).toBe(ctx.quoteId);
    const before = log.before as { ventaTotal: number; lineas: { producto: string }[] };
    const after = log.after as { ventaTotal: number; lineas: { producto: string }[] };
    expect(before.ventaTotal).toBe(800_000);
    expect(after.ventaTotal).toBe(500_000);
    expect(before.lineas.map((l) => l.producto).sort()).toEqual(["Silla prueba", "Tocador prueba"]);
    expect(after.lineas.map((l) => l.producto).sort()).toEqual(["Espejo prueba", "Silla prueba"]);
  });

  it("si el nuevo total queda por debajo de lo abonado, queda saldo a favor y el abono no se toca", async () => {
    const pagosAntes = await prisma.salePayment.findMany();
    const r = await guardar([silla(100_000), espejo()], { motivoCambio: "Descuento pactado en la silla", aceptaOFCambio: "1" });
    sinError(r);
    const sale = await prisma.sale.findUniqueOrThrow({ where: { id: ctx.saleId } });
    expect(Number(sale.total)).toBe(300_000);
    expect(await prisma.salePayment.findMany()).toEqual(pagosAntes);
    expect(r.ok).toContain("Saldo a favor de la clienta $100.000");
    const nota = await prisma.orderNote.findFirstOrThrow({ where: { orderId: ctx.orderId }, orderBy: { createdAt: "desc" } });
    expect(nota.text).toContain("Total: antes $500.000 → ahora $300.000 · Abonado $400.000 · Saldo a favor de la clienta $100.000");
  });

  it("guardar sin cambiar productos no cancela nada (solo notas)", async () => {
    const antes = await foto();
    sinError(await guardar([silla(100_000), espejo()], { notes: "Entregar en la tarde" }));
    expect(await foto()).toEqual(antes);
    expect((await prisma.quote.findUniqueOrThrow({ where: { id: ctx.quoteId } })).notes).toBe("Entregar en la tarde");
  });
});
