"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, MoreHorizontal, PackageCheck, PackageX, Pencil, RotateCcw, Wallet } from "lucide-react";
import { OrderReturnDialog, type OrderReturnDialogProps } from "@/components/admin/order-return-dialog";
import {
  adminCancelOrderAction,
  adminReactivateOrderAction,
  adminCancelSaleItemAction,
  previsualizarCancelarProductoAction,
  adminUpdateOrderStatusAction,
} from "@/app/actions/orders-actions";
import { useFormStatus } from "react-dom";
import type { VistaCancelar } from "@/lib/sale-item-swap.server";
import { adminUpdateOrderItemsFulfillmentAction } from "@/app/actions/order-item-actions";
import { Button } from "@/components/ui/button";
import { MotivoRetroactivoField } from "@/components/admin/motivo-retroactivo-field";
import { ChangeItemColorDialog } from "@/components/admin/change-item-color-dialog";
import { ChangeItemImageDialog } from "@/components/admin/change-item-image-dialog";
import { ChangeItemModeDialog } from "@/components/admin/change-item-mode-dialog";
import { ChangeStockSourceDialog } from "@/components/admin/change-stock-source-dialog";
import { ChangeComboPieceDialog } from "@/components/admin/change-combo-piece-dialog";
import { stripCodeZeros } from "@/lib/code-display";
import { AddItemExtraDialog } from "@/components/admin/add-item-extra-dialog";
import { FixItemCostDialog } from "@/components/admin/fix-item-cost-dialog";
import { CONFIRMAR_FECHA_ABONOS_FIELD, avisoFechaAbonos } from "@/lib/order-date-edit";
import type { ParteElegida, ParteParaCotizar } from "@/lib/product-parts";
import {
  ChangePaymentMethodDialog,
  type ChangePaymentMethodProps,
} from "@/modules/ventas/presentation/change-payment-method-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CANCEL_BLOCK_DISPATCH,
  CANCEL_NOTES_MAX,
  CANCEL_OTHER_MAX,
  CANCEL_OTHER_MIN,
  CANCEL_REASONS,
  REACTIVATE_MAX,
  REACTIVATE_MIN,
} from "@/lib/order-cancellation";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type OrderStatus =
  | "DRAFT"
  | "RELEASED"
  | "IN_PRODUCTION"
  | "READY_FOR_DISPATCH"
  | "DISPATCHED"
  | "COMPLETED"
  | "CANCELLED";

type OrderEditItem = {
  id: string;
  name: string;
  code: string | null;
  quantity: number;
  fulfillmentMode: "STOCK" | "MANUFACTURE" | "MIXED";
  /** Color e imagen de la línea: se cambian desde este cuadro (cada uno se guarda con su propio botón). */
  color?: string;
  /** Muestra del color (carta del CRM); sin ella se escribe el nombre. */
  colorFotoUrl?: string;
  canChangeColor?: boolean;
  /** Pieza de stock de un combo: «Cambiar pieza» por otra que el combo acepte. */
  cambiarPieza?: boolean;
  imagenManual?: string | null;
  imagenCatalogo?: string | null;
  partesDef?: ParteParaCotizar[];
  partesElegidas?: ParteElegida[];
  /** Venta abierta: se puede cancelar este producto (el servidor revisa lo demás). */
  canCancel?: boolean;
  /** «Cambiar producto»: abre el editor de la cotización en modo cambio. */
  swapHref?: string;
  /** Ya confirmado: se pasa a Stock o a Fabricación con su cuadro (antes y después), no con el selector. */
  cambioModo?: "A_STOCK" | "A_FABRICACION" | null;
  /** Ya salió de stock: «Sale de: COM-12» con las compras que traen la pieza (se cambia con su cuadro). */
  saleDe?: { actual: string | null; costo: number | null; compras: { id: string; code: string; corto: string; etiqueta: string }[] } | null;
  /** «Agregar adicional»: el costo solo se pide en fabricación con proveedora confirmada. */
  puedeCostoAdicional?: boolean;
  /** «Corregir costo de compra»: fabricación confirmada, solo ADMIN (el servidor revisa lo demás). */
  puedeCorregirCosto?: boolean;
};

