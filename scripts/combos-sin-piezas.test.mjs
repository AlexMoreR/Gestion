// Corre con `node --test scripts/combos-sin-piezas.test.mjs` (no Vitest).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { elegirPiezas, faltanPiezas, planCmb001 } from "./combos-sin-piezas.mjs";

const SCRIPT = fileURLToPath(new URL("./combos-sin-piezas.mjs", import.meta.url));
const sinPiezas = { isBundle: false, components: [] };

test("faltanPiezas: mismos casos que src/lib/combo.test.ts", () => {
  assert.equal(faltanPiezas({ code: "CMB099", name: "KIT PRUEBA", ...sinPiezas }), true);
  assert.equal(faltanPiezas({ code: "BMV013", name: "COMBO MESA", ...sinPiezas }), true);
  assert.equal(faltanPiezas({ code: "ACV001", name: "KITCHEN", ...sinPiezas }), false);
  assert.equal(faltanPiezas({ code: "SIL001", name: "SILLA FLOR", ...sinPiezas }), false);
  assert.equal(faltanPiezas({ code: "CMB099", name: "KIT PRUEBA", isBundle: true, components: [{ quantity: 1 }] }), true);
  assert.equal(faltanPiezas({ code: "CMB099", name: "KIT PRUEBA", isBundle: true, components: [{ quantity: 2 }] }), false);
  assert.equal(faltanPiezas({ code: "CMB099", name: "KIT PRUEBA", isBundle: true, components: [{ quantity: 1 }, { quantity: 1 }] }), false);
  assert.equal(faltanPiezas({ code: "CMB099", name: "KIT PRUEBA", isBundle: false, components: [{ quantity: 2 }] }), true);
});

const divan = { id: "divan", code: "CAV002", name: "Diván escualizable", isBundle: false };
const silla = { id: "silla", code: "BUT001", name: "Silla auxiliar corazón", isBundle: false };
const combo = (extra = {}) => ({ id: "cmb001", code: "CMB001", isBundle: false, components: [], ...extra });

test("planCmb001: marca combo y crea diván + silla; aplicado da nada", () => {
  const plan = planCmb001({ combo: combo(), divan, silla });
  assert.equal(plan.estado, "listo");
  assert.equal(plan.marcarCombo, true);
  assert.deepEqual(plan.crear.map((c) => [c.childId, c.quantity, c.sortOrder]), [["divan", 1, 0], ["silla", 1, 1]]);
  const aplicado = combo({ isBundle: true, components: plan.crear.map((c) => ({ childId: c.childId, quantity: c.quantity })) });
  assert.equal(planCmb001({ combo: aplicado, divan, silla }).estado, "nada");
  // Solo falta la silla: crea solo esa, sin repetir el diván.
  const medio = planCmb001({ combo: combo({ isBundle: true, components: [{ childId: "divan", quantity: 1 }] }), divan, silla });
  assert.deepEqual(medio.crear.map((c) => c.childId), ["silla"]);
  assert.equal(medio.marcarCombo, false);
});

test("planCmb001: se frena con pieza ajena, pieza combo, diván que no es CAV002 o el mismo CMB001", () => {
  const ajena = planCmb001({ combo: combo({ components: [{ childId: "escalera", code: "ACV002", quantity: 1 }] }), divan, silla });
  assert.equal(ajena.estado, "error");
  assert.match(ajena.motivo, /ACV002.*a mano/);
  assert.equal(planCmb001({ combo: combo(), divan, silla: { ...silla, isBundle: true } }).estado, "error");
  assert.equal(planCmb001({ combo: combo(), divan: { ...divan, code: "CAV003" }, silla }).estado, "error");
  assert.equal(planCmb001({ combo: combo(), divan, silla: { ...silla, id: "cmb001" } }).estado, "error");
  assert.equal(planCmb001({ combo: combo({ components: [{ childId: "divan", quantity: 2 }] }), divan, silla }).estado, "error");
});

test("elegirPiezas: compra, orden de respaldo y se frena si no coinciden", () => {
  const ok = { piezas: [divan, silla] };
  assert.deepEqual(elegirPiezas({ compra: ok, orden: null }), ok);
  assert.deepEqual(elegirPiezas({ compra: { error: "x" }, orden: ok }), ok);
  assert.deepEqual(elegirPiezas({ compra: ok, orden: ok }), ok);
  const otraSilla = { piezas: [divan, { ...silla, id: "silla2", code: "BUT009" }] };
  assert.match(elegirPiezas({ compra: ok, orden: otraSilla }).error, /no coinciden.*a mano/);
  assert.ok(elegirPiezas({ compra: null, orden: null }).error);
});

test("--aplicar sin tarjeta se niega antes de conectarse", () => {
  const r = spawnSync(process.execPath, [SCRIPT, "--aplicar"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: "postgresql://x:x@127.0.0.1:1/x" } });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /Falta --tarjeta/);
});
