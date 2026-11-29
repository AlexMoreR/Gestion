"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Landmark, Receipt, TrendingUp, Wallet } from "lucide-react";
import { Bar, BarChart, XAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatMoney, type SupportedCurrencyCode } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { agruparVentas, variacionPct, type ModoGrafico } from "@/modules/ventas/domain/sales-stats";
import type { SalesStats } from "@/modules/ventas/infrastructure/sales-stats.server";

const chartConfig = { total: { label: "Ventas", color: "var(--primary)" } } satisfies ChartConfig;
const MODOS: { valor: ModoGrafico; texto: string; sub: string }[] = [
  { valor: "diario", texto: "Diario", sub: "Últimos 28 días" },
  { valor: "semanal", texto: "Semanal", sub: "Últimas 12 semanas" },
  { valor: "mensual", texto: "Mensual", sub: "Últimos 12 meses" },
];

/** "+3,6 %" en verde, "−6 %" en rojo; para gastos, subir es malo. */
function Variacion({ actual, anterior, subirEsMalo = false }: { actual: number; anterior: number; subirEsMalo?: boolean }) {
  const pct = variacionPct(actual, anterior);
  if (pct === null) return <span className="text-xs text-muted-foreground">Sin datos del mes pasado</span>;
  const bueno = subirEsMalo ? pct <= 0 : pct >= 0;
  return (
    <span className="text-xs text-muted-foreground">
      <span className={cn("font-medium", bueno ? "text-emerald-600" : "text-destructive")}>
        {pct >= 0 ? "▲ +" : "▼ "}
        {pct.toLocaleString("es-CO")} %
      </span>{" "}
      vs mismos días del mes pasado
    </span>
  );
}

function Tarjeta({
  titulo,
  valor,
  icono,
  pie,
  href,
}: {
  titulo: string;
  valor: string;
  icono: React.ReactNode;
  pie: React.ReactNode;
  href: string;
}) {
  return (
    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-muted-foreground">{titulo}</p>
        <span className="rounded-full bg-muted p-2 text-foreground">{icono}</span>
      </div>
      <p className="text-2xl font-semibold tabular-nums text-foreground">{valor}</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {pie}
        <Link href={href} className="inline-flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground">
          Ver detalles <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

// Panel de arriba de Ventas: gráfico de ventas (día, semana o mes) y cuatro tarjetas del mes en curso hasta hoy.
export function SalesStatsPanel({ stats, currency }: { stats: SalesStats; currency: SupportedCurrencyCode }) {
  const [modo, setModo] = React.useState<ModoGrafico>("diario");
  const barras = React.useMemo(
    () => agruparVentas(stats.serie.map((v) => ({ fecha: new Date(v.fecha), monto: v.monto })), modo, stats.hoy),
    [stats, modo],
  );
  const totalGrafico = barras.reduce((s, b) => s + b.total, 0);
  const cantidadGrafico = barras.reduce((s, b) => s + b.cantidad, 0);
  const plata = (v: number) => formatMoney(v, currency);
  const actualModo = MODOS.find((m) => m.valor === modo)!;

  return (
    <div className="grid gap-4 xl:grid-cols-[1.1fr_1fr]">
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Gráfico de ventas</h2>
            <p className="text-xs text-muted-foreground">{actualModo.sub} · ventas que cuentan en Balances</p>
          </div>
          <div className="flex rounded-lg bg-muted p-0.5 text-sm" role="tablist" aria-label="Agrupar por">
            {MODOS.map((m) => (
              <button
                key={m.valor}
                type="button"
                role="tab"
                aria-selected={modo === m.valor}
                onClick={() => setModo(m.valor)}
                className={cn(
                  "rounded-md px-2.5 py-1",
                  modo === m.valor ? "bg-background font-medium text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {m.texto}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex gap-8">
          <div>
            <p className="text-xs text-muted-foreground">Ventas</p>
            <p className="text-xl font-semibold tabular-nums text-foreground">{plata(totalGrafico)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Cantidad</p>
            <p className="text-xl font-semibold tabular-nums text-muted-foreground">{cantidadGrafico}</p>
          </div>
        </div>
        <ChartContainer config={chartConfig} className="mt-3 h-44 w-full">
          <BarChart accessibilityLayer data={barras} margin={{ top: 4, left: 0, right: 0 }}>
            <XAxis dataKey="etiqueta" tickLine={false} axisLine={false} tickMargin={8} fontSize={10} minTickGap={16} />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  formatter={(value, _name, item) => (
                    <div className="flex flex-1 items-center justify-between gap-3">
                      <span className="text-muted-foreground">
                        {(item?.payload as { cantidad?: number } | undefined)?.cantidad ?? 0} ventas
                      </span>
                      <span className="font-mono font-medium tabular-nums text-foreground">{plata(Number(value))}</span>
                    </div>
                  )}
                />
              }
            />
            <Bar dataKey="total" fill="var(--color-total)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Tarjeta
          titulo="Dinero hoy"
          valor={plata(stats.saldoHoy)}
          icono={<Wallet className="h-4 w-4" />}
          pie={<span className="text-xs text-muted-foreground">Saldo de todas las cuentas</span>}
          href="/admin/balances"
        />
        <Tarjeta
          titulo="Ventas del mes"
          valor={plata(stats.ventas.actual)}
          icono={<TrendingUp className="h-4 w-4" />}
          pie={<Variacion actual={stats.ventas.actual} anterior={stats.ventas.anterior} />}
          href="/admin/balances"
        />
        <Tarjeta
          titulo="Gastos del mes"
          valor={plata(stats.gastos.actual)}
          icono={<Receipt className="h-4 w-4" />}
          pie={<Variacion actual={stats.gastos.actual} anterior={stats.gastos.anterior} subirEsMalo />}
          href="/admin/gastos"
        />
        <Tarjeta
          titulo="Retención en la fuente del mes"
          valor={plata(stats.retenciones.actual)}
          icono={<Landmark className="h-4 w-4" />}
          pie={<Variacion actual={stats.retenciones.actual} anterior={stats.retenciones.anterior} />}
          href={`/admin/ventas/retenciones?mes=${stats.hoy.slice(0, 7)}`}
        />
      </div>
    </div>
  );
}
