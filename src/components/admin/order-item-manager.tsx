"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, Factory, ImagePlus, Loader2, MapPin, MoreHorizontal, PackageCheck, Pencil, RotateCcw, Scissors, Truck, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  adminConfirmOrderItemAction,
  adminConfirmStockOrderItemAction,
  adminDeleteOrderItemPhotoAction,
  adminDispatchItemAction,
  adminUndoConfirmOrderItemAction,
  adminSplitOrderItemAction,
  adminUndoPickupOrderItemAction,
} from "@/app/actions/order-item-actions";
import {
  adminDispatchOrderItemAction,
  adminRedeliverItemAction,
  adminReverseItemDeliveryAction,
  adminUndoDispatchItemAction,
} from "@/app/actions/dispatch-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ParteElegida, ParteParaCotizar } from "@/lib/product-parts";
import { ProductThumb } from "@/components/admin/product-thumb";
import { ReversalReasonFields } from "@/components/admin/reversal-reason-fields";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { ReceiptLightbox } from "@/components/ui/receipt-lightbox";
import { TableCell, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Textarea } from "@/components/ui/textarea";
import { formatMoney, type SupportedCurrencyCode } from "@/lib/currency";
import { displayCode } from "@/lib/code-display";
import {
  ShipmentDispatchFields,
  type ShipmentDefaults,
} from "@/modules/guias/presentation/shipment-dispatch-fields";
import { CarrierSelect, type CarrierSelectOption } from "@/modules/guias/presentation/carrier-select";
import { ExtraShippingLegsFields, LegPaymentFields } from "@/components/admin/extra-shipping-legs-fields";
import { FechaFabricacionField, fechaFabricacionValida } from "@/components/admin/fecha-fabricacion-field";

type SupplierOption = {
  id: string;
  name: string;
};

type CarrierOption = CarrierSelectOption;

type AccountOption = {
  id: string;
  name: string;
  type?: string;
};

type ItemPhoto = {
  id: string;
  url: string;
  name: string | null;
};

export type OrderItemManagerData = {
  id: string;
  orderId: string;
  productName: string;
  productCode: string | null;
  productImageUrl: string | null;
  quantity: number;
  unitPrice: number;
  fulfillmentLabel: string;
  observations: string;
  /** Color guardado en la línea (texto). */
  color: string;
  /** Muestra del color de la carta del CRM (vacío = sin foto). */
  colorFotoUrl: string;
  /** Adicionales con precio sumados a la línea (ej. base cromada). */
  adicionales: { descripcion: string; precio: number }[];
  /** Venta activa (no cancelada): se puede cambiar solo el color. */
  canChangeColor: boolean;
  /** Imagen subida a mano para la OF (null = usa la del catálogo). */
  imagenManual: string | null;
  /** Partes de color del producto (o de su combo); vacío = un solo color. */
  partesDef: ParteParaCotizar[];
  /** Color elegido por parte (de las notas de la línea). */
  partesElegidas: ParteElegida[];
  isConfirmed: boolean;
  isRecogido: boolean;
  isDespachado: boolean;
  /** Su despacho está entregado y a este producto no se le reversó la entrega. */
  isEntregado: boolean;
  /** Despacho entregado, pero la entrega de este producto se reversó. */
  isDeliveryReversed: boolean;
  requiresManufacturing: boolean;
  factoryPrice: number;
  /** Pieza por stock sin confirmar: costo que se va a usar y de dónde sale. */
  stockExitCost: { unitCost: number; source: string } | null;
  /** Pieza por stock confirmada: de dónde salió el costo (ORD- de la compra o "catálogo"). */
  stockCostSource: string | null;
  hasProductionJob: boolean;
  suppliers: SupplierOption[];
  /** Sin proveedora en el catálogo: se elige a mano (todas las de fábrica) y el precio se escribe. */
  eleccionManual: boolean;
  defaultSupplierId: string;
  /** Proveedora que usa "Confirmar N" (la primera propia del producto, como el servidor); null = se confirma uno por uno. */
  loteSupplier: SupplierOption | null;
  defaultCost: number;
  confirmedSupplierName: string | null;
  purchaseCost: number | null;
  supplierCostTotal: number;
  supplierPaidTotal: number;
  paymentStatus: "PENDING" | "PAID" | null;
  receiptUrl: string | null;
  photos: ItemPhoto[];
  /** Fotos del embalaje sin despacho (subidas por la proveedora en su enlace de la OF). */
  embalajeFotos: { id: string; url: string; tipo: string }[];
  dispatchCode: string | null;
  dispatchCarrierName: string | null;
};

// Con foto 1 (abierto) y foto 2 (cerrado) ya guardadas, el despacho no las vuelve a pedir.
export function tieneEmbalajeCompleto(fotos: OrderItemManagerData["embalajeFotos"]): boolean {
  return fotos.some((foto) => foto.tipo === "ABIERTO") && fotos.some((foto) => foto.tipo === "CERRADO");
}

