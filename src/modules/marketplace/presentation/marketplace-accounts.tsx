"use client";

import * as React from "react";
import { toast } from "react-toastify";

import { adminSetMarketplaceAccountNoteAction } from "@/app/actions/marketplace-actions";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { accountTone, type AccountView } from "@/modules/marketplace/domain/marketplace-monitor";
import { formatBogotaDateTime } from "@/modules/marketplace/domain/marketplace-stats";
import { fmt, TONE_DOT } from "./marketplace-ui";

// Mismo texto que el panel de NETMAGI: el estado sale de la extension (latido, Messenger abierto y Auto ON).
const STATE_TEXT = { en_vivo: "En vivo", fuera: "Fuera de Messenger o bot apagado", sin_conexion: "Sin conexión" } as const;

// Número grande + etiqueta + barra (parte del total), como las tarjetas de resumen.
function Stat({ value, label, hint, share }: { value: number; label: string; hint?: string; share: number }) {
  return (
    <div className="min-w-0">
      <p className="text-[22px] font-semibold leading-tight tabular-nums text-foreground">{fmt(value)}</p>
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

// Badge de nota al lado del nombre (ej. "MDF 3"). Tocarlo abre la caja; Enter o salir guarda, Esc cancela.
function NotaBadge({ cuentaId, nota }: { cuentaId: string; nota: string }) {
  const [valor, setValor] = React.useState(nota);
  const [editando, setEditando] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  const guardar = (texto: string) => {
    setEditando(false);
    if (texto.trim() === valor) return;
    const antes = valor;
    setValor(texto.trim());
    startTransition(async () => {
      const result = await adminSetMarketplaceAccountNoteAction(cuentaId, texto);
      if (!result.ok) {
        setValor(antes);
        toast.error(result.error ?? "No se guardó la nota");
      }
    });
  };

  if (editando) {
    return (
      <input
        autoFocus
        defaultValue={valor}
        maxLength={30}
        placeholder="Ej. MDF 3"
        aria-label="Nota de la cuenta"
        onBlur={(event) => guardar(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") setEditando(false);
        }}
        className="h-6 w-28 rounded-md border border-border bg-background px-1.5 text-xs font-normal outline-none focus:ring-2 focus:ring-ring"
      />
    );
  }
  return (
    <button
      type="button"
      onClick={() => setEditando(true)}
      disabled={pending}
      title={valor ? "Cambiar nota" : "Agregar nota"}
      className={cn(
        "shrink-0 rounded-md border px-1.5 py-0.5 text-[11px] font-medium transition-colors",
        valor ? "border-border bg-muted text-foreground hover:bg-muted/70" : "border-dashed border-border text-muted-foreground hover:bg-muted",
      )}
    >
      {valor || "+ Nota"}
    </button>
  );
}

// Actividad del periodo: lo que publico, renovo, recibio y respondio.
const actividad = (account: AccountView) => account.publicados + account.renovadas + account.entrantes + account.respuestas;

// Una fila por cuenta: ¿esta activa? (semaforo de la extension) y cuanto atendio en el periodo elegido.
export function AccountsSection({ accounts, notas }: { accounts: AccountView[]; notas: Record<string, string> }) {
  // La que mas atendio primero; a igual actividad, la conectada. Las sin actividad no salen.
  const visible = accounts.filter((account) => account.activa).sort(
    (a, b) => actividad(b) - actividad(a) || Number(b.estado === "en_vivo") - Number(a.estado === "en_vivo") || a.nombre.localeCompare(b.nombre, "es"),
  );

  const enVivo = accounts.filter((account) => account.estado === "en_vivo").length;
  const sum = (key: "publicados" | "entrantes" | "respuestas") => accounts.reduce((total, account) => total + account[key], 0);
  const publicados = sum("publicados");
  const entrantes = sum("entrantes");
  const respuestas = sum("respuestas");
  const mayor = Math.max(publicados, entrantes, respuestas, 1);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="p-5">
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

      {visible.length === 0 ? (
        <p className="border-t border-border p-6 text-center text-sm text-muted-foreground">No hay cuentas registradas.</p>
      ) : (
        <Table className="min-w-[640px] border-t border-border">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-5 font-medium text-foreground">Cuenta</TableHead>
              <TableHead className="text-right font-medium text-foreground">Publicados</TableHead>
              <TableHead className="text-right font-medium text-foreground">Renovadas</TableHead>
              <TableHead className="text-right font-medium text-foreground">Entrantes</TableHead>
              <TableHead className="text-right font-medium text-foreground">Respuestas</TableHead>
              <TableHead className="pr-5 font-medium text-foreground">Última conexión</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((account) => {
              const tone = accountTone(account);
              return (
                <TableRow key={account.id}>
                  <TableCell className="py-3.5 pl-5">
                    <span className="flex min-w-0 items-center gap-2.5 font-semibold text-foreground">
                      <span className="relative flex h-2.5 w-2.5 shrink-0" title={STATE_TEXT[account.estado]}>
                        {/* Latido animado solo en las conectadas; se apaga si el equipo pide menos movimiento. */}
                        {tone === "ok" ? <span className={cn("absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping", TONE_DOT[tone])} /> : null}
                        <span className={cn("relative h-2.5 w-2.5 rounded-full", TONE_DOT[tone])} />
                      </span>
                      <span className="sr-only">{STATE_TEXT[account.estado]}</span>
                      <span className="truncate">{account.nombre}</span>
                      <NotaBadge cuentaId={account.id} nota={notas[account.id] ?? ""} />
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{fmt(account.publicados)}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{fmt(account.renovadas)}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{fmt(account.entrantes)}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{fmt(account.respuestas)}</TableCell>
                  <TableCell className="pr-5 tabular-nums text-muted-foreground">
                    {formatBogotaDateTime(account.ultimoLatido)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      <p className="border-t border-border px-5 py-3 text-[11px] text-muted-foreground">
        Verde = conectada, con Messenger o Marketplace abierto y el bot en «Auto: ON» · Amarillo = conectada pero fuera de Messenger o con el bot apagado · Rojo = sin conexión (más de 75 s sin avisar). Se actualiza cada 2 minutos.
      </p>
    </div>
  );
}
