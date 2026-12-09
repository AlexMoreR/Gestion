"use client";

import * as React from "react";
import { AlertTriangle, Check, Copy, ExternalLink, Factory, MessageCircle, MoreHorizontal, PackageCheck } from "lucide-react";
import {
  adminMarkManufacturingReceivedAction,
  adminUpdateManufacturingOrderAction,
} from "@/app/actions/manufacturing-order-actions";
import { CarrierMessageButton } from "@/components/admin/carrier-message-button";
import { ChangeItemModeDialog } from "@/components/admin/change-item-mode-dialog";
import { DeliveryStateChip } from "@/components/admin/delivery-state-chip";
import { FechaHistorial, SaveDateButton, type CambioFechaView } from "@/components/admin/dispatch-estimate-card";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ReceiptLightbox } from "@/components/ui/receipt-lightbox";
import { formatMoney, type SupportedCurrencyCode } from "@/lib/currency";
import { displayCode } from "@/lib/code-display";
import { AVISO_PRODUCTO_CANCELADO, mensajeAvisoOF, textoAvisoOF } from "@/lib/sale-item-cancel";
import type { EstadoEntrega } from "@/lib/delivery-tracking";
import type { ManufacturingPaymentSummary } from "@/lib/manufacturing-orders";

export type ManufacturingCard = {
  id: string;
  code: string;
  supplierName: string;
  // Solo digitos, listo para wa.me (puede venir vacio).
  supplierWhatsApp: string;
  url: string;
  // Texto "Copiar datos de fabricación" (buildFabricationCopyText); "" si la OF no tiene productos.
  fabricationText: string;
  // Valores de input datetime-local (colombiaDateTimeInput) o "".
  estimadaInput: string;
  realInput: string;
  // Fecha real "AAAA-MM-DD HH:MM" hora Colombia, o null si aún no se recibe.
  realTexto: string | null;
  // OF vieja sin estimada: su fecha de entrega anterior (yyyy-MM-dd) solo como ayuda, o "".
  fechaAnterior: string;
  estado: EstadoEntrega;
  historial: CambioFechaView[];
  deliveryAddress: string;
  notes: string;
  totalCost: number;
  hasMissingCost: boolean;
  units: number;
  // cambiable: confirmado en Fabricación, se puede pasar a "salió del inventario" (direccionDeCambio).
  lines: Array<{ id: string; name: string; code: string | null; quantity: number; cambiable: boolean }>;
  // Lo pagado a la proveedora en esta orden (cuenta de Proveedores). null = sin datos.
  pago: ManufacturingPaymentSummary | null;
  // Combo Camillas: la orden se creo sola con Laura; falta que la asesora le mande el link.
  creadaSolaParaLaura?: boolean;
  // Combo: por qué la OF aún no se le puede mandar sola a Laura (null = nada que avisar).
  avisoOF?: string | null;
  // Cambios de color que la proveedora aún no marca "Ya lo vi" en su OF (fecha dd/mm/aaaa).
  avisosSinVer: Array<{ id: string; producto: string; colorViejo: string; colorNuevo: string; fecha: string }>;
  // Fecha en que vio el último aviso (solo se muestra si no queda ninguno sin ver).
  ultimoVistoEl: string | null;
};

type OrderManufacturingTabProps = {
  cards: ManufacturingCard[];
  currency: SupportedCurrencyCode;
  returnTo: string;
  brandName: string;
  // Solo ADMIN, venta y orden sin cancelar (la página aplica la misma regla que el servidor).
  puedeCambiarAStock: boolean;
};

type CambioAbierto = { key: string; productName: string } & (
  | { orderItemId: string; manufacturingOrderId?: undefined }
  | { manufacturingOrderId: string; orderItemId?: undefined }
);

function CambiarAStockMenu({ label, onSelect }: { label: string; onSelect: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="icon" className="size-11 shrink-0 md:size-8" aria-label={label}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onSelect}>
          <PackageCheck className="mr-2 h-4 w-4" /> Cambiar a: salió del inventario
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-8 text-xs"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          window.prompt("Copia el enlace:", url);
        }
      }}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copiado" : "Copiar enlace"}
    </Button>
  );
}

function formatDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date)).toLocaleDateString("es-CO", { timeZone: "UTC" });
}

