// Estadísticas de arriba de Ventas (nov-2026): el mes en curso hasta hoy contra los mismos días del mes pasado, y
// las ventas agrupadas por día, semana o mes para el gráfico. Reglas puras, sin Prisma; los montos salen de
// Balances (ventas que cuentan), Gastos y Retenciones, sin fórmulas nuevas.
import { colombiaDayKey } from "../../../lib/colombia-time";

const DAY_MS = 86_400_000;

/** Suma días a una fecha AAAA-MM-DD (calendario, sin horas). */
export function sumarDiasClave(dia: string, n: number): string {
  return new Date(Date.parse(`${dia}T12:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

export type RangoDias = { desde: string; hasta: string };

/**
 * Mes en curso del 1 a hoy, y el mes pasado del 1 al mismo día (o a su último día si es más corto).
 * `hasta` es inclusive.
 */
export function periodosComparables(hoy: string): { actual: RangoDias; anterior: RangoDias } {
  const [anio, mes, dia] = hoy.split("-").map(Number);
  const anteriorAnio = mes === 1 ? anio - 1 : anio;
  const anteriorMes = mes === 1 ? 12 : mes - 1;
  const ultimoDiaAnterior = new Date(Date.UTC(anteriorAnio, anteriorMes, 0)).getUTCDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    actual: { desde: `${anio}-${pad(mes)}-01`, hasta: hoy },
    anterior: {
      desde: `${anteriorAnio}-${pad(anteriorMes)}-01`,
      hasta: `${anteriorAnio}-${pad(anteriorMes)}-${pad(Math.min(dia, ultimoDiaAnterior))}`,
    },
  };
}

/** Variación en % contra el periodo anterior; null si antes no hubo nada con qué comparar. */
export function variacionPct(actual: number, anterior: number): number | null {
  if (anterior <= 0) return null;
  return Math.round(((actual - anterior) / anterior) * 1000) / 10;
}

export type ModoGrafico = "diario" | "semanal" | "mensual";
export type Barra = { clave: string; etiqueta: string; total: number; cantidad: number };

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const etiquetaDia = (dia: string) => `${MESES[Number(dia.slice(5, 7)) - 1]} ${Number(dia.slice(8, 10))}`;

/**
 * Ventas agrupadas para el gráfico, de la más vieja a hoy: 28 días, 12 semanas (bloques de 7 días que terminan
 * hoy) o 12 meses. Cada venta cuenta en su día en Colombia (la fecha en que cuenta en Balances).
 */
export function agruparVentas(ventas: { fecha: Date; monto: number }[], modo: ModoGrafico, hoy: string): Barra[] {
  let barras: Barra[];
  let claveDe: (dia: string) => string | null;
  if (modo === "diario") {
    barras = Array.from({ length: 28 }, (_, i) => {
      const dia = sumarDiasClave(hoy, i - 27);
      return { clave: dia, etiqueta: etiquetaDia(dia), total: 0, cantidad: 0 };
    });
    claveDe = (dia) => dia;
  } else if (modo === "semanal") {
    barras = Array.from({ length: 12 }, (_, i) => {
      const fin = sumarDiasClave(hoy, (i - 11) * 7);
      return { clave: fin, etiqueta: etiquetaDia(sumarDiasClave(fin, -6)), total: 0, cantidad: 0 };
    });
    claveDe = (dia) => {
      const atras = Math.round((Date.parse(`${hoy}T12:00:00Z`) - Date.parse(`${dia}T12:00:00Z`)) / DAY_MS);
      return atras < 0 ? null : sumarDiasClave(hoy, -Math.floor(atras / 7) * 7);
    };
  } else {
    const [anio, mes] = hoy.split("-").map(Number);
    barras = Array.from({ length: 12 }, (_, i) => {
      const fecha = new Date(Date.UTC(anio, mes - 1 - (11 - i), 1));
      const clave = fecha.toISOString().slice(0, 7);
      return { clave, etiqueta: `${MESES[fecha.getUTCMonth()]} ${String(fecha.getUTCFullYear()).slice(2)}`, total: 0, cantidad: 0 };
    });
    claveDe = (dia) => dia.slice(0, 7);
  }
  const porClave = new Map(barras.map((b) => [b.clave, b]));
  for (const venta of ventas) {
    const dia = colombiaDayKey(venta.fecha);
    if (dia > hoy) continue;
    const clave = claveDe(dia);
    const barra = clave ? porClave.get(clave) : undefined;
    if (!barra) continue;
    barra.total = Math.round((barra.total + venta.monto) * 100) / 100;
    barra.cantidad += 1;
  }
  return barras;
}
