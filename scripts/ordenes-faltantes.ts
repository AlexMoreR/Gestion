// Ventas (no canceladas) que quedaron sin orden de venta (caso SAL-133). Simulacion por defecto:
// lista cada una y que haria. Con --aplicar --tarjeta T-xxx crea la orden con la MISMA logica que la
// app al crear la venta (crearOrdenSiHaceFalta) y firma con scripts/firma.mjs. No toca dinero,
// abonos ni stock. Las que no se pueden crear solas (sin productos, o con Combo Camillas, que
// necesita la OF de Laura) se listan para revision y no se tocan.
//   npm run ordenes:faltantes                                   # simulacion
//   npm run ordenes:faltantes -- --aplicar --tarjeta T-xxx      # escribe
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { crearOrdenSiHaceFalta } from "../src/modules/ventas/application/crear-orden-venta";
import { exigirTarjeta, firmar } from "./firma.mjs";

async function main() {
  const tarjeta = exigirTarjeta();
  if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL (en el entorno o en .env).");
  console.log(`${tarjeta ? `APLICANDO (${tarjeta})` : "SIMULACION (no se escribe nada)"}\n`);

  const ventas = await prisma.sale.findMany({
    where: { order: null, status: { not: "CANCELLED" } },
    orderBy: { code: "asc" },
    select: { id: true, code: true, status: true, paymentMethod: true, client: { select: { name: true } } },
  });
  const actor = await prisma.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true } });
  if (!actor) throw new Error("No hay un usuario ADMIN para firmar las ordenes.");

  const creadas: string[] = [];
  const paraRevision: string[] = [];
  for (const venta of ventas) {
    const detalle = `${venta.code} · ${venta.client?.name ?? "sin cliente"} · ${venta.paymentMethod ?? "sin forma de pago"} · ${venta.status}`;
    try {
      // Siempre dentro de una transaccion: en simulacion se deshace al final.
      const codigo = await prisma.$transaction(async (tx) => {
        const orden = await crearOrdenSiHaceFalta(tx, venta.id, actor.id);
        if (!tarjeta) throw Object.assign(new Error("simulacion"), { orden });
        if (orden) await firmar(tx, { script: "ordenes-faltantes", tarjeta, entityCode: venta.code, resumen: `Creó la orden ${orden} de la venta ${venta.code} que no tenía` });
        return orden;
      }, { timeout: 60_000 }).catch((e) => {
        if (e instanceof Error && e.message === "simulacion") return (e as Error & { orden: string | null }).orden ?? null;
        throw e;
      });
      if (codigo) {
        creadas.push(detalle);
        console.log(`${tarjeta ? "CREADA" : "Se crearia"} ${codigo}: ${detalle}`);
      } else {
        paraRevision.push(detalle);
        console.log(`REVISAR (sin productos o con combo): ${detalle}`);
      }
    } catch (error) {
      paraRevision.push(detalle);
      console.log(`REVISAR (${error instanceof Error ? error.message : error}): ${detalle}`);
    }
  }
  console.log(`\nVentas sin orden: ${ventas.length} · ${tarjeta ? "creadas" : "se crearian"}: ${creadas.length} · para revision: ${paraRevision.length}`);
}

main()
  .catch((error) => {
    console.error("Error:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    process.exit();
  });