export function EmbalajeYaSubido({ fotos }: { fotos: OrderItemManagerData["embalajeFotos"] }) {
  return (
    <div className="space-y-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5">
      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
        Fotos del embalaje ya subidas por la proveedora
      </p>
      <div className="flex flex-wrap gap-2">
        {fotos.map((foto) => (
          <a key={foto.id} href={foto.url} target="_blank" rel="noreferrer" className="inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={foto.url} alt="Foto del embalaje" className="h-12 w-12 rounded-md border border-border object-cover" />
          </a>
        ))}
      </div>
    </div>
  );
}

// OF que ya existe en la orden por proveedora (una sola fecha por OF). dia = AAAA-MM-DD Colombia o null.
export type OfDeProveedora = { code: string; supplierName: string; dia: string | null };

// "Esta fecha es de toda la OF-35 de Laura" si la proveedora ya tiene OF en la orden.
export function avisoOfExistente(of: OfDeProveedora | undefined): string | null {
  return of ? `Esta fecha es de toda la ${displayCode(of.code)} de ${of.supplierName}: si la cambias, cambia para todos sus productos.` : null;
}

type OrderItemManagerProps = {
  item: OrderItemManagerData;
  /** Por supplierId; vacío en órdenes de compra. */
  ofsPorProveedora: Record<string, OfDeProveedora>;
  /** Venta: la confirmación de fabricación pide la fecha. Compra: no (no tiene OF). */
  pideFechaFabricacion: boolean;
  currency: SupportedCurrencyCode;
  returnTo: string;
  accounts: AccountOption[];
  carriers: CarrierOption[];
  defaultAddress: string;
  shipmentDefaults?: ShipmentDefaults;
  selected: boolean;
  onToggleSelected: () => void;
  /** Orden cancelada: sin botones de acción (el servidor también lo rechaza). */
  locked?: boolean;
  /** "card" = tarjeta del celular; "row" = fila de la tabla del computador. */
  variant?: "row" | "card";
  /** Sube en 1 cada vez que la barra de abajo pide abrir la acción que toca de este producto. */
  abrir?: number;
};

function DispatchSubmitButton({ editing }: { editing: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-11 flex-1 bg-blue-600 text-white hover:bg-blue-700 md:h-8"
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <PackageCheck className="h-4 w-4" />
      )}
      {pending
        ? "Subiendo y guardando..."
        : editing
          ? "Guardar cambios"
          : "Marcar como recogido"}
    </Button>
  );
}

function DispatchItemSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
      {pending ? "Despachando..." : "Despachar producto"}
    </Button>
  );
}

function UndoDispatchSubmitButton({ ready }: { ready: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="destructive"
      className="w-full"
      disabled={pending || !ready}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
      {pending ? "Reversando..." : "Sí, reversar despacho"}
    </Button>
  );
}

function ReverseDeliverySubmitButton({ ready }: { ready: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="destructive" className="w-full" disabled={pending || !ready}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
      {pending ? "Reversando..." : "Reversar entrega"}
    </Button>
  );
}

function UndoPickupSubmitButton({ label = "Si, deshacer recogido" }: { label?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="destructive"
      className="w-full"
      disabled={pending}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
      {pending ? "Deshaciendo..." : label}
    </Button>
  );
}

function UndoConfirmSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="destructive"
      className="w-full"
      disabled={pending}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
      {pending ? "Deshaciendo..." : "Si, deshacer fabricacion"}
    </Button>
  );
}

