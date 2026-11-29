// Corre con `node --test scripts/corregir-ord-127-combos.test.mjs` (no Vitest).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { COMPRA, COSTO_LOTE, COLOR, detectarPiezas, planearOrden127, repartir } from "./corregir-ord-127-combos.mjs";

const SCRIPT = fileURLToPath(new URL("./corregir-ord-127-combos.mjs", import.meta.url));

const piezas = [
  { id: "divan", code: "CAV002", name: "Diván escualizable", costoCatalogo: 230000 },
  { id: "silla", code: "BUT001", name: "Silla auxiliar corazón", costoCatalogo: 120000 },
];
const meta = JSON.stringify({ _type: "quote-item-meta", color: "Cuerotex Opac" });
const item = (id, productId, unitPrice, extra = {}) => ({
  id,
  quoteItemId: `q-${id}`,
  productId,
  quantity: 1,
  unitPrice,
  fulfillmentMode: "STOCK",
  confirmedAt: null,
  purchaseCost: null,
  stockCostSource: null,
  notes: meta,
  quoteNotes: meta,
  ...extra,
});
const orden = (items) => ({ id: "o127", code: "ORD-00127", status: "RELEASED", devolucionesAbiertas: 0, items });
const unidades = () => [
  { id: "u1", estado: "VENDIDA", color: "negro", saleOrderId: "o119" },
  { id: "u2", estado: "FABRICANDO", color: "rosa", saleOrderId: null },
  { id: "u3", estado: "EN_INVENTARIO", color: null, saleOrderId: null },
];
const base = () => ({
  orden: orden([item("i1", "cmb001", 899999), item("i2", "escalera", 90000)]),
  comboId: "cmb001",
  piezas,
  unidades: unidades(),
  salidas: new Map(),
});

test("el precio se reparte exacto y el costo suma 580.000", () => {
  const plan = planearOrden127(base());
  assert.equal(plan.estado, "listo");
  assert.equal(plan.lineas.reduce((s, l) => s + l.unitPrice * l.quantity, 0), 899999);
  assert.equal(plan.lineas.reduce((s, l) => s + l.purchaseCost, 0), COSTO_LOTE);
  assert.deepEqual(plan.lineas.map((l) => l.productId), ["divan", "silla"]);
  assert.ok(plan.lineas.every((l) => l.stockCostSource === COMPRA && l.notes === meta && l.quoteNotes === meta));
  // La primera pieza se queda con la linea del combo; la escalera no se toca.
  assert.equal(plan.lineas[0].itemId, "i1");
  assert.equal(plan.lineas[1].itemId, null);
  assert.ok(!plan.lineas.some((l) => l.itemId === "i2"));
  assert.deepEqual(plan.unidad, { id: "u3", estadoAntes: "EN_INVENTARIO", color: null, colorDespues: COLOR });
  assert.deepEqual(plan.movimientos.map((m) => [m.productId, m.change, m.note]), [
    ["divan", -1, "Salida por orden ORD-00127"],
    ["silla", -1, "Salida por orden ORD-00127"],
  ]);
});

test("repartir: lo que sobra del redondeo va a la última", () => {
  assert.deepEqual(repartir(100, [1, 1, 1]), [33, 33, 34]);
  assert.equal(repartir(100, [0, 0]), null);
});

test("si las salidas ya existen no se repiten", () => {
  const plan = planearOrden127({ ...base(), salidas: new Map([["divan", 1], ["silla", 1]]) });
  assert.equal(plan.estado, "listo");
  assert.deepEqual(plan.movimientos, []);
});

test("un segundo plan sobre datos ya corregidos da Nada que cambiar", () => {
  const plan = planearOrden127(base());
  const corregidos = orden([
    ...plan.lineas.map((l, i) => item(l.itemId ?? `nuevo${i}`, l.productId, l.unitPrice, { purchaseCost: l.purchaseCost, stockCostSource: l.stockCostSource, confirmedAt: new Date() })),
    item("i2", "escalera", 90000),
  ]);
  const vendidas = unidades().map((u) => (u.id === plan.unidad.id ? { ...u, estado: "VENDIDA", saleOrderId: "o127", color: COLOR } : u));
  const otra = planearOrden127({ ...base(), orden: corregidos, unidades: vendidas, salidas: new Map([["divan", 1], ["silla", 1]]) });
  assert.equal(otra.estado, "nada");
  assert.deepEqual(otra.movimientos, []);
});

test("el plan no trae ningún cargo a la proveedora", () => {
  const texto = JSON.stringify(planearOrden127(base()));
  assert.ok(!/CHARGE|PAYMENT|supplierLedger|cargo/i.test(texto));
});

test("sin unidad en inventario o con la línea ya confirmada, no se toca", () => {
  const sinUnidad = planearOrden127({ ...base(), unidades: unidades().filter((u) => u.estado !== "EN_INVENTARIO") });
  assert.equal(sinUnidad.estado, "error");
  const confirmada = planearOrden127({ ...base(), orden: orden([item("i1", "cmb001", 899999, { confirmedAt: new Date() })]) });
  assert.equal(confirmada.estado, "error");
});

test("detecta el diván y la silla de lo que entró con la compra", () => {
  const productos = [
    { id: "divan", code: "CAV002", name: "Diván escualizable" },
    { id: "silla", code: "BUT001", name: "Silla auxiliar corazón" },
    { id: "escalera", code: "ACV002", name: "Escalera de dos pasos" },
    { id: "otro", code: "CAV009", name: "Diván viejo" },
  ];
  const r = detectarPiezas({ entradas: ["divan", "silla", "escalera"], deLaCompra: ["divan", "silla", "escalera", "otro"], productos });
  assert.deepEqual(r.piezas.map((p) => p.code), ["CAV002", "BUT001"]);
  const dudosa = detectarPiezas({ entradas: ["divan", "otro", "silla"], deLaCompra: ["divan", "otro", "silla"], productos });
  assert.ok(dudosa.error);
});

test("con --aplicar y sin --tarjeta se niega sin conectarse", () => {
  const r = spawnSync(process.execPath, [SCRIPT, "--aplicar"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: "postgresql://x:y@127.0.0.1:1/nada" } });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /--tarjeta/);
});
