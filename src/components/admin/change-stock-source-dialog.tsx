"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { adminCambiarCompraStockAction, previsualizarCompraStockAction } from "@/app/actions/order-item-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { MOTIVO_CAMBIO_MAX, MOTIVO_CAMBIO_MIN } from "@/lib/order-item-mode-change";
import type { PlanCompraStock } from "@/lib/stock-source-change.server";
import { stripCodeZeros } from "@/lib/code-display";

const pesos = (v: number) => `$${Math.round(v).toLocaleString("es-CO")}`;

function Guardar({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
      {pending ? "Guardando..." : "Cambiar compra"}
    </Button>
  );
}

// «Sale de: COM-12»: cambia de qué compra sale una pieza ya salida de stock. Muestra el antes y el después
// (costo, ganancia y comisión) y pide el motivo. No toca deuda, inventario, venta ni abonos.
export function ChangeStockSourceDialog({
  onClose,
  orderItemId,
  productName,
  actual,
  compras,
  returnTo,
}: {
  onClose: () => void;
  orderItemId: string;
  productName: string;
  /** Compra guardada en la pieza (código de la orden de compra, "catálogo"...). */
  actual: string | null;
  compras: { id: string; code: string; corto: string; etiqueta: string }[];
  returnTo: string;
}) {
  const actualId = compras.find((c) => c.code === actual)?.id ?? "";
  const [compraId, setCompraId] = useState(actualId);
  const [plan, setPlan] = useState<PlanCompraStock | { error: string } | null>(null);
  const [motivo, setMotivo] = useState("");
  const cambia = compraId !== "" && compraId !== actualId;

  useEffect(() => {
    if (!cambia) return;
    let vivo = true;
    previsualizarCompraStockAction(orderItemId, compraId)
      .then((res) => vivo && setPlan(res))
      .catch(() => vivo && setPlan({ error: "No se pudo calcular el antes y el después." }));
    return () => {
      vivo = false;
    };
  }, [orderItemId, compraId, cambia]);

  const vigente = cambia && plan && !("error" in plan) && plan.compra.id === compraId ? plan : null;
  const ok = vigente;
  const filas = ok
    ? ([
        ["Costo de la pieza", ok.vista.costoPiezaAntes, ok.vista.costoPiezaDespues],
        ["Costo de productos de la venta", ok.vista.costoVentaAntes, ok.vista.costoVentaDespues],
        ["Ganancia de la venta", ok.vista.gananciaAntes, ok.vista.gananciaDespues],
        [`Comisión${ok.vendedora ? ` de ${ok.vendedora}` : ""}`, ok.vista.comisionAntes, ok.vista.comisionDespues],
      ] as const)
    : [];

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Editar stock</DialogTitle>
          <DialogDescription>{productName}: de qué compra salió</DialogDescription>
        </DialogHeader>
        <form action={adminCambiarCompraStockAction} className="space-y-3">
          <input type="hidden" name="returnTo" value={returnTo} />
          <input type="hidden" name="orderItemId" value={orderItemId} />
          <label className="block space-y-1 text-sm font-medium text-foreground">
            Compra
            <select
              name="compraId"
              value={compraId}
              onChange={(event) => setCompraId(event.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            >
              {actualId ? null : <option value="">{actual ? `${stripCodeZeros(actual)} (actual)` : "Sin dato"}</option>}
              {compras.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.etiqueta}
                  {c.id === actualId ? " (actual)" : ""}
                </option>
              ))}
            </select>
          </label>
          {!cambia ? (
            <p className="text-xs text-muted-foreground">Escoge otra compra para ver el antes y el después.</p>
          ) : plan && "error" in plan ? (
            <p className="text-sm text-destructive">{plan.error}</p>
          ) : !ok ? (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Calculando el antes y el después...
            </p>
          ) : (
            <div className="space-y-1 rounded-lg border border-border p-2.5 text-sm">
              <p className="font-medium text-foreground">Antes → después</p>
              {filas.map(([label, antes, despues]) => (
                <p key={label} className="flex flex-wrap justify-between gap-x-3">
                  <span className="text-muted-foreground">{label}</span>
                  <span className={antes === despues ? "text-muted-foreground" : "font-medium text-foreground"}>
                    {pesos(antes)} → {pesos(despues)}
                  </span>
                </p>
              ))}
              <p className="text-xs text-muted-foreground">
                {ok.cuenta
                  ? "La venta ya cuenta en Balances: la ganancia y la comisión cambian ahí."
                  : "La venta aún no cuenta en Balances: la comisión se paga cuando cuente."}{" "}
                No cambia la deuda con la proveedora ni el inventario.
              </p>
            </div>
          )}
            <div className="space-y-1.5">
              <label htmlFor="stock-source-reason" className="text-sm font-medium text-foreground">
                Motivo
              </label>
              <Textarea
                id="stock-source-reason"
                name="motivo"
                rows={2}
                maxLength={MOTIVO_CAMBIO_MAX}
                value={motivo}
                onChange={(event) => setMotivo(event.target.value)}
                placeholder="Ej.: es el combo 1 de 6 de la COM-12"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Volver
              </Button>
              <Guardar disabled={!ok || motivo.trim().length < MOTIVO_CAMBIO_MIN} />
            </DialogFooter>
          </form>
      </DialogContent>
    </Dialog>
  );
}