const pesos = (v: number) => `$${Math.round(v).toLocaleString("es-CO")}`;

function CancelItemSubmit({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="destructive" disabled={pending || disabled}>
      {pending ? "Cancelando..." : "Cancelar producto"}
    </Button>
  );
}

type OrderActionsMenuProps = {
  orderId: string;
  status: OrderStatus;
  // Una compra completada se puede anular (con motivo); una venta completada no.
  isPurchase?: boolean;
  returnTo: string;
  items: OrderEditItem[];
  // Fecha actual de la orden (YYYY-MM-DD) para precargar el campo de edicion.
  orderDate: string;
  // Día (AAAA-MM-DD, hora Colombia) de cada abono de la venta: para avisar cuántos mueve la fecha nueva.
  paymentDays?: string[];
  // Cuadro "Cancelar orden": OF sin recibir (no se cancelan solas), despacho vivo (bloquea) y cobros (aviso).
  openOfs?: { code: string; supplierName: string; products: string; href: string }[];
  hasActiveDispatch?: boolean;
  hasPayments?: boolean;
  // "Cambiar forma de pago" (solo en ventas y con permiso de Ventas o Cotizaciones).
  paymentMethod?: ChangePaymentMethodProps | null;
  // "Registrar devolución" (solo si la orden tiene algo por devolver).
  returnDialog?: OrderReturnDialogProps | null;
  // ?editar=1 (enlace «Cambiar producto» de Ventas): «Editar orden» abre sola.
  abrirEditar?: boolean;
};

const STATUS_ACTIONS: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  DRAFT: { status: "RELEASED", label: "Liberar" },
  RELEASED: { status: "IN_PRODUCTION", label: "Iniciar produccion" },
  READY_FOR_DISPATCH: { status: "DISPATCHED", label: "Marcar despachada" },
  DISPATCHED: { status: "COMPLETED", label: "Cerrar orden" },
};

