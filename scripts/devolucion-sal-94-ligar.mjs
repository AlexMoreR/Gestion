// Correccion de UNA SOLA VEZ (30-nov-2026): la devolucion de 637.500 a Carolina Clavijo (SAL-00094, anulada) del
// 20-nov desde 5-Bancolombia Gladys se registro como movimiento manual, sin ligar a la venta. Por eso la tarjeta
// «Venta anulada» decia «Falta devolver 637.500» aunque ya se devolvio todo (la otra mitad se registro el 30-nov).
//
// Que hace: le pone saleId de la SAL-00094 a ESE movimiento. No cambia monto, cuenta ni fecha: el saldo de Gladys
// y Balances no se mueven. Se niega si con eso lo devuelto pasa de lo pagado.
//
// Por defecto SOLO SIMULA. Escribe unicamente con --aplicar --tarjeta T-xxx (firma en ActivityLog).
import { readFileSync } from "node:fs";
import { exigirTarjeta, firmar } from "./firma.mjs";

const VENTA = "SAL-00094";
const MOVIMIENTO = "cmwwi0she000c28o10petexht";
const MONTO = 637_500;
const money = (n) => `$${Math.round(n).toLocaleString("es-CO")}`;

const aplicar = process.argv.includes("--aplicar");
const tarjeta = exigirTarjeta(process.argv);
if (!process.env.DATABASE_URL) {
  try {
    const m = readFileSync(new URL("../.env", import.meta.url), "utf8").match(/^DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/m);
    if (m) process.env.DATABASE_URL = m[1];
  } catch {
    // sin .env: se confia en el entorno
  }
}
const [{ PrismaClient }, { PrismaPg }, { Pool }] = await Promise.all([import("@prisma/client"), import("@prisma/adapter-pg"), import("pg")]);
const prisma = new PrismaClient({ adapter: new PrismaPg(new Pool({ connectionString: process.env.DATABASE_URL })) });

try {
  const venta = await prisma.sale.findUnique({ where: { code: VENTA }, select: { id: true, status: true, downPaymentAmount: true } });
  const mov = await prisma.accountMovement.findUnique({ where: { id: MOVIMIENTO }, select: { type: true, amount: true, saleId: true, note: true } });
  if (!venta || venta.status !== "CANCELLED") throw new Error(`${VENTA} no existe o no está anulada. No se toca.`);
  if (!mov || mov.type !== "OUT" || Number(mov.amount) !== MONTO) throw new Error("El movimiento no es la salida de 637.500. No se toca.");
  if (mov.saleId === venta.id) {
    console.log("Nada que cambiar: ya está ligado a la venta.");
  } else if (mov.saleId) {
    throw new Error("El movimiento ya está ligado a otra venta. No se toca.");
  } else {
    const ligados = await prisma.accountMovement.aggregate({ where: { saleId: venta.id, type: "OUT" }, _sum: { amount: true } });
    const devuelto = Number(ligados._sum.amount ?? 0);
    const pagado = Number(venta.downPaymentAmount);
    console.log(`Pagado ${money(pagado)} · devuelto (ligado) ${money(devuelto)} → ${money(devuelto + MONTO)} · falta devolver ${money(pagado - devuelto - MONTO)}`);
    if (devuelto + MONTO > pagado + 0.5) throw new Error("Lo devuelto pasaría de lo pagado. No se toca.");
    if (!aplicar) {
      console.log("SIMULACIÓN: no se escribió nada.");
    } else {
      await prisma.$transaction(async (tx) => {
        await tx.accountMovement.update({ where: { id: MOVIMIENTO }, data: { saleId: venta.id } });
        await firmar(tx, {
          script: "devolucion-sal-94-ligar",
          tarjeta,
          entityCode: VENTA,
          resumen: `Ligó a ${VENTA} la devolución manual de ${money(MONTO)} del 20-nov (5-Bancolombia Gladys). Sin cambios de monto, cuenta ni fecha.`,
          after: { accountMovementId: MOVIMIENTO, saleId: venta.id },
        });
      });
      console.log("Listo: devolución ligada.");
    }
  }
} finally {
  await prisma.$disconnect();
}