export function OrderItemManager({
  item,
  ofsPorProveedora,
  pideFechaFabricacion,
  currency,
  returnTo,
  accounts,
  carriers,
  defaultAddress,
  shipmentDefaults,
  selected,
  onToggleSelected,
  locked = false,
  variant = "row",
  abrir = 0,
}: OrderItemManagerProps) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [undoOpen, setUndoOpen] = useState(false);
  const [undoReady, setUndoReady] = useState(false);
  const [reverseDeliveryOpen, setReverseDeliveryOpen] = useState(false);
  const [reverseDeliveryReady, setReverseDeliveryReady] = useState(false);
  const [splitOpen, setSplitOpen] = useState(false);
  const [undoPickupOpen, setUndoPickupOpen] = useState(false);
  const [undoConfirmOpen, setUndoConfirmOpen] = useState(false);
  const [dispatchDeliveryType, setDispatchDeliveryType] = useState<"COUNTER" | "PICKUP" | "SHIPPING">("SHIPPING");
  const [dispatchShippingCost, setDispatchShippingCost] = useState("");
  const isDispatchShipping = dispatchDeliveryType === "SHIPPING";
  const [directDelivery, setDirectDelivery] = useState(false);
  // Vista previa de las fotos recien seleccionadas (aun no enviadas al servidor),
  // para que el usuario confirme que la foto quedo adjunta antes de guardar.
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [purchaseCost, setPurchaseCost] = useState(
    item.defaultCost ? String(Math.trunc(item.defaultCost)) : "",
  );
  // Proveedora elegida y fecha de entrega de fabricación; si su OF ya tiene fecha vigente, se precarga.
  const fechaDeOf = (supplierId: string) => {
    const dia = ofsPorProveedora[supplierId]?.dia ?? "";
    return fechaFabricacionValida(dia) ? dia : "";
  };
  const [confirmSupplierId, setConfirmSupplierId] = useState(item.defaultSupplierId);
  const [fechaFabricacion, setFechaFabricacion] = useState(() => fechaDeOf(item.defaultSupplierId));
  const faltaFecha = pideFechaFabricacion && !fechaFabricacionValida(fechaFabricacion);
  // Elegida a mano: falta la proveedora o el precio (mayor que 0).
  const faltaManual = item.eleccionManual && (!confirmSupplierId || !(Number(purchaseCost) > 0));
  // Total a pagar al proveedor = costo unitario (digitos crudos) x cantidad.
  const confirmTotal = (Number(purchaseCost) || 0) * item.quantity;
  const hasSuppliers = item.suppliers.length > 0;
  // Cuando el item ya esta recogido se muestra un resumen de solo lectura;
  // el lapiz habilita el formulario para editar el despacho.
  const showDispatchForm = !item.isRecogido || editing;
  const embalajeListo = tieneEmbalajeCompleto(item.embalajeFotos);

  const openModal = () => {
    setEditing(false);
    setOpen(true);
  };

  // Botón de abajo (celular): abre directo el formulario de la acción que toca (Recogido → Despachar).
  const [abrirVisto, setAbrirVisto] = useState(abrir);
  if (abrir !== abrirVisto) {
    setAbrirVisto(abrir);
    if (abrir > abrirVisto) {
      if (item.isRecogido) setDispatchOpen(true);
      else openModal();
    }
  }

  // Al confirmar (compra o salida de stock) el cuadro se cierra: Recoger solo se abre con su botón.
  const [estabaConfirmado, setEstabaConfirmado] = useState(item.isConfirmed);
  if (estabaConfirmado !== item.isConfirmed) {
    setEstabaConfirmado(item.isConfirmed);
    if (item.isConfirmed) setOpen(false);
  }

  const checkbox = (
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelected}
          disabled={item.isDespachado || locked}
          className="h-4 w-4 rounded border-input accent-[var(--primary)] disabled:opacity-40"
          aria-label={`Seleccionar ${item.productName}`}
        />
  );
  const producto = (
        <div className="flex items-center gap-3">
        <ProductThumb
          src={item.productImageUrl ?? ""}
          alt={item.productName}
          className="h-11 w-11 shrink-0 rounded-md border border-border object-cover"
        />
        <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground" title={item.productName}>
          {item.productName}
        </p>
        <p className="flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
          {item.productCode ? `${item.productCode} · ` : ""}x{item.quantity}
          {/* Color con su muestra al lado de la cantidad; se cambia en "Editar orden" (menú ⋯). */}
          {item.color || item.canChangeColor ? (
            <>
              {" · "}
              {item.colorFotoUrl ? (
                // La foto vive en el CRM (carta de colores).
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.colorFotoUrl} alt="" className="h-4 w-4 rounded-sm border border-border object-cover" />
              ) : null}
              {item.color || "sin color"}
            </>
          ) : null}
          {item.stockCostSource ? <> · {item.stockCostSource}</> : null}
        </p>
        {item.adicionales.map((extra, index) => (
          <p key={index} className="truncate text-xs text-muted-foreground">
            + {extra.descripcion} {formatMoney(extra.precio, currency)}
          </p>
        ))}
        </div>
        </div>
  );
  const detalle = (
        <Badge
          variant="outline"
          className={`text-[10px] ${
            item.requiresManufacturing
              ? "border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400"
              : "border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-400"
          }`}
        >
          {item.fulfillmentLabel}
        </Badge>
  );
  const estado = (
    <>
        {item.isEntregado ? (
          <button
            type="button"
            onClick={() => setReverseDeliveryOpen(true)}
            disabled={locked}
            title="Entregado - Click para reversar la entrega"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-600 transition disabled:pointer-events-none hover:bg-emerald-500/25 dark:text-emerald-400"
          >
            Entregado
            <RotateCcw className="h-3 w-3" />
          </button>
        ) : item.isDespachado ? (
          <button
            type="button"
            onClick={() => setUndoOpen(true)}
            disabled={locked}
            title="Despachado - Click para deshacer"
            className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-0.5 text-xs font-medium text-violet-600 transition disabled:pointer-events-none hover:bg-violet-500/25 dark:text-violet-400"
          >
            Despachado
            <RotateCcw className="h-3 w-3" />
          </button>
        ) : item.isRecogido ? (
          <button
            type="button"
            onClick={() => setUndoPickupOpen(true)}
            disabled={locked}
            title="Recogido - Click para deshacer"
            className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/15 px-2.5 py-0.5 text-xs font-medium text-blue-600 transition disabled:pointer-events-none hover:bg-blue-500/25 dark:text-blue-400"
          >
            Recogido
            <RotateCcw className="h-3 w-3" />
          </button>
        ) : item.isConfirmed ? (
          <button
            type="button"
            onClick={() => setUndoConfirmOpen(true)}
            disabled={locked}
            title="Fabricando - Click para deshacer"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-600 transition disabled:pointer-events-none hover:bg-emerald-500/25 dark:text-emerald-400"
          >
            Fabricando
            <RotateCcw className="h-3 w-3" />
          </button>
        ) : (
          <Badge variant="outline" className="border-border bg-muted text-muted-foreground">
            Sin confirmar
          </Badge>
        )}
    </>
  );
  const menu = (
    <>
        {/* Menú ⋯: primero la acción que sigue (Fabricar / Confirmar / Recoger / Despachar / Registrar entrega). */}
        {locked || (item.isDespachado && !item.isDeliveryReversed) ? (
          <span
            className="text-xs text-muted-foreground"
            title={
              item.isDespachado && item.dispatchCode
                ? `Despacho ${displayCode(item.dispatchCode)}${item.dispatchCarrierName ? ` - ${item.dispatchCarrierName}` : ""}`
                : undefined
            }
          >
            —
          </span>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Acciones de ${item.productName}`}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {item.isDeliveryReversed ? (
                <form action={adminRedeliverItemAction}>
                  <input type="hidden" name="returnTo" value={returnTo} />
                  <input type="hidden" name="orderItemId" value={item.id} />
                  <DropdownMenuItem asChild>
                    <button type="submit" className="w-full">
                      <PackageCheck className="mr-2 h-4 w-4" />
                      Registrar entrega
                    </button>
                  </DropdownMenuItem>
                </form>
              ) : item.isRecogido ? (
                <DropdownMenuItem onSelect={() => setDispatchOpen(true)}>
                  <Truck className="mr-2 h-4 w-4" />
                  Despachar
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={openModal}>
                  {item.isConfirmed ? (
                    <PackageCheck className="mr-2 h-4 w-4" />
                  ) : item.requiresManufacturing ? (
                    <Factory className="mr-2 h-4 w-4" />
                  ) : (
                    <Check className="mr-2 h-4 w-4" />
                  )}
                  {item.isConfirmed ? "Recoger" : item.requiresManufacturing ? "Fabricar" : "Confirmar"}
                </DropdownMenuItem>
              )}
              {item.quantity > 1 && !item.isDespachado && !item.hasProductionJob ? (
                <DropdownMenuItem onSelect={() => setSplitOpen(true)}>
                  <Scissors className="mr-2 h-4 w-4" />
                  Separar unidades
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
    </>
  );
  const dialogos = (
    <>
      <ResponsiveDialog open={open} onOpenChange={(value) => (value ? null : setOpen(false))} className="max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-3 rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/5 p-2.5">
              <ProductThumb
                src={item.productImageUrl ?? ""}
                alt={item.productName}
                className="h-12 w-12 shrink-0 rounded-md border border-border bg-muted object-cover"
              />
              <div className="min-w-0 space-y-0.5">
                <DialogTitle>{item.productName}</DialogTitle>
                <DialogDescription>
                  {item.quantity} x {formatMoney(item.unitPrice, currency)} - {item.fulfillmentLabel}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

            {/* Confirmacion de compra (solo antes de confirmar) */}
            {!item.isConfirmed ? (
              !item.requiresManufacturing ? (
                <form action={adminConfirmStockOrderItemAction} className="space-y-3">
                  <input type="hidden" name="returnTo" value={returnTo} />
                  <input type="hidden" name="orderItemId" value={item.id} />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs uppercase tracking-[0.2em] font-semibold text-foreground">
                      Confirmar salida de stock
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Precio de venta: {formatMoney(item.unitPrice, currency)}
                    </p>
                  </div>

                  <div className="grid gap-3 rounded-xl border border-border bg-muted/40 p-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <span className="text-sm font-medium text-foreground">Precio de fabrica</span>
                      <p className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground">
                        {formatMoney(item.factoryPrice, currency)}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-sm font-medium text-foreground">Costo que se va a usar</span>
                      <p className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground">
                        {item.stockExitCost ? (
                          <>
                            {formatMoney(item.stockExitCost.unitCost, currency)}
                            <span className="text-muted-foreground">
                              {" · "}
                              {item.stockExitCost.source === "catálogo" ? "costo de catálogo" : item.stockExitCost.source}
                            </span>
                          </>
                        ) : (
                          "—"
                        )}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Este producto ya esta en bodega. Al confirmar se descontaran {item.quantity}{" "}
                    {item.quantity === 1 ? "unidad" : "unidades"} del inventario. No genera saldo al proveedor.
                  </p>

                  <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <Button type="button" variant="outline" size="lg" className="h-11 md:h-9" onClick={() => setOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" size="lg" className="h-11 bg-emerald-600 text-white hover:bg-emerald-700 md:h-9">
                      <Check className="h-4 w-4" />
                      Confirmar y descontar de stock
                    </Button>
                  </div>
                </form>
              ) : hasSuppliers ? (
                <form action={adminConfirmOrderItemAction} className="space-y-3">
                  <input type="hidden" name="returnTo" value={returnTo} />
                  <input type="hidden" name="orderItemId" value={item.id} />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs uppercase tracking-[0.2em] font-semibold text-foreground">
                      Confirmacion de compra
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Precio de venta: {formatMoney(item.unitPrice, currency)}
                    </p>
                  </div>

                  <div className="grid gap-3 rounded-xl border border-border bg-muted/40 p-3 sm:grid-cols-2">
                    <label className="space-y-1.5">
                      <span className="text-sm font-medium text-foreground">Proveedor</span>
                      <select
                        name="supplierId"
                        value={confirmSupplierId}
                        onChange={(event) => {
                          setConfirmSupplierId(event.target.value);
                          const dia = fechaDeOf(event.target.value);
                          if (dia) setFechaFabricacion(dia);
                        }}
                        className="field-select"
                        required
                      >
                        {item.eleccionManual ? (
                          <option value="" disabled>
                            Elige proveedora
                          </option>
                        ) : null}
                        {item.suppliers.map((supplier) => (
                          <option key={supplier.id} value={supplier.id}>
                            {supplier.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-sm font-medium text-foreground">Costo de compra</span>
                      <MoneyInput
                        name="purchaseCost"
                        value={purchaseCost}
                        onValueChange={setPurchaseCost}
                        className="h-9"
                      />
                    </label>
                  </div>

                  {item.eleccionManual ? (
                    <p className="text-xs text-muted-foreground">
                      Este producto no tiene proveedora en el catálogo: elige la proveedora y escribe su precio por
                      unidad.
                    </p>
                  ) : null}

                  {pideFechaFabricacion ? (
                    <div className="rounded-xl border border-border bg-muted/40 p-3">
                      <FechaFabricacionField
                        value={fechaFabricacion}
                        onChange={setFechaFabricacion}
                        aviso={avisoOfExistente(ofsPorProveedora[confirmSupplierId])}
                      />
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between rounded-xl border border-[var(--primary)]/20 bg-[var(--primary)]/5 px-4 py-3">
                    <span className="text-sm font-semibold text-foreground">Total a pagar</span>
                    <span className="text-xl font-bold text-[var(--primary)]">
                      {formatMoney(confirmTotal, currency)}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Al confirmar se generara un saldo de cobro al proveedor por este monto.
                  </p>

                  <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <Button type="button" variant="outline" size="lg" className="h-11 md:h-9" onClick={() => setOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" size="lg" className="h-11 md:h-9" disabled={faltaFecha || faltaManual}>
                      Confirmar compra
                    </Button>
                  </div>
                </form>
              ) : (
                <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                  No hay proveedoras de fábrica activas. Créala en Proveedores para confirmar.
                </p>
              )
            ) : null}

            {/* Despacho: pago al proveedor + foto */}
            {item.isConfirmed ? (
              <div className="mt-2 space-y-4">
                {/* Resumen de solo lectura cuando ya esta recogido */}
                {item.isRecogido && !editing ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs uppercase tracking-[0.2em] font-semibold text-foreground">
                          Pago al proveedor
                        </p>
                        <div className="flex items-center gap-2">
                          <p className="text-xs text-muted-foreground">
                            Costo: {formatMoney(item.supplierCostTotal, currency)}
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => setEditing(true)}
                            aria-label="Editar despacho"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      {item.confirmedSupplierName ? (
                        <p className="text-xs text-muted-foreground">
                          Proveedor: {item.confirmedSupplierName}
                        </p>
                      ) : null}
                      {item.paymentStatus === "PAID" ? (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-emerald-600">Pagado al proveedor.</p>
                          {item.receiptUrl ? (
                            <button type="button" onClick={() => setReceiptUrl(item.receiptUrl)} className="inline-block">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={item.receiptUrl}
                                alt="Comprobante del proveedor"
                                className="h-28 w-28 cursor-zoom-in rounded-md border border-border object-cover"
                              />
                            </button>
                          ) : null}
                        </div>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                          Pago pendiente
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs uppercase tracking-[0.2em] font-semibold text-foreground">
                        Foto del producto terminado
                      </p>
                      {item.photos.length === 0 ? (
                        <p className="text-xs text-muted-foreground">Aun sin fotos.</p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {item.photos.map((photo) => (
                            <a key={photo.id} href={photo.url} target="_blank" rel="noreferrer" className="inline-block">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={photo.url}
                                alt={photo.name ?? "Foto del producto"}
                                className="h-16 w-16 rounded-md border border-border object-cover"
                              />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}

                {showDispatchForm ? (
                <form action={adminDispatchItemAction} className="space-y-4">
                  <input type="hidden" name="returnTo" value={returnTo} />
                  <input type="hidden" name="orderItemId" value={item.id} />

                  <input type="hidden" name="paymentMode" value="PAY_LATER" />

                  <p className="text-sm text-foreground">
                    {item.confirmedSupplierName ? `${item.confirmedSupplierName}: ` : ""}
                    {formatMoney(item.supplierCostTotal, currency)}
                    {" - "}
                    Abono: {formatMoney(item.supplierPaidTotal, currency)}
                  </p>

                  <div className="space-y-2">
                    <p className="text-xs uppercase tracking-[0.2em] font-semibold text-foreground">
                      Foto del producto terminado
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {item.photos.map((photo) => (
                        <span key={photo.id} className="relative inline-block">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.url}
                            alt={photo.name ?? "Foto del producto"}
                            className="h-16 w-16 rounded-md border border-border object-cover"
                          />
                          <button
                            type="submit"
                            form={`del-photo-${photo.id}`}
                            className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-white bg-red-600 text-white shadow-sm transition hover:bg-red-700"
                            aria-label={`Quitar foto ${photo.name ?? ""}`}
                            title="Quitar foto"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                      {/* Miniaturas de las fotos recien seleccionadas (pendientes de guardar) */}
                      {selectedPhotos.map((preview, index) => (
                        <span
                          key={preview}
                          className="relative inline-block"
                          title="Pendiente de guardar"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={preview}
                            alt={`Foto seleccionada ${index + 1}`}
                            className="h-16 w-16 rounded-md border-2 border-blue-500 object-cover"
                          />
                          <span className="absolute -right-1.5 -top-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full border border-white bg-blue-600 text-[9px] font-bold text-white shadow-sm">
                            +
                          </span>
                        </span>
                      ))}
                      <label
                        className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border text-muted-foreground transition hover:border-ring hover:text-foreground"
                        title="Agregar fotos"
                      >
                        <ImagePlus className="h-5 w-5" />
                        <span className="text-[10px] font-medium">Fotos</span>
                        <input
                          type="file"
                          name="photos"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(event) => {
                            const files = Array.from(event.target.files ?? []);
                            setSelectedPhotos(files.map((file) => URL.createObjectURL(file)));
                          }}
                        />
                      </label>
                    </div>
                    {selectedPhotos.length > 0 ? (
                      <p className="text-xs font-medium text-blue-600">
                        {selectedPhotos.length}{" "}
                        {selectedPhotos.length === 1 ? "foto lista" : "fotos listas"} para subir.
                        Guarda para confirmar.
                      </p>
                    ) : null}
                  </div>

                  <div className="flex gap-2">
                    {editing ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1"
                        onClick={() => setEditing(false)}
                      >
                        Cancelar
                      </Button>
                    ) : null}
                    <DispatchSubmitButton editing={editing} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Sin al menos una foto del producto terminado no se puede recoger.
                  </p>
                </form>
                ) : null}

                {/* Formularios para quitar fotos (los activa la "x" sobre cada miniatura) */}
                {showDispatchForm
                  ? item.photos.map((photo) => (
                      <form key={photo.id} id={`del-photo-${photo.id}`} action={adminDeleteOrderItemPhotoAction} className="hidden">
                        <input type="hidden" name="returnTo" value={returnTo} />
                        <input type="hidden" name="photoId" value={photo.id} />
                      </form>
                    ))
                  : null}
              </div>
            ) : null}
      </ResponsiveDialog>

      <Dialog open={dispatchOpen} onOpenChange={(value) => (value ? null : setDispatchOpen(false))}>
        <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <ProductThumb
                src={item.productImageUrl ?? ""}
                alt={item.productName}
                className="h-11 w-11 shrink-0 rounded-md border border-border bg-muted object-cover"
              />
              <div className="min-w-0 space-y-0.5">
                <DialogTitle>{item.productName}</DialogTitle>
                <DialogDescription>
                  {item.productCode ? `${item.productCode} · ` : ""}x{item.quantity}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-2.5 text-xs text-muted-foreground">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              <span className="font-medium text-foreground">Entrega:</span> {defaultAddress || "Sin direccion"}
            </span>
          </div>

            <form action={adminDispatchOrderItemAction} className="space-y-3">
              <input type="hidden" name="returnTo" value={returnTo} />
              <input type="hidden" name="orderId" value={item.orderId} />
              <input type="hidden" name="orderItemId" value={item.id} />

              <div className={isDispatchShipping ? "grid gap-3 sm:grid-cols-2" : ""}>
                <div className="space-y-1">
                  <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    Modalidad de entrega
                  </label>
                  <select
                    name="deliveryType"
                    value={dispatchDeliveryType}
                    onChange={(event) =>
                      setDispatchDeliveryType(event.target.value as "COUNTER" | "PICKUP" | "SHIPPING")
                    }
                    className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                  >
                    <option value="SHIPPING">Transportadora</option>
                    <option value="PICKUP">Recoge en Bodega</option>
                  </select>
                  {!isDispatchShipping ? (
                    <p className="text-xs text-muted-foreground">
                      Sin transportadora ni costo de envío.
                    </p>
                  ) : null}
                </div>

                {isDispatchShipping ? (
                  <div className="space-y-1">
                    <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                      Transportadora
                    </label>
                    <CarrierSelect
                      carriers={carriers}
                      className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                    />
                    {carriers.length === 0 ? (
                      <p className="text-xs text-destructive">
                        No hay proveedores registrados. Crea la transportadora en Proveedores.
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="space-y-1">
                <label htmlFor={`estimated-delivery-${item.id}`} className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  Fecha y hora estimada de entrega
                </label>
                <Input
                  id={`estimated-delivery-${item.id}`}
                  type="datetime-local"
                  name="estimatedDeliveryAt"
                  required
                  className="h-8 text-sm"
                />
              </div>

              {isDispatchShipping ? (
                <>

                  <div className="space-y-1">
                    <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                      Costo de envio (gasto de la venta)
                    </label>
                    <MoneyInput
                      name="shippingCost"
                      value={dispatchShippingCost}
                      onValueChange={setDispatchShippingCost}
                    />
                  </div>

                  <LegPaymentFields
                    accounts={accounts}
                    amount={Number(dispatchShippingCost) || 0}
                    accountFieldName="accountId"
                    receiptFieldName="shippingReceipt"
                  />

                  <ExtraShippingLegsFields
                    carriers={carriers}
                    accounts={accounts}
                    currency={currency}
                    mainAmount={Number(dispatchShippingCost) || 0}
                  />

                  <p className="text-xs text-muted-foreground">
                    Al transportador se le paga de una: cada envío con valor necesita la cuenta y el comprobante.
                  </p>

                  <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-border p-3 text-sm text-foreground">
                    <input
                      type="checkbox"
                      name="directDelivery"
                      value="1"
                      checked={directDelivery}
                      onChange={(event) => setDirectDelivery(event.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]"
                    />
                    Entrega directa, sin guía (transportador que no da número de guía)
                  </label>

                  {!directDelivery ? (
                    <div className="space-y-1">
                      <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                        Foto de la guia
                      </label>
                      <Input
                        type="file"
                        name="trackingPhoto"
                        accept="image/*,application/pdf"
                        className="h-8 text-xs"
                      />
                    </div>
                  ) : null}

                  {embalajeListo ? <EmbalajeYaSubido fotos={item.embalajeFotos} /> : null}
                  <div className="space-y-1">
                    <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                      Foto 1: producto empacado, paquete abierto
                    </label>
                    <Input type="file" name="embalajeAbierto" accept="image/*" required={!embalajeListo} className="h-8 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                      Foto 2: paquete cerrado con la guía
                    </label>
                    <Input type="file" name="embalajeCerrado" accept="image/*" required={!embalajeListo} className="h-8 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                      Fotos extra (hasta 3)
                    </label>
                    <Input type="file" name="embalajeExtra" accept="image/*" multiple className="h-8 text-xs" />
                  </div>

                  <input type="hidden" name="shippingAddress" value={defaultAddress} />
                  {shipmentDefaults ? <ShipmentDispatchFields defaults={shipmentDefaults} /> : null}
                </>
              ) : null}
              <div className="space-y-1">
                <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Notas</label>
                <Textarea name="notes" placeholder="Observaciones internas" />
              </div>

              <DispatchItemSubmitButton />
            </form>
        </DialogContent>
      </Dialog>

      <Dialog open={undoOpen} onOpenChange={(value) => (value ? null : setUndoOpen(false))}>
        <DialogContent className="max-h-[88vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Reversar despacho</DialogTitle>
            <DialogDescription>
              <span className="font-medium text-foreground">{item.productName}</span> sale del despacho
              {item.dispatchCode ? ` ${displayCode(item.dispatchCode)}` : ""} y vuelve a &quot;Recogido&quot; para
              despacharlo de nuevo. Si va solo en ese despacho, se anulan el despacho y su flete; si va con otros
              productos, ellos siguen despachados y el flete no cambia. Queda anotado con el motivo.
            </DialogDescription>
          </DialogHeader>
          <form action={adminUndoDispatchItemAction} className="space-y-3">
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="orderItemId" value={item.id} />
            <ReversalReasonFields onReadyChange={setUndoReady} />
            <UndoDispatchSubmitButton ready={undoReady} />
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={reverseDeliveryOpen} onOpenChange={(value) => (value ? null : setReverseDeliveryOpen(false))}>
        <DialogContent className="max-h-[88vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Reversar entrega</DialogTitle>
            <DialogDescription>
              <span className="font-medium text-foreground">{item.productName}</span> vuelve a &quot;Despachado&quot;.
              Los demás productos{item.dispatchCode ? ` del despacho ${displayCode(item.dispatchCode)}` : ""} siguen
              entregados y la orden, el flete y los pagos no cambian. Queda anotado con el motivo.
            </DialogDescription>
          </DialogHeader>
          <form action={adminReverseItemDeliveryAction} className="space-y-3">
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="orderItemId" value={item.id} />
            <ReversalReasonFields onReadyChange={setReverseDeliveryReady} pideFotoLlegada />
            <ReverseDeliverySubmitButton ready={reverseDeliveryReady} />
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={splitOpen} onOpenChange={(value) => (value ? null : setSplitOpen(false))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Separar unidades</DialogTitle>
            <DialogDescription>
              <span className="font-medium text-foreground">{item.productName}</span> (x{item.quantity}) se
              divide en dos lineas con el mismo precio, para entregar o devolver solo una parte. El total de
              la orden no cambia.
            </DialogDescription>
          </DialogHeader>
          <form action={adminSplitOrderItemAction} className="space-y-3">
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="orderItemId" value={item.id} />
            <label className="block text-sm">
              Unidades a separar (1 a {item.quantity - 1})
              <Input name="splitQty" type="number" min={1} max={item.quantity - 1} defaultValue={1} required />
            </label>
            <Button type="submit" className="w-full">Separar</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={undoPickupOpen} onOpenChange={(value) => (value ? null : setUndoPickupOpen(false))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{item.requiresManufacturing ? "Deshacer recogido" : "Devolver a stock"}</DialogTitle>
            <DialogDescription>
              {item.requiresManufacturing ? (
                <>
                  <span className="font-medium text-foreground">{item.productName}</span> volvera al
                  estado &quot;Fabricando&quot;. Se eliminaran las fotos del producto terminado y se revertira el
                  cargo/pago al proveedor generado al recogerlo.
                </>
              ) : (
                <>
                  <span className="font-medium text-foreground">{item.productName}</span> se devolvera al
                  inventario (x{item.quantity}) y volvera al estado &quot;Sin confirmar&quot;. No genera ni revierte
                  cargos al proveedor.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <form action={adminUndoPickupOrderItemAction} className="space-y-3">
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="orderItemId" value={item.id} />
            <UndoPickupSubmitButton label={item.requiresManufacturing ? "Si, deshacer recogido" : "Si, devolver a stock"} />
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={undoConfirmOpen} onOpenChange={(value) => (value ? null : setUndoConfirmOpen(false))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Deshacer fabricacion</DialogTitle>
            <DialogDescription>
              <span className="font-medium text-foreground">{item.productName}</span> volvera al
              estado &quot;Sin confirmar&quot;. Se eliminara su orden de produccion y se limpiara el proveedor
              y costo confirmado.
            </DialogDescription>
          </DialogHeader>
          <form action={adminUndoConfirmOrderItemAction} className="space-y-3">
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="orderItemId" value={item.id} />
            <UndoConfirmSubmitButton />
          </form>
        </DialogContent>
      </Dialog>
      <ReceiptLightbox url={receiptUrl} onClose={() => setReceiptUrl(null)} />
    </>
  );

  // Celular: una tarjeta por producto; la acción que toca va en la barra de abajo (OrderItemsTable).
  if (variant === "card") {
    return (
      <Card size="sm" className={selected ? "ring-2 ring-primary/40" : undefined}>
        <CardContent className="space-y-2">
          <div className="flex items-start gap-2">
            {/* La casilla ocupa 44 px para tocarla fácil; sirve para Confirmar/Recoger/Despachar en lote. */}
            <label className="-ml-2 -mt-1 flex size-11 shrink-0 cursor-pointer items-center justify-center">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelected}
          disabled={item.isDespachado || locked}
          className="h-4 w-4 rounded border-input accent-[var(--primary)] disabled:opacity-40"
          aria-label={`Seleccionar ${item.productName}`}
        />
            </label>
            <div className="min-w-0 flex-1">{producto}</div>
            <div className="shrink-0">{menu}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2 pl-9">
            {detalle}
            {estado}
          </div>
        </CardContent>
        {dialogos}
      </Card>
    );
  }

  return (
    <TableRow data-state={selected ? "selected" : undefined}>
      <TableCell className="w-8">{checkbox}</TableCell>
      {/* w-full + max-w-0: la columna toma el espacio libre y el nombre va en un renglón con «…». */}
      <TableCell className="w-full max-w-0">{producto}</TableCell>
      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{detalle}</TableCell>
      <TableCell>{estado}</TableCell>
      <TableCell className="text-right">
        {menu}
        {dialogos}
      </TableCell>
    </TableRow>
  );
}
