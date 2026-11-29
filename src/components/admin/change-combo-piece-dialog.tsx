"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { adminCambiarPiezaAction, opcionesCambioPiezaAction, previsualizarCambioPiezaAction } from "@/app/actions/order-item-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { MOTIVO_CAMBIO_MAX, MOTIVO_CAMBIO_MIN } from "@/lib/order-item-mode-change";
import type { OpcionesPieza, PlanCambioPieza } from "@/lib/stock-source-change.server";

const pesos = (v: number) => `$${Math.round(v).toLocaleString("es-CO")}`;
const selectClass =
  "h-9 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

function Guardar({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
      {pending ? "Guardando..." : "Cambiar pieza"}
    </Button>
  );
}

// «Cambiar pieza»: cambia una pieza de stock de un combo por otra que el combo acepte en ese puesto, aunque la
// orden esté cerrada. Muestra el antes y el después (costo, ganancia, comisión e inventario) y pide el motivo.
export function ChangeComboPieceDialog({
  onClose,
  orderItemId,
  productName,
  returnTo,
}: {
  onClose: () => void;
  orderItemId: string;
  productName: string;
  returnTo: string;
}) {
  const [opciones, setOpciones] = useState<OpcionesPieza | { error: string } | null>(null);
  const [productId, setProductId] = useState("");
  const [compraId, setCompraId] = useState("");
  const [plan, setPlan] = useState<PlanCambioPieza | { error: string } | null>(null);
  const [motivo, setMotivo] = useState("");

  useEffect(() => {
    let vivo = true;
    opcionesCambioPiezaAction(orderItemId)
      .then((res) => {
        if (!vivo) return;
        setOpciones(res);
        const primera = "error" in res ? undefined : res.piezas[0];
        if (primera) {
          setProductId(primera.productId);
          setCompraId(primera.compras[0]?.id ?? "");
        }
      })
      .catch(() => vivo && setOpciones({ error: "No se pudieron cargar las piezas." }));
    return () => {
      vivo = false;
    };
  }, [orderItemId]);

  useEffect(() => {
    if (!productId || !compraId) return;
    let vivo = true;
    previsualizarCambioPiezaAction({ orderItemId, productId, compraId })
      .then((res) => vivo && setPlan(res))
      .catch(() => vivo && setPlan({ error: "No se pudo calcular el antes y el después." }));
    return () => {
      vivo = false;
    };
  }, [orderItemId, productId, compraId]);

  const lista = opciones && !("error" in opciones) ? opciones : null;
  const pieza = lista?.piezas.find((p) => p.productId === productId);
  const ok = plan && !("error" in plan) && plan.nuevo.productId === productId ? plan : null;

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Cambiar pieza</DialogTitle>
          <DialogDescription>{lista ? `${lista.combo}: quitar ${lista.actual}` : productName}</DialogDescription>
        </DialogHeader>
        {opciones === null ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Cargando...
          </p>
        ) : "error" in opciones ? (
          <p className="text-sm text-destructive">{opciones.error}</p>
        ) : (
          <form action={adminCambiarPiezaAction} className="space-y-3">
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="orderItemId" value={orderItemId} />
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="space-y-1 text-sm font-medium text-foreground">
                Pieza nueva
                <select
                  name="productId"
                  value={productId}
                  onChange={(event) => {
                    const nueva = opciones.piezas.find((p) => p.productId === event.target.value);
                    setProductId(event.target.value);
                    setCompraId(nueva?.compras[0]?.id ?? "");
                    setPlan(null);
                  }}
                  className={selectClass}
                >
                  {opciones.piezas.map((p) => (
                    <option key={p.productId} value={p.productId}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-sm font-medium text-foreground">
                Compra
                <select
                  name="compraId"
                  value={compraId}
                  onChange={(event) => {
                    setCompraId(event.target.value);
                    setPlan(null);
                  }}
                  className={selectClass}
                >
                  {pieza?.compras.length ? null : <option value="">Sin compras</option>}
                  {pieza?.compras.map((c) => (
                    <option key={c.id} value={c.id} title={c.etiqueta}>
                      {c.corto} · {pesos(c.costo)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {!pieza?.compras.length ? (
              <p className="text-sm text-destructive">Esta pieza no tiene ninguna compra registrada.</p>
            ) : plan === null || (!ok && !("error" in plan)) ? (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Calculando el antes y el después...
              </p>
            ) : "error" in plan ? (
              <p className="text-sm text-destructive">{plan.error}</p>
            ) : ok ? (
              <div className="space-y-1 rounded-lg border border-border p-2.5 text-sm">
                <p className="font-medium text-foreground">Antes → después</p>
                {(
                  [
                    ["Costo de la pieza", ok.vista.costoPiezaAntes, ok.vista.costoPiezaDespues],
                    ["Costo de productos de la venta", ok.vista.costoVentaAntes, ok.vista.costoVentaDespues],
                    ["Ganancia de la venta", ok.vista.gananciaAntes, ok.vista.gananciaDespues],
                    [`Comisión${ok.vendedora ? ` de ${ok.vendedora}` : ""}`, ok.vista.comisionAntes, ok.vista.comisionDespues],
                  ] as const
                ).map(([label, antes, despues]) => (
                  <p key={label} className="flex flex-wrap justify-between gap-x-3">
                    <span className="text-muted-foreground">{label}</span>
                    <span className={antes === despues ? "text-muted-foreground" : "font-medium text-foreground"}>
                      {pesos(antes)} → {pesos(despues)}
                    </span>
                  </p>
                ))}
                {ok.inventario.map((x) => (
                  <p key={x.nombre} className="flex flex-wrap justify-between gap-x-3 text-xs">
                    <span className="text-muted-foreground">Inventario {x.nombre}</span>
                    <span>
                      {x.antes} → {x.despues}
                    </span>
                  </p>
                ))}
                <p className="text-xs text-muted-foreground">
                  {ok.cuenta
                    ? "La venta ya cuenta en Balances: la ganancia y la comisión cambian ahí."
                    : "La venta aún no cuenta en Balances: la comisión se paga cuando cuente."}{" "}
                  No cambia el precio, la venta, los abonos ni la deuda con la proveedora.
                </p>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <label htmlFor="combo-piece-reason" className="text-sm font-medium text-foreground">
                Motivo
              </label>
              <Textarea
                id="combo-piece-reason"
                name="motivo"
                rows={2}
                maxLength={MOTIVO_CAMBIO_MAX}
                value={motivo}
                onChange={(event) => setMotivo(event.target.value)}
                placeholder="Ej.: a la clienta le llegó el butaco corazón de la COM-12"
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
        )}
      </DialogContent>
    </Dialog>
  );
}
