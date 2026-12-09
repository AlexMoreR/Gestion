"use client";

import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, Factory, Loader2, PackageCheck, Truck, X } from "lucide-react";
import {
  adminBulkConfirmOrderItemsAction,
  adminBulkPickupOrderItemsAction,
} from "@/app/actions/order-item-actions";
import { adminRedeliverItemAction } from "@/app/actions/dispatch-actions";
import { BottomActionBar } from "@/components/ui/bottom-action-bar";
import { itemPrincipal, stageOf, TEXTO_ACCION, type Stage } from "@/lib/order-item-stage";
import { adminBulkDispatchOrderItemsAction } from "@/app/actions/dispatch-actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  EmbalajeYaSubido,
  OrderItemManager,
  tieneEmbalajeCompleto,
  type OfDeProveedora,
  type OrderItemManagerData,
} from "@/components/admin/order-item-manager";
import { FechaFabricacionField, fechaFabricacionValida } from "@/components/admin/fecha-fabricacion-field";
import { displayCode } from "@/lib/code-display";
import type { SupportedCurrencyCode } from "@/lib/currency";
import { splitDispatchSelection } from "@/lib/order-dispatch";
import {
  ShipmentDispatchFields,
  type ShipmentDefaults,
} from "@/modules/guias/presentation/shipment-dispatch-fields";
import { CarrierSelect, type CarrierSelectOption } from "@/modules/guias/presentation/carrier-select";
import { ExtraShippingLegsFields, LegPaymentFields } from "@/components/admin/extra-shipping-legs-fields";

type CarrierOption = CarrierSelectOption;
type AccountOption = { id: string; name: string; type?: string };

type OrderItemsTableProps = {
  orderId: string;
  items: OrderItemManagerData[];
  currency: SupportedCurrencyCode;
  returnTo: string;
  accounts: AccountOption[];
  carriers: CarrierOption[];
  defaultAddress: string;
  shipmentDefaults?: ShipmentDefaults;
  /** OF que ya existen en la orden, por supplierId. */
  ofsPorProveedora: Record<string, OfDeProveedora>;
  /** Venta: confirmar fabricación pide la fecha. Compra: no. */
  pideFechaFabricacion: boolean;
  /** Orden cancelada: sin selección ni botones de acción. */
  locked?: boolean;
};

function BulkSubmitButton({
  label,
  pendingLabel,
  disabled = false,
}: {
  label: string;
  pendingLabel: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending || disabled}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {pending ? pendingLabel : label}
    </Button>
  );
}

