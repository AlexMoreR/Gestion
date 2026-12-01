"use client";

import * as React from "react";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { accountTone, type AccountView } from "@/modules/marketplace/domain/marketplace-monitor";
import { fmt, TONE_DOT } from "./marketplace-ui";

// Mismo texto que el panel de NETMAGI: el estado sale de la extension (latido, Messenger abierto y Auto ON).
const STATE_TEXT = { en_vivo: "En vivo", fuera: "Fuera de Messenger o bot apagado", sin_conexion: "Sin conexión" } as const;
const STATE_SHORT = { en_vivo: "En vivo", fuera: "Fuera / bot apagado", sin_conexion: "Sin conexión" } as const;

const sinTildes = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

// Número grande + etiqueta + barra (parte del total), como las tarjetas de resumen.
function Stat({ value, label, hint, share }: { value: number; label: string; hint?: string; share: number }) {
  return (
    <div className="min-w-0">
      <p className="text-3xl font-semibold tabular-nums text-foreground">{fmt(value)}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm text-muted-foreground">
        {label}
        {hint ? <span className="text-xs text-emerald-600 dark:text-emerald-400">{hint}</span> : null}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-foreground" style={{ width: `${Math.round(Math.min(1, Math.max(0, share)) * 100)}%` }} />
      </div>
    </div>
  );
}

// Una fila por cuenta: ¿esta activa? (semaforo de la extension) y cuanto atendio en el periodo elegido.
export function AccountsSection({ accounts, days }: { accounts: AccountView[]; days: number }) {
  const [showAll, setShowAll] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const activas = accounts.filter((account) => account.activa);
  const hidden = accounts.length - activas.length;
  const q = sinTildes(query);
  const visible = (showAll || q ? accounts : activas).filter((account) => !q || sinTildes(account.nombre).includes(q));

  const enVivo = accounts.filter((account) => account.estado === "en_vivo").length;
  const sum = (key: "publicados" | "entrantes" | "respuestas") => accounts.reduce((total, account) => total + account[key], 0);
  const publicados = sum("publicados");
  const entrantes = sum("entrantes");
  const respuestas = sum("respuestas");
  const mayor = Math.max(publicados, entrantes, respuestas, 1);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="space-y-5 p-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">{days === 1 ? "Cuentas · hoy" : `Cuentas · últimos ${days} días`}</h2>
          <p className="text-sm text-muted-foreground">Qué atendió cada cuenta y si está conectada.</p>
        </div>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          <Stat value={enVivo} label="En vivo" hint={`de ${fmt(accounts.length)}`} share={accounts.length ? enVivo / accounts.length : 0} />
          <Stat value={publicados} label="Publicados" share={publicados / mayor} />
          <Stat value={entrantes} label="Entrantes" share={entrantes / mayor} />
          <Stat
            value={respuestas}
            label="Respuestas"
            hint={entrantes ? `${Math.round((respuestas / entrantes) * 100)}% respondido` : undefined}
            share={respuestas / mayor}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar cuenta..."
          aria-label="Buscar cuenta"
          className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring sm:max-w-xs"
        />
        {hidden > 0 ? (
          <button
            type="button"
            onClick={() => setShowAll((value) => !value)}
            className="h-10 shrink-0 rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-muted"
          >
            {showAll ? "Ocultar cuentas sin actividad" : `Ver ${hidden} cuenta${hidden === 1 ? "" : "s"} sin actividad`}
          </button>
        ) : null}
      </div>

      {visible.length === 0 ? (
        <p className="border-t border-border p-6 text-center text-sm text-muted-foreground">
          {accounts.length === 0 ? "No hay cuentas registradas." : "Ninguna cuenta coincide."}
        </p>
      ) : (
        <Table className="min-w-[640px] border-t border-border">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-5 font-medium text-foreground">Cuenta</TableHead>
              <TableHead className="text-right font-medium text-foreground">Publicados</TableHead>
              <TableHead className="text-right font-medium text-foreground">Entrantes</TableHead>
              <TableHead className="text-right font-medium text-foreground">Respuestas</TableHead>
              <TableHead className="font-medium text-foreground">Última actividad</TableHead>
              <TableHead className="pr-5 font-medium text-foreground">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((account) => (
              <TableRow key={account.id}>
                <TableCell className="py-3.5 pl-5 font-semibold text-foreground">{account.nombre}</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{fmt(account.publicados)}</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{fmt(account.entrantes)}</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{fmt(account.respuestas)}</TableCell>
                <TableCell className="text-muted-foreground">{account.latido}</TableCell>
                <TableCell className="pr-5">
                  <span
                    title={STATE_TEXT[account.estado]}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-border px-2 py-0.5 text-xs font-medium text-foreground"
                  >
                    <span className={cn("h-2 w-2 shrink-0 rounded-full", TONE_DOT[accountTone(account)])} />
                    {STATE_SHORT[account.estado]}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <p className="border-t border-border px-5 py-3 text-[11px] text-muted-foreground">
        Verde = conectada, con Messenger o Marketplace abierto y el bot en «Auto: ON» · Amarillo = conectada pero fuera de Messenger o con el bot apagado · Rojo = sin conexión (más de 75 s sin avisar). Se actualiza cada 2 minutos.
      </p>
    </div>
  );
}
