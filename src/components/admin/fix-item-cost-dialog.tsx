"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { adminFixItemCostAction, adminPreviewItemCostFixAction } from "@/app/actions/orders-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MOTIVO_COSTO_MIN } from "@/lib/order-item-cost-fix";
import type { VistaCorreccionCosto } from "@/lib/order-item-cost-fix.server";

const pesos = (v: number) => `$${Math.round(v).toLocaleString("es-CO")}`;

function SaveButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {pending ? "Guardando..." : "Corregir costo"}
    </Button>
  );
}

// Corrige el costo de compra de un producto de fabricación ya confirmado: cambia el mismo cargo a la
// proveedora (no crea otro) y no toca pagos. El mensaje sale por ?ok= o ?error=.
export function FixItemCostDialog({
  open,
  onOpenChange,
  orderItemId,
  productName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderItemId: string;
  productName: string;
}) {
  const [costo, setCosto] = useState("");
  const [motivo, setMotivo] = useState("");
  const [vista, setVista] = useState<VistaCorreccionCosto | { error: string } | null>(null);
  const hayCosto = Number(costo) > 0;
  const motivoListo = motivo.trim().length >= MOTIVO_COSTO_MIN;

  // Antes y después (sin guardar), un momento después de dejar de escribir.
  useEffect(() => {
    if (!hayCosto) {
      setVista(null);
      return;
    }
    let vivo = true;
    setVista(null);
    const timer = setTimeout(() => {
      const fd = new FormData();
      fd.set("orderItemId", orderItemId);
      fd.set("costo", costo);
      adminPreviewItemCostFixAction(fd)
        .then((res) => vivo && setVista(res))
        .catch(() => vivo && setVista({ error: "No se pudo calcular el antes y el después." }));
    }, 400);
    return () => {
      vivo = false;
      clearTimeout(timer);
    };
  }, [hayCosto, orderItemId, costo]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Corregir costo de compra</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{productName}</span>. Cambia el cargo a la proveedora; los pagos
            no se tocan.
          </DialogDescription>
        </DialogHeader>

        <form action={adminFixItemCostAction} className="space-y-3">
          <input type="hidden" name="orderItemId" value={orderItemId} />
          <div className="space-y-1.5">
            <label htmlFor="costo-nuevo" className="text-sm font-medium text-foreground">
              Costo correcto por unidad (COP)
            </label>
            <Input
              id="costo-nuevo"
              name="costo"
              type="number"
              inputMode="numeric"
              min={1}
              step="any"
              value={costo}
              onChange={(event) => setCosto(event.target.value)}
              placeholder="340000"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="costo-motivo" className="text-sm font-medium text-foreground">
              Motivo
            </label>
            <Input
              id="costo-motivo"
              name="motivo"
              value={motivo}
              onChange={(event) => setMotivo(event.target.value)}
              minLength={MOTIVO_COSTO_MIN}
              maxLength={300}
              placeholder="Ej.: se compró a 340.000"
              required
            />
          </div>

          {!hayCosto ? (
            <p className="text-xs text-muted-foreground">Escribe el costo correcto para ver el antes y el después.</p>
          ) : vista === null ? (
            <p className="text-xs text-muted-foreground">Calculando el antes y el después...</p>
          ) : "error" in vista ? (
            <p className="text-sm text-destructive">{vista.error}</p>
          ) : (
            <div className="space-y-1 rounded-lg border border-border p-2.5 text-sm">
              <p className="font-medium text-foreground">Antes → después</p>
              {[
                ["Costo por unidad", vista.costoAntes, vista.costoDespues] as const,
                ["Cargo a la proveedora", vista.cargoAntes, vista.cargoDespues] as const,
                [`Deuda con ${vista.proveedora} (esta orden)`, vista.deudaAntes, vista.deudaDespues] as const,
              ].map(([label, antes, despues]) => (
                <p key={label} className="flex flex-wrap justify-between gap-x-3">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium text-foreground">
                    {pesos(antes)} → {pesos(despues)}
                  </span>
                </p>
              ))}
              <p className="flex flex-wrap justify-between gap-x-3">
                <span className="text-muted-foreground">Ganancia de la venta</span>
                <span className="font-medium text-foreground">
                  {vista.cambioGanancia >= 0 ? "sube" : "baja"} {pesos(Math.abs(vista.cambioGanancia))}
                </span>
              </p>
              {vista.entregada ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  La orden ya está entregada: esto mueve la ganancia del mes en que cuenta la venta.
                </p>
              ) : null}
            </div>
          )}
          {hayCosto && !motivoListo ? (
            <p className="text-xs text-muted-foreground">Escribe el motivo (mínimo {MOTIVO_COSTO_MIN} letras) para guardar.</p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Volver
            </Button>
            <SaveButton disabled={!motivoListo || vista === null || "error" in vista} />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