export function OrderItemsTable({
  orderId,
  items,
  currency,
  returnTo,
  accounts,
  carriers,
  defaultAddress,
  shipmentDefaults,
  ofsPorProveedora,
  pideFechaFabricacion,
  locked = false,
}: OrderItemsTableProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // Celular: la barra de abajo abre la acción que toca del primer producto pendiente.
  const principal = itemPrincipal(items, locked);
  // Se guarda a qué producto se le pidió: si el principal cambia, el nuevo no se abre solo.
  const [abrirPedido, setAbrirPedido] = useState<{ id: string; n: number }>({ id: "", n: 0 });
  const [modal, setModal] = useState<null | "fabricar" | "recoger" | "despachar">(null);

  // Estado del modal de despacho en lote.
  const [dispatchDeliveryType, setDispatchDeliveryType] = useState<"COUNTER" | "PICKUP" | "SHIPPING">("SHIPPING");
  const [itemCosts, setItemCosts] = useState<Record<string, string>>({});
  const isDispatchShipping = dispatchDeliveryType === "SHIPPING";
  const [directDelivery, setDirectDelivery] = useState(false);

  const selectableIds = useMemo(
    () => (locked ? [] : items.filter((item) => !item.isDespachado).map((item) => item.id)),
    [items, locked],
  );

  // Cambiar la selección cierra cualquier modal que haya quedado abierto (p. ej. tras despachar).
  const toggle = (id: string) => {
    setModal(null);
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Lo ya despachado sale solo de la selección (la pantalla se recarga tras despachar).
  const selectedItems = useMemo(
    () => items.filter((item) => selected.has(item.id) && !item.isDespachado),
    [items, selected],
  );

  // Despacho colectivo: de lo elegido salen solo los Recogidos; el resto queda fuera con aviso.
  const { toDispatch: dispatchItems, leftOut: leftOutItems } = useMemo(
    () =>
      splitDispatchSelection(
        selectedItems.map((item) => ({
          ...item,
          name: item.productName,
          ready: stageOf(item) === "despachar",
          dispatched: item.isDespachado,
        })),
        selected,
      ),
    [selectedItems, selected],
  );
  const leftOutNames = leftOutItems.map((item) => item.productName).join(", ");
  const dispatchCount = dispatchItems.length;

  // Etapa comun de la seleccion: solo se puede actuar en lote si todos los
  // seleccionados estan en la misma etapa.
  const selectedStages = useMemo(
    () => new Set(selectedItems.map((item) => stageOf(item))),
    [selectedItems],
  );
  // Con Recogidos en la selección manda Despachar; si no, el lote exige una sola etapa.
  const commonStage: Stage | null =
    dispatchCount > 0
      ? "despachar"
      : selectedStages.size === 1
        ? (selectedStages.values().next().value as Stage)
        : null;

  const allSelectableChecked = selectableIds.length > 0 && selectableIds.every((id) => selected.has(id));

  const toggleAll = () => {
    setModal(null);
    setSelected((current) => {
      if (selectableIds.every((id) => current.has(id)) && selectableIds.length > 0) {
        return new Set();
      }
      return new Set(selectableIds);
    });
  };

  const clearSelection = () => setSelected(new Set());

  const selectedIdsJson = JSON.stringify(selectedItems.map((item) => item.id));
  const count = selectedItems.length;
  // En lote, las fotos dejan de ser obligatorias solo si todos los productos elegidos ya las tienen.
  const embalajeListo =
    dispatchCount > 0 && dispatchItems.every((item) => tieneEmbalajeCompleto(item.embalajeFotos));
  const dispatchIdsJson = JSON.stringify(dispatchItems.map((item) => item.id));

  const dispatchCostTotal = dispatchItems.reduce(
    (sum, item) => sum + (Number(itemCosts[item.id] || 0) || 0),
    0,
  );
  const itemShippingCostsJson = JSON.stringify(
    dispatchItems.map((item) => ({ orderItemId: item.id, cost: Number(itemCosts[item.id] || 0) || 0 })),
  );

  // "Confirmar N": a qué OF va cada producto de fabricación (misma proveedora que usa el servidor)
  // y cuáles se omiten por no tener proveedora propia. La fecha se aplica a todas esas OF.
  const [fechaLote, setFechaLote] = useState("");
  const fabricarSinConfirmar = selectedItems.filter((item) => !item.isConfirmed && item.requiresManufacturing);
  const gruposLote = Array.from(
    fabricarSinConfirmar
      .filter((item) => item.loteSupplier)
      .reduce((grupos, item) => {
        const supplier = item.loteSupplier!;
        const grupo = grupos.get(supplier.id) ?? { supplier, nombres: [] as string[] };
        grupo.nombres.push(item.productName);
        return grupos.set(supplier.id, grupo);
      }, new Map<string, { supplier: { id: string; name: string }; nombres: string[] }>())
      .values(),
  );
  const omitidosLote = fabricarSinConfirmar.filter((item) => !item.loteSupplier).map((item) => item.productName);
  const loteNecesitaFecha = pideFechaFabricacion && gruposLote.length > 0;

  const stageLabel: Record<Stage, string> = {
    fabricar: "Confirmar",
    recoger: "Recoger",
    despachar: "Despachar",
    done: "",
  };

  return (
    <>
      {/* Barra de accion en lote (aparece arriba al seleccionar) */}
      {count > 0 ? (
        <div className="sticky top-3 z-30 mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur">
          <span className="text-sm font-medium text-foreground">
            {count} {count === 1 ? "producto seleccionado" : "productos seleccionados"}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {commonStage && commonStage !== "done" ? (
              <Button
                type="button"
                size="sm"
                className={
                  commonStage === "fabricar"
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : commonStage === "recoger"
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "bg-violet-600 text-white hover:bg-violet-700"
                }
                onClick={() => setModal(commonStage)}
              >
                {commonStage === "despachar" ? (
                  <Truck className="h-4 w-4" />
                ) : commonStage === "recoger" ? (
                  <PackageCheck className="h-4 w-4" />
                ) : (
                  <Factory className="h-4 w-4" />
                )}
                {stageLabel[commonStage]} {commonStage === "despachar" ? dispatchCount : count}
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground">
                Selecciona productos en la misma etapa para actuar en lote.
              </span>
            )}
            {commonStage === "despachar" && leftOutItems.length > 0 ? (
              <span className="text-xs text-amber-600 dark:text-amber-400">
                Quedan fuera (sin recoger): {leftOutNames}
              </span>
            ) : null}
            <Button type="button" variant="outline" size="sm" onClick={clearSelection}>
              <X className="h-4 w-4" />
              Limpiar
            </Button>
          </div>
        </div>
      ) : null}

      {/* Celular: una tarjeta por producto. */}
      <div className="space-y-2 md:hidden">
        {items.map((item) => (
          <OrderItemManager
            key={item.id}
            variant="card"
            abrir={abrirPedido.id === item.id ? abrirPedido.n : 0}
            item={item}
            currency={currency}
            returnTo={returnTo}
            accounts={accounts}
            carriers={carriers}
            defaultAddress={defaultAddress}
            shipmentDefaults={shipmentDefaults}
            ofsPorProveedora={ofsPorProveedora}
            pideFechaFabricacion={pideFechaFabricacion}
            selected={selected.has(item.id)}
            onToggleSelected={() => toggle(item.id)}
            locked={locked}
          />
        ))}
      </div>

      {principal ? (
        <BottomActionBar>
          {principal.accion === "entregar" ? (
            <form action={adminRedeliverItemAction}>
              <input type="hidden" name="returnTo" value={returnTo} />
              <input type="hidden" name="orderItemId" value={principal.item.id} />
              <BulkSubmitButton label={TEXTO_ACCION.entregar} pendingLabel="Guardando..." />
            </form>
          ) : (
            <Button type="button" onClick={() => setAbrirPedido(({ n }) => ({ id: principal.item.id, n: n + 1 }))}>
              {principal.accion === "despachar" ? (
                <Truck className="h-4 w-4" />
              ) : principal.accion === "recoger" ? (
                <PackageCheck className="h-4 w-4" />
              ) : principal.accion === "confirmar" ? (
                <Check className="h-4 w-4" />
              ) : (
                <Factory className="h-4 w-4" />
              )}
              {TEXTO_ACCION[principal.accion]}
            </Button>
          )}
        </BottomActionBar>
      ) : null}

      {/* Computador: tarjeta blanca con esquinas redondas, como las de la derecha. */}
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-8">
                <input
                  type="checkbox"
                  checked={allSelectableChecked}
                  onChange={toggleAll}
                  disabled={selectableIds.length === 0}
                  className="h-4 w-4 rounded border-input accent-[var(--primary)] disabled:opacity-40"
                  aria-label="Seleccionar todos"
                />
              </TableHead>
              <TableHead>Producto</TableHead>
              <TableHead>Detalle</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Accion</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <OrderItemManager
                key={item.id}
                item={item}
                currency={currency}
                returnTo={returnTo}
                accounts={accounts}
                carriers={carriers}
                defaultAddress={defaultAddress}
                shipmentDefaults={shipmentDefaults}
                ofsPorProveedora={ofsPorProveedora}
                pideFechaFabricacion={pideFechaFabricacion}
                selected={selected.has(item.id)}
                onToggleSelected={() => toggle(item.id)}
                locked={locked}
              />
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Modal: Confirmar en lote */}
      <Dialog open={modal === "fabricar"} onOpenChange={(open) => (open ? null : setModal(null))}>
        <DialogContent className="max-h-[88vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Confirmar {count} productos</DialogTitle>
            <DialogDescription>
              Los productos de fabricación se confirman con su proveedor sugerido y pasan a producción.
              Los de stock se descuentan del inventario. Podrás ajustar el detalle luego en cada producto.
            </DialogDescription>
          </DialogHeader>
          <form action={adminBulkConfirmOrderItemsAction} className="space-y-3">
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="orderItemIds" value={selectedIdsJson} />
            {loteNecesitaFecha ? (
              <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-3">
                <FechaFabricacionField value={fechaLote} onChange={setFechaLote} />
                <div className="space-y-1">
                  <p className="text-xs font-medium text-foreground">La fecha se aplica a:</p>
                  <ul className="space-y-0.5 text-xs text-muted-foreground">
                    {gruposLote.map((grupo) => {
                      const of = ofsPorProveedora[grupo.supplier.id];
                      return (
                        <li key={grupo.supplier.id} className="break-words">
                          <span className="font-medium text-foreground">
                            {of ? displayCode(of.code) : "OF nueva"} · {grupo.supplier.name}
                          </span>
                          : {grupo.nombres.join(", ")}
                        </li>
                      );
                    })}
                  </ul>
                  {gruposLote.some((grupo) => ofsPorProveedora[grupo.supplier.id]) ? (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      En una OF que ya existe, la fecha nueva cambia para todos sus productos.
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
            {omitidosLote.length > 0 ? (
              <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-xs text-amber-700 dark:text-amber-400">
                Confirma estos productos uno por uno (elige proveedora y precio): {omitidosLote.join(", ")}
              </p>
            ) : null}
            <BulkSubmitButton
              label="Confirmar productos"
              pendingLabel="Confirmando..."
              disabled={loteNecesitaFecha && !fechaFabricacionValida(fechaLote)}
            />
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Recoger en lote */}
      <Dialog open={modal === "recoger"} onOpenChange={(open) => (open ? null : setModal(null))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Recoger {count} productos</DialogTitle>
          </DialogHeader>
          <form action={adminBulkPickupOrderItemsAction} className="space-y-3">
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="orderItemIds" value={selectedIdsJson} />
            <div className="space-y-1">
              <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Foto del producto terminado (se aplica a todos)
              </label>
              <Input type="file" name="photo" accept="image/*" required className="h-8 text-xs" />
            </div>
            <p className="text-xs text-muted-foreground">
              El pago al proveedor de cada producto queda como saldo pendiente.
            </p>
            <BulkSubmitButton label="Marcar como recogidos" pendingLabel="Guardando..." />
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Despachar en lote */}
      <Dialog
        open={modal === "despachar" && dispatchCount > 0}
        onOpenChange={(open) => (open ? null : setModal(null))}
      >
        <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Despachar {dispatchCount} {dispatchCount === 1 ? "producto" : "productos"}
            </DialogTitle>
            <DialogDescription>
              {dispatchCount === 1 ? "Sale en este despacho" : "Salen juntos en un solo despacho"}:{" "}
              {dispatchItems.map((item) => item.productName).join(", ")}.
            </DialogDescription>
          </DialogHeader>
          {leftOutItems.length > 0 ? (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-xs text-amber-700 dark:text-amber-400">
              Quedan fuera (sin recoger): {leftOutNames}
            </p>
          ) : null}

            <form action={adminBulkDispatchOrderItemsAction} className="space-y-3">
              <input type="hidden" name="returnTo" value={returnTo} />
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="orderItemIds" value={dispatchIdsJson} />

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
              </div>

              <div className="space-y-1">
                <label htmlFor="bulk-estimated-delivery" className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  Fecha y hora estimada de entrega
                </label>
                <Input
                  id="bulk-estimated-delivery"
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
                      Transportadora
                    </label>
                    <CarrierSelect
                      carriers={carriers}
                      placeholder="Selecciona la transportadora"
                      className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                    />
                  </div>

                  <div className="space-y-2 rounded-lg border border-border p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                        Costo de envio por producto
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Subtotal: {dispatchCostTotal.toLocaleString("es-CO", { style: "currency", currency })}
                      </span>
                    </div>
                    <div className="max-h-56 space-y-1.5 overflow-y-auto">
                      {dispatchItems.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">{item.productName}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {item.productCode ? `${item.productCode} · ` : ""}x{item.quantity}
                            </p>
                          </div>
                          <MoneyInput
                            value={itemCosts[item.id] ?? ""}
                            onValueChange={(value) =>
                              setItemCosts((current) => ({ ...current, [item.id]: value }))
                            }
                            className="w-32 shrink-0"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <LegPaymentFields
                    accounts={accounts}
                    amount={dispatchCostTotal}
                    accountFieldName="accountId"
                    receiptFieldName="shippingReceipt"
                  />

                  <ExtraShippingLegsFields
                    carriers={carriers}
                    accounts={accounts}
                    currency={currency}
                    mainAmount={dispatchCostTotal}
                  />

                  <input type="hidden" name="itemShippingCosts" value={itemShippingCostsJson} />
                  <input type="hidden" name="shippingCost" value={dispatchCostTotal} />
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
                      <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Foto de la guia</label>
                      <Input type="file" name="trackingPhoto" accept="image/*,application/pdf" className="h-8 text-xs" />
                    </div>
                  ) : null}
                  {embalajeListo
                    ? dispatchItems.map((item) => <EmbalajeYaSubido key={item.id} fotos={item.embalajeFotos} />)
                    : null}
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

              <BulkSubmitButton label="Despachar productos" pendingLabel="Despachando..." />
            </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
