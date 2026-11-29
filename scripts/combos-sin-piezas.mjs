// Chequeo de combos sin piezas (nov-2026, ORD-127 parte 2).
//
// Sin --aplicar (solo lee): lista los productos que parecen combo y no estan bien armados, con la misma regla de
// `faltanPiezasCombo` de src/lib/combo.ts, y muestra el plan para CMB001.
// Con --aplicar --tarjeta T-xxx: define SOLO CMB001 = 1 divan CAV002 + 1 silla auxiliar (sin escalera: la ACV002 va
// como linea aparte), en una transaccion, y firma en ActivityLog. Los demas combos sin piezas solo salen en el
// informe: se definen en otra tarjeta con el dato del dueno.
//
// La silla se toma de lo que uso la parte 1 (scripts/corregir-ord-127-combos.mjs): las piezas que entraron con el
// codigo de la compra ORD-00116 o, si no, las lineas de la ORD-00127 con costo de la ORD-00116. Si las dos fuentes
// no coinciden, o no se encuentra exactamente un divan y una silla, se frena: nunca inventa una pieza.
// No toca ventas, cotizaciones, inventario, dinero, la confirmacion por Stock ni el FIFO.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { exigirTarjeta, firmar } from "./firma.mjs";
import { money } from "./corregir-combos-lote-ord-116.mjs";
import { COMPRA, ORDEN, detectarPiezas } from "./corregir-ord-127-combos.mjs";

export const COMBO = "CMB001";
export const DIVAN = "CAV002";
export const NOTA_OTROS = "definir en otra tarjeta con el dato del dueño";

// Copia de `pareceCombo` de src/lib/combo.ts (el .mjs no puede importar TS): si cambia alla, cambiar aca.
export function pareceCombo(code, name) {
  if (String(code ?? "").trim().toUpperCase().startsWith("CMB")) return true;
  return /(?<!\p{L})(combo|kit)(?!\p{L})/iu.test(name ?? "");
}

/** Copia de `faltanPiezasCombo` de src/lib/combo.ts: parece combo y no esta marcado o sus piezas suman < 2 unidades. */
export function faltanPiezas(product) {
  if (!pareceCombo(product.code, product.name)) return false;
  const unidades = (product.components ?? []).reduce((sum, c) => sum + Math.max(0, c.quantity), 0);
  return !product.isBundle || unidades < 2;
}

const nombre = (p) => `${p.code ?? ""} ${p.name ?? ""}`.trim();

/**
 * Regla pura: el divan y la silla para CMB001. `compra` y `orden` son lo que devuelve `detectarPiezas` con cada
 * fuente ({ piezas: [divan, silla] } o { error }), o null si esa fuente no tiene datos.
 */
export function elegirPiezas({ compra, orden }) {
  const ok = (r) => r && !r.error;
  if (ok(compra) && ok(orden)) {
    const iguales = compra.piezas.every((p, i) => p.id === orden.piezas[i].id);
    if (!iguales) {
      return {
        error: `las piezas de la ${COMPRA} (${compra.piezas.map(nombre).join(" + ")}) no coinciden con las de la ${ORDEN} (${orden.piezas.map(nombre).join(" + ")}); revísalo a mano`,
      };
    }
    return { piezas: compra.piezas };
  }
  if (ok(compra)) return { piezas: compra.piezas };
  if (ok(orden)) return { piezas: orden.piezas };
  const motivos = [compra?.error && `${COMPRA}: ${compra.error}`, orden?.error && `${ORDEN}: ${orden.error}`].filter(Boolean);
  return { error: `no se encontraron el diván y la silla (${motivos.join("; ") || "sin datos en la compra ni en la orden"})` };
}

/**
 * Regla pura: que cambiar en CMB001. No escribe nada.
 * @param {{ combo: { id: string, code: string, isBundle: boolean, components: Array<{ childId: string, quantity: number, code?: string | null }> },
 *   divan: { id: string, code: string | null, name: string, isBundle: boolean },
 *   silla: { id: string, code: string | null, name: string, isBundle: boolean } }} input
 */
