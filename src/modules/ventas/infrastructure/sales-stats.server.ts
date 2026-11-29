// Datos del panel de arriba de Ventas (solo lectura). Cada número sale de donde ya se calcula: ventas que cuentan y su
// fecha (Balances), gastos (Gastos), dinero hoy (Balances → Dinero hoy) y retención en la fuente (Retenciones).
import "server-only";
import { colombiaDayKey, colombiaDayRange, colombiaMonthRange, todayInColombia } from "@/lib/colombia-time";
import { getMoneyWithoutAccount } from "@/modules/balances/infrastructure/prisma-money-without-account";
import { createPrismaBalancesRepository } from "@/modules/balances/infrastructure/prisma-balances-repository";
import { createPrismaExpensesRepository } from "@/modules/expenses/infrastructure/prisma-expenses-repository";
import { getCashPositionUseCase } from "@/modules/nomina/application/use-cases";
import { periodosComparables, sumarDiasClave, type RangoDias } from "@/modules/ventas/domain/sales-stats";
import { getWithholdingReport } from "@/modules/ventas/infrastructure/prisma-withholdings";

export type ComparadoMes = { actual: number; anterior: number };

export type SalesStats = {
  hoy: string;
  /** Mes en curso hasta hoy y los mismos días del mes pasado. */
  periodos: { actual: RangoDias; anterior: RangoDias };
  ventas: ComparadoMes;
  cantidadVentas: ComparadoMes;
  gastos: ComparadoMes;
  retenciones: ComparadoMes;
  saldoHoy: number;
  /** Ventas que cuentan de los últimos 12 meses (fecha en que cuentan en Balances), para el gráfico. */
  serie: { fecha: string; monto: number }[];
};

const rango = (r: RangoDias) => ({ from: colombiaDayRange(r.desde).start, to: colombiaDayRange(r.hasta).end });

export async function loadSalesStats(): Promise<SalesStats> {
  const hoy = todayInColombia();
  const periodos = periodosComparables(hoy);
  const balances = createPrismaBalancesRepository();
  const gastos = createPrismaExpensesRepository();
  const dentro = (fecha: Date, r: RangoDias) => {
    const dia = colombiaDayKey(fecha);
    return dia >= r.desde && dia <= r.hasta;
  };

  const retencionesDe = async (r: RangoDias) =>
    (await getWithholdingReport(r.desde.slice(0, 7))).rows.filter((row) => dentro(row.date, r)).reduce((s, row) => s + row.amount, 0);

  // Ventas de los últimos 12 meses, por páginas (máx. 500 por página).
  const serieDesde = colombiaMonthRange(sumarDiasClave(`${hoy.slice(0, 7)}-15`, -335).slice(0, 7)).start;
  const periodoSerie = { from: serieDesde, to: colombiaDayRange(hoy).end };
  const cargarSerie = async () => {
    const filas: { fecha: string; monto: number }[] = [];
    for (let page = 1; page <= 20; page += 1) {
      const res = await balances.listProfitReport({ page, pageSize: 500, sortBy: "date", sortDirection: "asc", period: periodoSerie });
      filas.push(...res.items.map((i) => ({ fecha: i.createdAt.toISOString(), monto: i.saleAmount })));
      if (page >= res.pageCount) break;
    }
    return filas;
  };

  const [mActual, mAnterior, gActual, gAnterior, rActual, rAnterior, caja, serie] = await Promise.all([
    balances.getDashboardMetrics(rango(periodos.actual)),
    balances.getDashboardMetrics(rango(periodos.anterior)),
    gastos.listExpenses(rango(periodos.actual)),
    gastos.listExpenses(rango(periodos.anterior)),
    retencionesDe(periodos.actual),
    retencionesDe(periodos.anterior),
    getCashPositionUseCase(balances, getMoneyWithoutAccount),
    cargarSerie(),
  ]);
  const suma = (filas: { amount: number }[]) => filas.reduce((s, f) => s + f.amount, 0);

  return {
    hoy,
    periodos,
    ventas: { actual: mActual.salesTotal, anterior: mAnterior.salesTotal },
    cantidadVentas: { actual: mActual.salesCount, anterior: mAnterior.salesCount },
    gastos: { actual: suma(gActual), anterior: suma(gAnterior) },
    retenciones: { actual: rActual, anterior: rAnterior },
    saldoHoy: caja.total,
    serie,
  };
}
