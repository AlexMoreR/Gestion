"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { adminEditItemCostsAction, adminItemCostsStateAction, adminPreviewItemCostsAction } from "@/app/actions/orders-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MOTIVO_COSTO_MIN } from "@/lib/order-item-cost-fix";
import type { EstadoCostos, VistaEditarCostos } from "@/lib/order-item-cost-fix.server";

const pesos = (v: number) => `$${Math.round(v).toLocaleString("es-CO")}`;

function SaveButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {pending ? "Guardando..." : "Guardar costos"}
    </Button>
  );
}

function Fila({ label, antes, despues }: { label: string; antes: number; despues: number }) {
  return (
    <p className="flex flex-wrap justify-between gap-x-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">
        {pesos(antes)} → {pesos(despues)}
      </span>
    </p>
  );
}

// «Editar costos»: el costo del producto y de cada adicional (0 = quitarle el costo). Solo costos: el precio al
// cliente y la venta no cambian. El mensaje sale por ?ok= o ?error=.
export function EditItemCostsDialog({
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
  const [estado, setEstado] = useState<EstadoCostos | { error: string } | null>(null);
  const [costo, setCosto] = useState("");
  const [adicionales, setAdicionales] = useState<Record<string, string>>({});
  const [motivo, setMotivo] = useState("");
  const [vista, setVista] = useState<VistaEditarCostos | { error: string } | null>(null);
  const motivoListo = motivo.trim().length >= MOTIVO_COSTO_MIN;

  // Lo de hoy, para llenar el cuadro.
  useEffect(() => {
    let vivo = true;
    adminItemCostsStateAction(orderItemId)
      .then((res) => {
        if (!vivo) return;
        setEstado(res);
        if (!("error" in res)) {
          setCosto(String(res.costoProducto));
          setAdicionales(Object.fromEntries(res.adicionales.map((a) => [a.clave, String(a.costo)])));
        }
      })
      .catch(() => vivo && setEstado({ error: "No se pudieron leer los costos." }));
    return () => {
      vivo = false;
    };
  }, [orderItemId]);

  const listo = estado !== null && !("error" in estado);
  const firma = JSON.stringify([costo, adicionales]);

  // Antes y después (sin guardar), un momento después de dejar de escribir.
  useEffect(() => {
    if (!listo) return;
    let vivo = true;
    setVista(null);
    const timer = setTimeout(() => {
      const fd = new FormData();
      fd.set("orderItemId", orderItemId);
      fd.set("costo", costo);
      for (const [clave, valor] of Object.entries(adicionales)) fd.set(`adicional:${clave}`, valor);
      adminPreviewItemCostsAction(fd)
        .then((res) => vivo && setVista(res))
        .catch(() => vivo && setVista({ error: "No se pudo calcular el antes y el después." }));
    }, 400);
    return () => {
      vivo = false;
      clearTimeout(timer);
    };
    // firma resume costo y adicionales.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, orderItemId, firma]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar costos</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{productName}</span>. Cambia lo que se le carga a la proveedora; el precio
            al cliente, la venta y los pagos no cambian.
          </DialogDescription>
        </DialogHeader>

        {estado === null ? (
          <p className="text-sm text-muted-foreground">Cargando costos...</p>
        ) : "error" in estado ? (
          <p className="text-sm text-destructive">{estado.error}</p>
        ) : (
          <form action={adminEditItemCostsAction} className="space-y-3">
            <input type="hidden" name="orderItemId" value={orderItemId} />
            <div className="space-y-1.5">
              <label htmlFor="costo-producto" className="text-sm font-medium text-foreground">
                Costo del producto por unidad (COP)
              </label>
              <Input
                id="costo-producto"
                name="costo"
                type="number"
                inputMode="numeric"
                min={1}
                step="any"
                value={costo}
                onChange={(event) => setCosto(event.target.value)}
                required
              />
            </div>

            {estado.adicionales.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">Adicionales (costo con la proveedora)</p>
                {estado.adicionales.map((a) => (
                  <div key={a.clave} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-sm text-foreground" title={a.descripcion}>
                      {a.descripcion}
                    </span>
                    <Input
                      aria-label={`Costo de ${a.descripcion}`}
                      name={`adicional:${a.clave}`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step="any"
                      className="w-32"
                      value={adicionales[a.clave] ?? ""}
                      onChange={(event) => setAdicionales((prev) => ({ ...prev, [a.clave]: event.target.value }))}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={Number(adicionales[a.clave] ?? 0) === 0}
                      onClick={() => setAdicionales((prev) => ({ ...prev, [a.clave]: "0" }))}
                    >
                      Quitar costo
                    </Button>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">Quitar costo deja el adicional en $0 con la proveedora; el cliente lo sigue pagando.</p>
              </div>
            ) : null}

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
                placeholder="Ej.: la base cromada ya venía en el precio de la silla"
                required
              />
            </div>

            {vista === null ? (
              <p className="text-xs text-muted-foreground">Calculando el antes y el después...</p>
            ) : "error" in vista ? (
              <p className="text-sm text-muted-foreground">{vista.error}</p>
            ) : (
              <div className="space-y-1 rounded-lg border border-border p-2.5 text-sm">
                <p className="font-medium text-foreground">Antes → después</p>
                <Fila label="Costo del producto c/u" antes={vista.costoAntes} despues={vista.costoDespues} />
                {vista.adicionales
                  .filter((a) => a.antes !== a.despues)
                  .map((a) => (
                    <Fila key={a.clave} label={a.despues === 0 ? `${a.descripcion} (se quita el costo)` : a.descripcion} antes={a.antes} despues={a.despues} />
                  ))}
                <Fila label={`Cargo a ${vista.proveedora}`} antes={vista.cargoAntes} despues={vista.cargoDespues} />
                <Fila label={`Deuda con ${vista.proveedora} (esta orden)`} antes={vista.deudaAntes} despues={vista.deudaDespues} />
                <Fila label="Ganancia de la venta" antes={vista.gananciaAntes} despues={vista.gananciaDespues} />
                <Fila label={`Comisión${vista.vendedora ? ` de ${vista.vendedora}` : ""}`} antes={vista.comisionAntes} despues={vista.comisionDespues} />
                {vista.cuenta ? (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    La venta ya cuenta en Balances: esto mueve la ganancia y la comisión del mes en que cuenta.
                  </p>
                ) : null}
              </div>
            )}
            {!motivoListo ? (
              <p className="text-xs text-muted-foreground">Escribe el motivo (mínimo {MOTIVO_COSTO_MIN} letras) para guardar.</p>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Volver
              </Button>
              <SaveButton disabled={!motivoListo || vista === null || "error" in vista} />
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