export function OrderActionsMenu({
  orderId,
  status,
  isPurchase = false,
  returnTo,
  items,
  orderDate,
  paymentDays = [],
  openOfs = [],
  hasActiveDispatch = false,
  hasPayments = false,
  paymentMethod = null,
  returnDialog = null,
  abrirEditar = false,
}: OrderActionsMenuProps) {
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  // Producto a cancelar (cuadro encima de "Editar orden").
  const [cancelItem, setCancelItem] = useState<OrderEditItem | null>(null);
  const [cancelItemReason, setCancelItemReason] = useState("");
  // Antes y después de cancelarlo (se calcula al abrir el cuadro, sin guardar nada).
  const [cancelVista, setCancelVista] = useState<VistaCancelar | { error: string } | null>(null);
  // En un combo: cancelar solo esta pieza (por defecto) o el combo completo.
  const [soloPieza, setSoloPieza] = useState(true);
  const [esCombo, setEsCombo] = useState(false);
  useEffect(() => {
    if (!cancelItem) return;
    let vivo = true;
    setCancelVista(null);
    previsualizarCancelarProductoAction(cancelItem.id, soloPieza)
      .then((res) => {
        if (!vivo) return;
        setCancelVista(res);
        if (!("error" in res)) setEsCombo(res.esCombo);
      })
      .catch(() => vivo && setCancelVista({ error: "No se pudo calcular el antes y el después." }));
    return () => {
      vivo = false;
    };
  }, [cancelItem, soloPieza]);
  // Producto confirmado que se pasa a Stock / Fabricación (cuadro encima de "Editar orden").
  const [modoItem, setModoItem] = useState<OrderEditItem | null>(null);
  // Pieza de stock a la que se le cambia la compra de donde sale (cuadro encima de "Editar orden").
  const [compraStock, setCompraStock] = useState<{ item: OrderEditItem; compraId: string } | null>(null);
  const [piezaItem, setPiezaItem] = useState<OrderEditItem | null>(null);
  // Producto al que se le suma un adicional con precio (cuadro encima de "Editar orden").
  const [adicionalItem, setAdicionalItem] = useState<OrderEditItem | null>(null);
  const [costoItem, setCostoItem] = useState<OrderEditItem | null>(null);
  const statusAction = STATUS_ACTIONS[status];
  const canCancel = status !== "CANCELLED" && (isPurchase || status !== "COMPLETED");
  const [editOpen, setEditOpen] = useState(abrirEditar);
  const [cancelOpen, setCancelOpen] = useState(false);
  // Reactivar: solo una orden de venta cancelada (el servidor revisa además que la venta no esté cancelada).
  const canReactivate = status === "CANCELLED" && !isPurchase;
  const [reactivateOpen, setReactivateOpen] = useState(false);
  const [reactivateReason, setReactivateReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [cancelReasonText, setCancelReasonText] = useState("");
  const cancelReady =
    !hasActiveDispatch &&
    cancelReason !== "" &&
    (cancelReason !== "OTRO" || cancelReasonText.trim().length >= CANCEL_OTHER_MIN);
  // Modo elegido por producto dentro del modal (controlado).
  const modosIniciales = () =>
    Object.fromEntries(
      items.map((item) => [item.id, item.fulfillmentMode === "MANUFACTURE" ? "MANUFACTURE" : "STOCK"]),
    ) as Record<string, "STOCK" | "MANUFACTURE">;
  const [modes, setModes] = useState(modosIniciales);
  // Fecha de la orden dentro del modal (controlada).
  const [date, setDate] = useState(orderDate);
  // Solo si la fecha cambió: aviso de los abonos que se mueven y la casilla para confirmarlo.
  const fechaCambio = date !== orderDate;
  const avisoAbonos = fechaCambio ? avisoFechaAbonos(paymentDays, date) : null;
  const [confirmaAbonos, setConfirmaAbonos] = useState(false);
  // Producto cuyo cuadro de color o de imagen está abierto (encima de "Editar orden").
  // Se guarda el valor al abrir: al guardarse uno nuevo el cuadro se cierra solo.
  const [colorAbierto, setColorAbierto] = useState<{ id: string; color: string } | null>(null);
  const [imagenAbierta, setImagenAbierta] = useState<{ id: string; imagen: string | null } | null>(null);
  const colorItem = items.find((item) => item.id === colorAbierto?.id && (item.color ?? "") === colorAbierto.color);
  const imagenItem = items.find(
    (item) => item.id === imagenAbierta?.id && (item.imagenManual ?? null) === imagenAbierta.imagen,
  );
  const selectClass =
    "h-9 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

  const openEdit = () => {
    setModes(modosIniciales());
    setDate(orderDate);
    setConfirmaAbonos(false);
    setEditOpen(true);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label="Acciones de la orden">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={openEdit}>
            <Pencil className="mr-2 h-4 w-4" />
            Editar orden
          </DropdownMenuItem>
          {paymentMethod ? (
            <DropdownMenuItem onSelect={() => setPaymentOpen(true)}>
              <Wallet className="mr-2 h-4 w-4" />
              Cambiar forma de pago
            </DropdownMenuItem>
          ) : null}
          {returnDialog ? (
            <DropdownMenuItem onSelect={() => setReturnOpen(true)}>
              <PackageX className="mr-2 h-4 w-4" />
              Registrar devolución
            </DropdownMenuItem>
          ) : null}
          {statusAction ? (
            <form action={adminUpdateOrderStatusAction}>
              <input type="hidden" name="returnTo" value={returnTo} />
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="status" value={statusAction.status} />
              <DropdownMenuItem asChild>
                <button type="submit" className="w-full">
                  {statusAction.label}
                </button>
              </DropdownMenuItem>
            </form>
          ) : null}
          {canCancel ? <DropdownMenuSeparator /> : null}
          {canCancel ? (
            <DropdownMenuItem
              onSelect={() => setCancelOpen(true)}
              className="text-destructive focus:text-destructive"
            >
              Cancelar
            </DropdownMenuItem>
          ) : null}
          {canReactivate ? (
            <DropdownMenuItem onSelect={() => setReactivateOpen(true)}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reactivar
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      {paymentMethod ? (
        <ChangePaymentMethodDialog {...paymentMethod} open={paymentOpen} onOpenChange={setPaymentOpen} />
      ) : null}
      {returnDialog ? <OrderReturnDialog {...returnDialog} open={returnOpen} onOpenChange={setReturnOpen} /> : null}

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="max-h-[88vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Cancelar orden</DialogTitle>
          </DialogHeader>
          <form action={adminCancelOrderAction} className="space-y-3">
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="orderId" value={orderId} />
            <div className="space-y-1.5">
              <label htmlFor="order-cancel-reason" className="text-sm font-medium text-foreground">
                Motivo
              </label>
              <select
                id="order-cancel-reason"
                name="cancelReason"
                required
                value={cancelReason}
                onChange={(event) => setCancelReason(event.target.value)}
                className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              >
                <option value="" disabled>
                  Elige el motivo
                </option>
                {CANCEL_REASONS.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            {cancelReason === "OTRO" ? (
              <div className="space-y-1.5">
                <label htmlFor="order-cancel-reason-text" className="text-sm font-medium text-foreground">
                  ¿Cuál es el motivo?
                </label>
                <Input
                  id="order-cancel-reason-text"
                  name="cancelReasonText"
                  value={cancelReasonText}
                  onChange={(event) => setCancelReasonText(event.target.value)}
                  required
                  minLength={CANCEL_OTHER_MIN}
                  maxLength={CANCEL_OTHER_MAX}
                  placeholder={`Mínimo ${CANCEL_OTHER_MIN} letras`}
                  className="h-8 text-sm"
                />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <label htmlFor="order-cancel-notes" className="text-sm font-medium text-foreground">
                Notas
              </label>
              <Textarea
                id="order-cancel-notes"
                name="cancelNotes"
                rows={2}
                maxLength={CANCEL_NOTES_MAX}
                placeholder="Opcional"
              />
              <p className="text-xs text-muted-foreground">
                {isPurchase
                  ? "La compra queda anulada con sus pagos visibles. El stock no cambia."
                  : "El motivo y las notas quedan en el historial de la orden."}
              </p>
            </div>
            {hasActiveDispatch ? (
              <p className="flex items-start gap-1.5 rounded-md border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  {CANCEL_BLOCK_DISPATCH} (en este mismo menú; si aún no salió, cancela el despacho primero).
                </span>
              </p>
            ) : null}
            {hasPayments ? (
              <p className="flex items-start gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>Esta venta tiene cobros registrados: revísalos a mano; cancelar no cambia la plata.</span>
              </p>
            ) : null}
            {openOfs.length > 0 ? (
              <div className="space-y-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-800 dark:text-amber-300">
                <p className="font-medium">
                  OF sin recibir: no se cancelan solas. Avísale a la proveedora a mano.
                </p>
                <ul className="space-y-1">
                  {openOfs.map((of) => (
                    <li key={of.code} className="break-words">
                      <Link href={of.href} target="_blank" rel="noreferrer" className="font-medium underline">
                        {of.code}
                      </Link>{" "}
                      · {of.supplierName} · {of.products}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCancelOpen(false)}>
                Volver
              </Button>
              <Button type="submit" variant="destructive" disabled={!cancelReady}>
                Cancelar orden
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={reactivateOpen} onOpenChange={setReactivateOpen}>
        <DialogContent className="max-h-[88vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Reactivar orden</DialogTitle>
          </DialogHeader>
          <form action={adminReactivateOrderAction} className="space-y-3">
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="orderId" value={orderId} />
            <div className="space-y-1.5">
              <label htmlFor="order-reactivate-reason" className="text-sm font-medium text-foreground">
                Motivo
              </label>
              <Input
                id="order-reactivate-reason"
                name="reactivateReason"
                value={reactivateReason}
                onChange={(event) => setReactivateReason(event.target.value)}
                required
                minLength={REACTIVATE_MIN}
                maxLength={REACTIVATE_MAX}
                placeholder={`Mínimo ${REACTIVATE_MIN} letras`}
                className="h-8 text-sm"
              />
              <p className="text-xs text-muted-foreground">
                La orden vuelve al estado que tenía antes de cancelarse. Si al cancelar se devolvieron piezas al
                inventario, se vuelven a sacar. La venta y los cobros no cambian.
              </p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReactivateOpen(false)}>
                Volver
              </Button>
              <Button type="submit" disabled={reactivateReason.trim().length < REACTIVATE_MIN}>
                <RotateCcw className="mr-1.5 h-4 w-4" />
                Reactivar orden
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={(open) => (open ? null : setEditOpen(false))}>
        <DialogContent className="max-h-[88vh] max-w-2xl overflow-x-hidden overflow-y-auto">
          <DialogHeader className="flex-row flex-wrap items-center gap-3 pr-8">
            <DialogTitle>Editar orden</DialogTitle>
            {/* Fecha de la orden al lado del título; va en el formulario de abajo (atributo form). */}
            <input
              form="order-edit-form"
              aria-label="Fecha de la orden"
              title="Fecha de la orden (si la cambias, también cambia la fecha de los abonos de la venta)"
              // Sin cambiar la fecha no se manda: así no se tocan las fechas de los abonos.
              name={fechaCambio ? "orderDate" : undefined}
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setConfirmaAbonos(false);
              }}
              className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            />
          </DialogHeader>

          <form id="order-edit-form" action={adminUpdateOrderItemsFulfillmentAction} className="space-y-3">
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="orderId" value={orderId} />

            <div className="space-y-1.5 empty:hidden">
              {fechaCambio ? (
                <p className="text-xs text-muted-foreground">Al cambiar la fecha también cambia la fecha de los abonos de la venta.</p>
              ) : null}
              {avisoAbonos ? (
                <div className="space-y-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-800 dark:text-amber-300">
                  <p className="flex items-start gap-1.5 font-medium">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{avisoAbonos}.</span>
                  </p>
                  <label className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      name={CONFIRMAR_FECHA_ABONOS_FIELD}
                      value="1"
                      checked={confirmaAbonos}
                      onChange={(event) => setConfirmaAbonos(event.target.checked)}
                      className="mt-0.5"
                    />
                    <span>Sí, cambiar también la fecha de los abonos</span>
                  </label>
                </div>
              ) : null}
              <MotivoRetroactivoField fecha={date} fechaOriginal={orderDate} className="mt-2" />
            </div>

            {/* Una fila por producto: foto (clic = cambiar imagen), producto, compra de donde sale y estado. */}
            <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full min-w-[540px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="w-14 py-2 pr-2 font-medium">Foto</th>
                    <th className="py-2 pr-2 font-medium">Producto</th>
                    <th className="w-28 py-2 pr-2 font-medium">Compra</th>
                    <th className="w-32 py-2 font-medium">
                      {items.length > 1 ? (
                        <select
                          value=""
                          onChange={(event) => {
                            if (!event.target.value) return;
                            const mode = event.target.value === "MANUFACTURE" ? "MANUFACTURE" : "STOCK";
                            setModes(Object.fromEntries(items.map((item) => [item.id, mode])));
                          }}
                          aria-label="Cambiar el estado de todos"
                          className={`${selectClass} h-8 w-full text-xs`}
                        >
                          <option value="">Estado (todos)</option>
                          <option value="STOCK">Stock</option>
                          <option value="MANUFACTURE">Fabricación</option>
                        </select>
                      ) : (
                        "Estado"
                      )}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const foto = item.imagenManual ?? item.imagenCatalogo ?? null;
                    const compraActual = item.saleDe?.compras.find((c) => c.code === item.saleDe?.actual);
                    return (
                      <tr key={item.id} className="border-b border-border align-top last:border-0">
                        <td className="py-2 pr-2">
                          {item.canChangeColor ? (
                            <button
                              type="button"
                              onClick={() => setImagenAbierta({ id: item.id, imagen: item.imagenManual ?? null })}
                              title="Cambiar imagen"
                              aria-label={`Cambiar imagen de ${item.name}`}
                              className="relative block h-12 w-12 overflow-hidden rounded-md border border-border bg-muted hover:opacity-80"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              {foto ? <img src={foto} alt="" className="h-full w-full object-cover" /> : null}
                              <span className="absolute bottom-0.5 right-0.5 rounded-full bg-background/90 p-0.5 shadow-sm">
                                <Pencil className="h-3 w-3 text-foreground" />
                              </span>
                            </button>
                          ) : foto ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={foto} alt="" className="h-12 w-12 rounded-md border border-border object-cover" />
                          ) : null}
                        </td>
                        <td className="space-y-0.5 py-2 pr-2">
                          <p className="break-words font-medium text-foreground">{item.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.code ? `${item.code} · ` : ""}x{item.quantity}
                          </p>
                          {item.color || item.canChangeColor ? (
                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              {item.colorFotoUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={item.colorFotoUrl} alt={item.color} title={item.color} className="h-5 w-5 rounded border border-border object-cover" />
                              ) : (
                                <span className="break-words">{item.color || "sin color"}</span>
                              )}
                              {item.canChangeColor ? (
                                <button
                                  type="button"
                                  onClick={() => setColorAbierto({ id: item.id, color: item.color ?? "" })}
                                  title="Cambiar color"
                                  aria-label={`Cambiar color de ${item.name}`}
                                  className="rounded p-0.5 hover:bg-muted hover:text-foreground"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              ) : null}
                            </p>
                          ) : null}
                          {item.swapHref || item.canCancel || item.canChangeColor || item.puedeCorregirCosto || item.cambioModo === "A_STOCK" || item.cambiarPieza ? (
                            <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                              {item.canChangeColor ? (
                                <button type="button" onClick={() => setAdicionalItem(item)} className="text-foreground underline hover:opacity-80">
                                  Agregar adicional
                                </button>
                              ) : null}
                              {item.puedeCorregirCosto ? (
                                <button type="button" onClick={() => setCostoItem(item)} className="text-foreground underline hover:opacity-80">
                                  Corregir costo de compra
                                </button>
                              ) : null}
                              {item.cambiarPieza ? (
                                <button type="button" onClick={() => setPiezaItem(item)} className="text-foreground underline hover:opacity-80">
                                  Cambiar pieza
                                </button>
                              ) : null}
                              {/* A fabricación se pasa con el selector de Estado (abre el mismo cuadro). */}
                              {item.cambioModo === "A_STOCK" ? (
                                <button type="button" onClick={() => setModoItem(item)} className="text-foreground underline hover:opacity-80">
                                  Pasar a stock
                                </button>
                              ) : null}
                              {item.swapHref ? (
                                <Link href={item.swapHref} className="text-foreground underline hover:opacity-80">
                                  Cambiar producto
                                </Link>
                              ) : null}
                              {item.canCancel ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCancelItemReason("");
                                    setSoloPieza(true);
                                    setEsCombo(false);
                                    setCancelItem(item);
                                  }}
                                  className="text-destructive underline hover:opacity-80"
                                >
                                  Cancelar producto
                                </button>
                              ) : null}
                            </p>
                          ) : null}
                        </td>
                        <td className="py-2 pr-2">
                          {item.saleDe ? (
                            <select
                              value={compraActual?.id ?? ""}
                              onChange={(event) => event.target.value && setCompraStock({ item, compraId: event.target.value })}
                              aria-label={`Compra de donde sale ${item.name}`}
                              title={compraActual?.etiqueta}
                              className={`${selectClass} h-8 w-full text-xs`}
                            >
                              {compraActual ? null : <option value="">{item.saleDe.actual ? stripCodeZeros(item.saleDe.actual) : "sin dato"}</option>}
                              {item.saleDe.compras.map((compra) => (
                                <option key={compra.id} value={compra.id} title={compra.etiqueta}>
                                  {compra.corto}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="py-2">
                          <input type="hidden" name="orderItemId" value={item.id} />
                          <input type="hidden" name="fulfillmentMode" value={modes[item.id] ?? "STOCK"} />
                          {/* Etiqueta: un clic cambia Stock ↔ Fabricación (se guarda con «Guardar cambios»). */}
                          <button
                            type="button"
                            onClick={() => {
                              // Confirmado: el cambio necesita su cuadro (anula o crea el cargo y mueve el inventario).
                              if (item.cambioModo) return setModoItem(item);
                              setModes((current) => ({
                                ...current,
                                [item.id]: (current[item.id] ?? "STOCK") === "STOCK" ? "MANUFACTURE" : "STOCK",
                              }));
                            }}
                            title="Clic para cambiar entre Stock y Fabricación"
                            aria-label={`Estado de ${item.name}: ${(modes[item.id] ?? "STOCK") === "STOCK" ? "Stock" : "Fabricación"}. Cambiar`}
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium hover:opacity-80 ${
                              (modes[item.id] ?? "STOCK") === "STOCK"
                                ? "border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-400"
                                : "border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400"
                            }`}
                          >
                            {(modes[item.id] ?? "STOCK") === "STOCK" ? "Stock" : "Fabricación"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={avisoAbonos !== null && !confirmaAbonos}>
                <PackageCheck className="mr-1.5 h-4 w-4" />
                Guardar cambios
              </Button>
            </DialogFooter>
          </form>
          {/* Fuera del <form> de arriba: cada uno guarda con su propio formulario. */}
          <Dialog open={cancelItem !== null} onOpenChange={(open) => (open ? null : setCancelItem(null))}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Cancelar producto</DialogTitle>
              </DialogHeader>
              <form action={adminCancelSaleItemAction} className="space-y-3">
                <input type="hidden" name="orderItemId" value={cancelItem?.id ?? ""} />
                <input type="hidden" name="soloPieza" value={soloPieza ? "1" : "0"} />
                <p className="text-sm text-foreground">
                  <span className="font-medium">{cancelItem?.name}</span>
                  {cancelItem ? ` · x${cancelItem.quantity}` : ""}
                </p>
                <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                  <li>Sale de la orden y queda «Cancelado» (tachado) en la cotización y la factura. En un combo eliges: solo esta pieza o todo el combo.</li>
                  <li>El total de la venta baja lo que valía. Balances y la comisión se recalculan solos.</li>
                  <li>Si ya estaba confirmado: el de stock vuelve al inventario; el de fabricación se le quita a la proveedora y su OF muestra el aviso.</li>
                  <li>Los abonos no se tocan: si la clienta pagó de más, queda «saldo a favor».</li>
                </ul>
                {esCombo ? (
                  <div className="space-y-1 text-sm" role="radiogroup" aria-label="Qué se cancela">
                    <label className="flex items-center gap-2">
                      <input type="radio" name="alcance" checked={soloPieza} onChange={() => setSoloPieza(true)} />
                      Solo esta pieza ({cancelItem?.name})
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="radio" name="alcance" checked={!soloPieza} onChange={() => setSoloPieza(false)} />
                      Todo el combo
                    </label>
                  </div>
                ) : null}
                {cancelVista === null ? (
                  <p className="text-xs text-muted-foreground">Calculando el antes y el después...</p>
                ) : "error" in cancelVista ? (
                  <p className="text-sm text-destructive">{cancelVista.error}</p>
                ) : (
                  <div className="space-y-1 rounded-lg border border-border p-2.5 text-sm">
                    <p className="font-medium text-foreground">Antes → después</p>
                    {[
                      ["Total de la venta", cancelVista.totalAntes, cancelVista.totalDespues] as const,
                      ["Saldo por cobrar", cancelVista.saldoAntes, cancelVista.saldoDespues] as const,
                      ...cancelVista.proveedoras.map((p) => [`Deuda con ${p.nombre}`, p.deudaAntes, p.deudaDespues] as const),
                    ].map(([label, antes, despues]) => (
                      <p key={label} className="flex flex-wrap justify-between gap-x-3">
                        <span className="text-muted-foreground">{label}</span>
                        <span className="font-medium text-foreground">
                          {pesos(antes)} → {pesos(despues)}
                        </span>
                      </p>
                    ))}
                    {cancelVista.inventario.map((x) => (
                      <p key={x.nombre} className="flex flex-wrap justify-between gap-x-3 text-xs">
                        <span className="text-muted-foreground">Inventario {x.nombre}</span>
                        <span>
                          {x.antes} → {x.despues}
                        </span>
                      </p>
                    ))}
                    <p className="text-xs text-muted-foreground">
                      Pagado: {pesos(cancelVista.pagado)} (no cambia)
                      {cancelVista.aFavor > 0 ? ` · queda a favor de la clienta: ${pesos(cancelVista.aFavor)}` : ""}
                    </p>
                  </div>
                )}
                <div className="space-y-1.5">
                  <label htmlFor="cancel-item-reason" className="text-sm font-medium text-foreground">
                    Motivo
                  </label>
                  <Textarea
                    id="cancel-item-reason"
                    name="motivo"
                    rows={2}
                    maxLength={300}
                    value={cancelItemReason}
                    onChange={(event) => setCancelItemReason(event.target.value)}
                    placeholder="Ej.: la clienta ya no lo quiere y lo cambia por otro"
                    required
                  />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setCancelItem(null)}>
                    Volver
                  </Button>
                  <CancelItemSubmit disabled={cancelItemReason.trim().length < 3 || cancelVista === null || "error" in cancelVista} />
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          {adicionalItem?.canChangeColor ? (
            <AddItemExtraDialog
              key={adicionalItem.id}
              open
              onOpenChange={(open) => (open ? null : setAdicionalItem(null))}
              orderItemId={adicionalItem.id}
              productName={adicionalItem.name}
              puedeCosto={Boolean(adicionalItem.puedeCostoAdicional)}
            />
          ) : null}
          {costoItem?.puedeCorregirCosto ? (
            <FixItemCostDialog
              key={costoItem.id}
              open
              onOpenChange={(open) => (open ? null : setCostoItem(null))}
              orderItemId={costoItem.id}
              productName={costoItem.name}
            />
          ) : null}
          {piezaItem ? (
            <ChangeComboPieceDialog
              key={piezaItem.id}
              onClose={() => setPiezaItem(null)}
              orderItemId={piezaItem.id}
              productName={piezaItem.name}
              returnTo={returnTo}
            />
          ) : null}
          {compraStock ? (
            <ChangeStockSourceDialog
              key={`${compraStock.item.id}-${compraStock.compraId}`}
              onClose={() => setCompraStock(null)}
              orderItemId={compraStock.item.id}
              compraId={compraStock.compraId}
              productName={compraStock.item.name}
              returnTo={returnTo}
            />
          ) : null}
          {modoItem ? (
            <ChangeItemModeDialog
              key={modoItem.id}
              open
              onOpenChange={(open) => (open ? null : setModoItem(null))}
              orderItemId={modoItem.id}
              productName={modoItem.name}
              returnTo={returnTo}
            />
          ) : null}
          {colorItem?.canChangeColor ? (
            <ChangeItemColorDialog
              key={colorItem.id}
              open
              onOpenChange={(open) => (open ? null : setColorAbierto(null))}
              orderItemId={colorItem.id}
              productName={colorItem.name}
              currentColor={colorItem.color ?? ""}
              partes={colorItem.partesDef}
              partesElegidas={colorItem.partesElegidas}
            />
          ) : null}
          {imagenItem?.canChangeColor ? (
            <ChangeItemImageDialog
              key={imagenItem.id}
              open
              onOpenChange={(open) => (open ? null : setImagenAbierta(null))}
              orderItemId={imagenItem.id}
              productName={imagenItem.name}
              imagenActual={imagenItem.imagenManual ?? imagenItem.imagenCatalogo ?? null}
              imagenManual={imagenItem.imagenManual ?? null}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
