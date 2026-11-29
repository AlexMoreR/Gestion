// Corre con `node --test scripts/costo-ord-114-camilla.test.mjs` (no Vitest).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { COSTO_ACTUAL, COSTO_NUEVO, ORDEN, VENTA, planear } from "./costo-ord-114-camilla.mjs";

const SCRIPT = fileURLToPath(new URL("./costo-ord-114-camilla.mjs", import.meta.url));

const orden = (item = {}, cambios = {}) => ({
  type: "SALE",
  status: "IN_PRODUCTION",
  sale: { code: VENTA, status: "ACTIVE" },
  items: [
    {
      id: "i1",
      quantity: 1,
      purchaseCost: COSTO_ACTUAL,
      confirmedSupplierId: "p20",
      product: { code: "CAV003" },
      confirmedSupplier: { name: "Juan Carlos Camilla Portátiles" },
      ...item,
    },
  ],
  ...cambios,
});
const cargo = (amount = COSTO_ACTUAL) => [{ id: "c1", amount, note: `Compra item - Orden ${ORDEN}` }];
const pagos = (cargado = COSTO_ACTUAL) => [
  { type: "CHARGE", amount: cargado },
  { type: "PAYMENT", amount: 200_000 },
  { type: "PAYMENT", amount: 140_000 },
];

test("370.000 → 340.000: mismo cargo, sin pagos nuevos, deuda 30.000 → 0", () => {
  const plan = planear({ orden: orden(), cargosDeLinea: cargo(), movimientosOF: pagos() });
  assert.equal(plan.estado, "listo");
  assert.equal(plan.cargoId, "c1");
  assert.equal(plan.costoDespues, COSTO_NUEVO);
  assert.equal(plan.cargoDespues, 340_000);
  assert.equal(plan.pagado, 340_000);
  assert.equal(plan.deudaAntes, 30_000);
  assert.equal(plan.deudaDespues, 0);
  assert.equal(plan.quedaPagada, true);
});

test("ya corregida: nada que cambiar", () => {
  const plan = planear({ orden: orden({ purchaseCost: COSTO_NUEVO }), cargosDeLinea: cargo(COSTO_NUEVO), movimientosOF: pagos(COSTO_NUEVO) });
  assert.equal(plan.estado, "ya");
  assert.equal(plan.deudaDespues, 0);
});

test("el cargo de un adicional no cuenta como cargo de compra", () => {
  const cargos = [...cargo(), { id: "c2", amount: 50_000, note: "Adicional: base" }];
  assert.equal(planear({ orden: orden(), cargosDeLinea: cargos, movimientosOF: pagos() }).cargoId, "c1");
});

test("se niega si no es lo esperado", () => {
  const casos = [
    { orden: null, cargosDeLinea: [], movimientosOF: [] },
    { orden: orden({}, { sale: { code: "SAL-00999", status: "ACTIVE" } }), cargosDeLinea: cargo(), movimientosOF: pagos() },
    { orden: orden({}, { status: "CANCELLED" }), cargosDeLinea: cargo(), movimientosOF: pagos() },
    { orden: orden({ confirmedSupplier: { name: "Laura" } }), cargosDeLinea: cargo(), movimientosOF: pagos() },
    { orden: orden({ purchaseCost: 360_000 }), cargosDeLinea: cargo(), movimientosOF: pagos() },
    { orden: orden(), cargosDeLinea: [], movimientosOF: pagos() },
    { orden: orden(), cargosDeLinea: [...cargo(), { id: "c3", amount: 1, note: "otro" }], movimientosOF: pagos() },
    { orden: orden(), cargosDeLinea: cargo(), movimientosOF: [...pagos(), { type: "PAYMENT", amount: 30_001 }] },
  ];
  for (const caso of casos) assert.equal(planear(caso).estado, "error");
});

test("--aplicar sin --tarjeta se niega antes de conectarse", () => {
  const run = spawnSync(process.execPath, [SCRIPT, "--aplicar"], {
    env: { ...process.env, DATABASE_URL: "postgresql://nadie:nada@127.0.0.1:1/no_usar" },
    encoding: "utf8",
  });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /Falta --tarjeta T-xxx/);
  assert.equal(run.stdout, "");
});