export function planCmb001({ combo, divan, silla }) {
  const error = (motivo) => ({ estado: "error", motivo });
  if (divan.code !== DIVAN) return error(`el diván detectado es ${nombre(divan)}, no ${DIVAN}`);
  if (divan.id === silla.id) return error("el diván y la silla son el mismo producto");
  for (const p of [divan, silla]) {
    if (p.id === combo.id) return error(`${nombre(p)} es el mismo ${COMBO}`);
    if (p.isBundle) return error(`${nombre(p)} es un combo: un combo no puede ser pieza de otro`);
  }
  const piezas = [divan, silla];
  const ajenas = combo.components.filter((c) => !piezas.some((p) => p.id === c.childId));
  if (ajenas.length > 0) return error(`${COMBO} ya tiene otra pieza (${ajenas.map((c) => c.code ?? c.childId).join(", ")}); revísalo a mano`);
  const malas = combo.components.filter((c) => c.quantity !== 1);
  if (malas.length > 0) return error(`${COMBO} ya tiene una pieza con ${malas[0].quantity} unidades; revísalo a mano`);

  const crear = piezas
    .filter((p) => !combo.components.some((c) => c.childId === p.id))
    .map((p, i) => ({ childId: p.id, nombre: nombre(p), quantity: 1, sortOrder: combo.components.length + i }));
  const marcarCombo = !combo.isBundle;
  if (crear.length === 0 && !marcarCombo) return { estado: "nada", crear, marcarCombo };
  return { estado: "listo", crear, marcarCombo };
}

/** Lineas que se imprimen para el plan de CMB001. */
export function lineasDelPlan(plan, piezas) {
  if (plan.estado === "error") return [`${COMBO}: NO SE TOCA — ${plan.motivo}.`];
  if (plan.estado === "nada") return [`${COMBO}: Nada que cambiar: ya tiene sus piezas (${piezas.map((p) => `1 × ${p.code}`).join(" + ")}).`];
  const partes = [];
  if (plan.marcarCombo) partes.push("marcar combo");
  partes.push(`piezas ${piezas.map((p) => `1 × ${nombre(p)}`).join(" + ")}`);
  const salida = [`${COMBO}: ${partes.join("; ")}`];
  for (const c of plan.crear) salida.push(`  + crear pieza ${c.nombre} × ${c.quantity}`);
  return salida;
}