function SupplierPayments({ pago, currency }: { pago: ManufacturingPaymentSummary | null; currency: SupportedCurrencyCode }) {
  const [receiptUrl, setReceiptUrl] = React.useState<string | null>(null);
  const pagos = pago?.pagos ?? [];
  return (
    <div className="space-y-1 rounded-lg border border-border bg-muted/40 px-2.5 py-2">
      <p className="text-xs font-medium text-foreground">
        Pagado {formatMoney(pago?.pagado ?? 0, currency)}
        {" · "}
        {pago?.costoConfirmado && pago.falta != null ? (
          <>Falta {formatMoney(pago.falta, currency)}</>
        ) : (
          <span className="text-amber-600 dark:text-amber-400">Costo sin confirmar</span>
        )}
      </p>
      {pagos.length === 0 ? (
        <p className="text-[11px] text-muted-foreground">Aún no hay pagos a esta proveedora en esta orden.</p>
      ) : (
        <ul className="space-y-0.5 text-[11px] text-muted-foreground">
          {pagos.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center gap-x-1.5">
              <span>{formatDay(entry.date)}</span>
              <span>· {entry.accountName ?? "Sin cuenta"}</span>
              <span className="font-medium text-foreground">· {formatMoney(entry.amount, currency)}</span>
              {entry.receiptUrl ? (
                <button
                  type="button"
                  onClick={() => setReceiptUrl(entry.receiptUrl)}
                  className="font-medium text-primary hover:underline"
                >
                  Comprobante
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <ReceiptLightbox url={receiptUrl} onClose={() => setReceiptUrl(null)} />
    </div>
  );
}

export function OrderManufacturingTab({ cards, currency, returnTo, brandName, puedeCambiarAStock }: OrderManufacturingTabProps) {
  const [cambio, setCambio] = React.useState<CambioAbierto | null>(null);
  if (cards.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
        Aún no hay productos asignados a una proveedora. Usa <span className="font-medium">Fabricar</span> en
        cada producto y aquí aparecerá la orden de fabricación de cada proveedora.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {cambio ? (
        <ChangeItemModeDialog
          key={cambio.key}
          open
          onOpenChange={(open) => (open ? null : setCambio(null))}
          {...(cambio.manufacturingOrderId
            ? { manufacturingOrderId: cambio.manufacturingOrderId }
            : { orderItemId: cambio.orderItemId ?? "" })}
          productName={cambio.productName}
          returnTo={returnTo}
        />
      ) : null}
      {cards.map((card) => {
        const message = `Hola ${card.supplierName}, te compartimos la orden de fabricación *${displayCode(card.code)}* de ${brandName}:\n${card.url}`;
        const waHref = `https://wa.me/${card.supplierWhatsApp}?text=${encodeURIComponent(message)}`;

        return (
          <div key={card.id} className="space-y-3 rounded-lg border border-border p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Factory className="h-4 w-4 text-muted-foreground" /> {displayCode(card.code)}
                </p>
                <p className="truncate text-xs text-muted-foreground">{card.supplierName}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <DeliveryStateChip estado={card.estado} />
                  {card.realTexto ? (
                    <span className="text-[11px] text-muted-foreground">Recibido el {card.realTexto}</span>
                  ) : null}
                </div>
              </div>
              <div className="flex shrink-0 items-start gap-2">
                <div className="text-right">
                  {card.lines.length === 0 ? (
                    <p className="text-xs font-medium text-muted-foreground">Sin productos: pasó a stock</p>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-foreground">{formatMoney(card.totalCost, currency)}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {card.units} und · {card.lines.length} producto{card.lines.length === 1 ? "" : "s"}
                      </p>
                    </>
                  )}
                </div>
                {puedeCambiarAStock && card.lines.some((line) => line.cambiable) ? (
                  <CambiarAStockMenu
                    label={`Acciones de ${displayCode(card.code)}`}
                    onSelect={() =>
                      setCambio({ key: `of-${card.id}`, manufacturingOrderId: card.id, productName: `Toda la ${displayCode(card.code)}` })
                    }
                  />
                ) : null}
              </div>
            </div>

            <ul className="space-y-1 text-xs text-muted-foreground">
              {card.lines.map((line) => (
                <li key={line.id} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate">
                    {line.quantity} × {line.name}
                    {line.code ? <span className="text-muted-foreground/70"> · {line.code}</span> : null}
                  </span>
                  {puedeCambiarAStock && line.cambiable ? (
                    <CambiarAStockMenu
                      label={`Acciones de ${line.name}`}
                      onSelect={() => setCambio({ key: line.id, orderItemId: line.id, productName: line.name })}
                    />
                  ) : null}
                </li>
              ))}
            </ul>

            {card.avisosSinVer.length > 0 ? (
              <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-2 dark:border-amber-700 dark:bg-amber-950/40">
                {card.avisosSinVer.map((aviso) => (
                  <div key={aviso.id} className="space-y-1.5">
                    <p className="flex items-start gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        {aviso.colorNuevo === AVISO_PRODUCTO_CANCELADO ? "Producto cancelado, sin ver" : "Cambio de color sin ver"} ({aviso.fecha}): {textoAvisoOF(aviso)}
                      </span>
                    </p>
                    <a
                      href={`https://wa.me/${card.supplierWhatsApp}?text=${encodeURIComponent(
                        mensajeAvisoOF({ code: card.code, ...aviso, url: card.url }),
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> {aviso.colorNuevo === AVISO_PRODUCTO_CANCELADO ? "Avisar por WhatsApp" : "Avisar cambio de color por WhatsApp"}
                    </a>
                  </div>
                ))}
              </div>
            ) : card.ultimoVistoEl ? (
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                Visto por la proveedora el {card.ultimoVistoEl} (cambio de color)
              </p>
            ) : null}

            <SupplierPayments pago={card.pago} currency={currency} />

            {card.hasMissingCost ? (
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                Hay productos sin costo confirmado; el total puede estar incompleto.
              </p>
            ) : null}

            <form action={adminUpdateManufacturingOrderAction} className="space-y-2">
              <input type="hidden" name="manufacturingOrderId" value={card.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-muted-foreground">Fecha y hora estimada de entrega</span>
                  <Input
                    type="datetime-local"
                    name="estimatedDeliveryAt"
                    required
                    defaultValue={card.estimadaInput}
                    className="h-8 text-xs"
                  />
                  {!card.estimadaInput && card.fechaAnterior ? (
                    <span className="block text-[11px] text-muted-foreground">
                      Fecha anterior: {formatDay(card.fechaAnterior)}
                    </span>
                  ) : null}
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-muted-foreground">Fecha real (recibido)</span>
                  <Input type="datetime-local" name="receivedAt" defaultValue={card.realInput} className="h-8 text-xs" />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Dirección de despacho</span>
                <Input
                  name="deliveryAddress"
                  defaultValue={card.deliveryAddress}
                  placeholder="A dónde debe entregar"
                  className="h-8 text-xs"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Notas para la proveedora</span>
                <textarea
                  name="notes"
                  defaultValue={card.notes}
                  rows={2}
                  placeholder="Opcional"
                  className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                />
              </label>
              <div className="flex justify-end">
                <Button type="submit" variant="outline" size="sm" className="h-8 text-xs">
                  Guardar datos de entrega
                </Button>
              </div>
            </form>

            {card.realTexto ? null : (
              <form action={adminMarkManufacturingReceivedAction} className="flex justify-end">
                <input type="hidden" name="manufacturingOrderId" value={card.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <SaveDateButton label="Marcar recibido" />
              </form>
            )}

            <div className="space-y-1">
              <p className="text-[11px] font-medium text-muted-foreground">Historial de fechas</p>
              <FechaHistorial items={card.historial} />
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
              {card.creadaSolaParaLaura ? (
                <p className="w-full text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Orden creada sola para Laura. Envíale el link
                </p>
              ) : null}
              {card.avisoOF ? (
                <p className="flex w-full items-start gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {card.avisoOF}
                </p>
              ) : null}
              <a
                href={card.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-foreground hover:bg-muted"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Ver
              </a>
              {/* Fuera del condicional de la fecha: sirve aunque la OF no tenga fecha ("Sin fecha"). */}
              <CarrierMessageButton
                message={card.fabricationText}
                disabled={!card.fabricationText}
                label="Copiar datos de fabricación"
                copiedMessage="Datos de fabricación copiados"
              />
              {card.estimadaInput ? (
                <>
                  <CopyLinkButton url={card.url} />
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Enviar por WhatsApp
                  </a>
                </>
              ) : (
                // La OF se crea sola al abrir la orden: la fecha se exige antes de mandarla a la proveedora.
                <>
                  <Button type="button" variant="outline" size="sm" className="h-8 text-xs" disabled>
                    <Copy className="h-3.5 w-3.5" /> Falta la fecha estimada
                  </Button>
                  <Button type="button" size="sm" className="h-8 text-xs" disabled>
                    <MessageCircle className="h-3.5 w-3.5" /> Falta la fecha estimada
                  </Button>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