async function main() {
  const argv = process.argv;
  const aplicar = argv.includes("--aplicar");
  const tarjeta = exigirTarjeta(argv); // antes de conectarse a la base

  if (!process.env.DATABASE_URL) {
    try {
      const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
      const match = env.match(/^DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/m);
      if (match) process.env.DATABASE_URL = match[1];
    } catch {
      // sin .env: se confia en el entorno
    }
  }
  const [{ PrismaClient }, { PrismaPg }, { Pool }] = await Promise.all([
    import("@prisma/client"),
    import("@prisma/adapter-pg"),
    import("pg"),
  ]);
  const prisma = new PrismaClient({ adapter: new PrismaPg(new Pool({ connectionString: process.env.DATABASE_URL })) });

  try {
    // 1) Informe: todo lo que parece combo y no esta bien armado.
    const productos = await prisma.product.findMany({
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true, isBundle: true, bundleComponents: { select: { quantity: true, child: { select: { code: true } } } } },
    });
    const sinPiezas = productos.filter((p) => faltanPiezas({ ...p, components: p.bundleComponents }));
    const stocks = await prisma.inventoryMovement.groupBy({ by: ["productId"], where: { productId: { in: sinPiezas.map((p) => p.id) } }, _sum: { change: true } });
    const stockDe = (id) => stocks.find((s) => s.productId === id)?._sum.change ?? 0;
    console.log(`Combos sin piezas: ${sinPiezas.length}`);
    for (const p of sinPiezas) {
      const piezas = p.bundleComponents.map((c) => `${c.quantity} × ${c.child.code}`).join(" + ") || "ninguna";
      const nota = p.code === COMBO ? "" : ` — ${NOTA_OTROS}`;
      console.log(`  - ${nombre(p)} · combo: ${p.isBundle ? "sí" : "no"} · piezas: ${piezas} · stock: ${stockDe(p.id)}${nota}`);
    }

    // 2) Piezas de CMB001: de la compra ORD-00116 (como la parte 1) y de las lineas de la ORD-00127.
    const comboRow = productos.find((p) => p.code === COMBO);
    if (!comboRow) throw new Error(`No existe el producto ${COMBO}. No se tocó nada.`);
    const datos = (ids) => prisma.product.findMany({ where: { id: { in: [...new Set(ids)] } }, select: { id: true, code: true, name: true, isBundle: true } });

    let compra = null;
    const compraRow = await prisma.order.findUnique({ where: { code: COMPRA }, select: { id: true, type: true, purchaseCode: true, items: { select: { productId: true } } } });
    if (compraRow?.type === "PURCHASE" && compraRow.purchaseCode) {
      const entradas = await prisma.inventoryMovement.groupBy({ by: ["productId"], where: { type: "IN", purchaseCode: compraRow.purchaseCode } });
      const combosLote = await prisma.compraUnidad.groupBy({ by: ["productId"], where: { orderId: compraRow.id } });
      const componentes = await prisma.productComponent.findMany({ where: { parentId: { in: combosLote.map((c) => c.productId) } }, select: { childId: true } });
      const deLaCompra = [...compraRow.items.map((i) => i.productId), ...componentes.map((c) => c.childId)];
      const ids = entradas.map((e) => e.productId);
      compra = detectarPiezas({ entradas: ids, deLaCompra, productos: await datos([...ids, ...deLaCompra]) });
    }
    let orden = null;
    const ordenRow = await prisma.order.findUnique({ where: { code: ORDEN }, select: { items: { where: { stockCostSource: COMPRA }, select: { productId: true } } } });
    if (ordenRow && ordenRow.items.length > 0) {
      const ids = ordenRow.items.map((i) => i.productId);
      orden = detectarPiezas({ entradas: ids, deLaCompra: ids, productos: await datos(ids) });
    }
    const elegidas = elegirPiezas({ compra, orden });
    if (elegidas.error) {
      console.log(`\n${COMBO}: NO SE TOCA — ${elegidas.error}.`);
      process.exitCode = 1;
      return;
    }
    const [divan, silla] = elegidas.piezas;

    const cargarCombo = async (db) => {
      const row = await db.product.findUnique({ where: { id: comboRow.id }, select: { id: true, code: true, isBundle: true, bundleComponents: { select: { childId: true, quantity: true, child: { select: { code: true } } } } } });
      return { id: row.id, code: row.code, isBundle: row.isBundle, components: row.bundleComponents.map((c) => ({ childId: c.childId, quantity: c.quantity, code: c.child.code })) };
    };
    const plan = planCmb001({ combo: await cargarCombo(prisma), divan, silla });
    console.log("");
    for (const linea of lineasDelPlan(plan, [divan, silla])) console.log(linea);
    if (stockDe(comboRow.id) !== 0) console.log(`  OJO: ${COMBO} tiene stock a su propio nombre (${stockDe(comboRow.id)}); el script no mueve inventario.`);

    if (!aplicar) {
      console.log("\nSIMULACIÓN: no se escribió nada. Usa --aplicar --tarjeta T-xxx para escribir.");
      if (plan.estado === "error") process.exitCode = 1;
      return;
    }
    if (plan.estado !== "listo") {
      console.log("\nNada que cambiar.");
      if (plan.estado === "error") process.exitCode = 1;
      return;
    }

    await prisma.$transaction(async (tx) => {
      // Candado y se vuelve a planear adentro: si algo cambio desde la simulacion, se frena.
      await tx.$queryRaw`SELECT "id" FROM "Product" WHERE "id" = ${comboRow.id} FOR UPDATE`;
      const otra = planCmb001({ combo: await cargarCombo(tx), divan, silla });
      if (otra.estado !== "listo") throw new Error(`Cambió desde la simulación (${otra.motivo ?? otra.estado}). No se escribió nada.`);
      // Mismas columnas que guarda Editar producto (product-actions.ts): parentId, childId, quantity, sortOrder; sin alternas.
      for (const c of otra.crear) {
        await tx.productComponent.create({ data: { parentId: comboRow.id, childId: c.childId, quantity: c.quantity, sortOrder: c.sortOrder } });
      }
      if (otra.marcarCombo) await tx.product.update({ where: { id: comboRow.id }, data: { isBundle: true } });
      await firmar(tx, {
        script: "combos-sin-piezas",
        tarjeta,
        entityCode: COMBO,
        resumen: `Definió ${COMBO} = 1 × ${nombre(divan)} + 1 × ${nombre(silla)} (sin escalera)${otra.marcarCombo ? "; marcado como combo" : ""}`,
        after: { productId: comboRow.id, marcarCombo: otra.marcarCombo, crear: otra.crear },
      });
    });

    const despues = await cargarCombo(prisma);
    console.log(`\nListo: ${COMBO} combo: ${despues.isBundle ? "sí" : "no"} · piezas: ${despues.components.length}.`);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message ?? error);
    process.exit(1);
  });
}
