"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { adminPayDispatchesBatchAction } from "@/app/actions/dispatch-actions";
import { LegPaymentFields, type LegAccountOption } from "@/components/admin/extra-shipping-legs-fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MoneyInput } from "@/components/ui/money-input";
import { batchDifferenceText, MAX_BATCH_DISPATCHES } from "@/lib/dispatch-batch-payment";

export type BatchDispatchOption = {
  id: string;
  code: string;
  orderCode: string;
  clientName: string;
  city: string | null;
  carrierSupplierId: string | null;
  carrierName: string | null;
  trackingNumber: string | null;
  status: string;
  createdAt: string;
};

const SELECT_CLASS =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

function pesos(value: number): string {
  return `$${value.toLocaleString("es-CO")}`;
}

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full sm:w-auto" disabled={disabled || pending}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {pending ? "Guardando..." : "Registrar pago"}
    </Button>
  );
}

// Formulario de "Pagar varias guías": transportadora, guías con su valor, total pagado, cuenta y
// un solo comprobante. El servidor vuelve a revisar todo (adminPayDispatchesBatchAction).
export function BatchDispatchPaymentForm({
  carriers,
  accounts,
  dispatches,
}: {
  carriers: { id: string; name: string }[];
  accounts: LegAccountOption[];
  dispatches: BatchDispatchOption[];
}) {
  const [carrierId, setCarrierId] = useState("");
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [total, setTotal] = useState("");

  // Guías de esa transportadora o sin transportadora puesta.
  const visible = carrierId
    ? dispatches.filter((dispatch) => !dispatch.carrierSupplierId || dispatch.carrierSupplierId === carrierId)
    : [];
  const chosen = selected.filter((id) => visible.some((dispatch) => dispatch.id === id));
  const sum = chosen.reduce((acc, id) => acc + (Number(amounts[id]) || 0), 0);
  const totalNumber = Number(total) || 0;
  const missingValue = chosen.some((id) => !(Number(amounts[id]) > 0));
  const difference = totalNumber - sum;
  const canSubmit = chosen.length > 0 && chosen.length <= MAX_BATCH_DISPATCHES && !missingValue && totalNumber > 0;

  const toggle = (id: string, checked: boolean) =>
    setSelected((current) => (checked ? [...current, id] : current.filter((value) => value !== id)));

  return (
    <form action={adminPayDispatchesBatchAction} className="space-y-4">
      <Card className="border-border bg-card/95">
        <CardContent className="space-y-1">
          <label htmlFor="batch-carrier" className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Transportadora
          </label>
          <select
            id="batch-carrier"
            name="carrierSupplierId"
            required
            value={carrierId}
            onChange={(event) => setCarrierId(event.target.value)}
            className={SELECT_CLASS}
          >
            <option value="" disabled>
              Elige la transportadora
            </option>
            {carriers.map((carrier) => (
              <option key={carrier.id} value={carrier.id}>
                {carrier.name}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      {carrierId ? (
        visible.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            Esta transportadora no tiene guías sin costo de envío. Las guías que ya tienen su costo registrado no salen
            aquí.
          </p>
        ) : (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">Guías sin costo de envío ({visible.length})</p>
            {visible.map((dispatch) => {
              const checked = chosen.includes(dispatch.id);
              return (
                <div
                  key={dispatch.id}
                  className={`flex min-w-0 flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                    checked ? "border-primary/50 bg-primary/5" : "border-border bg-card/95"
                  }`}
                >
                  <label className="flex min-w-0 cursor-pointer items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => toggle(dispatch.id, event.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                    />
                    <span className="min-w-0">
                      <span className="font-semibold text-foreground">{dispatch.code}</span>
                      <span className="text-muted-foreground"> · {dispatch.orderCode} · {dispatch.status}</span>
                      <span className="block break-words text-foreground">
                        {dispatch.clientName}
                        {dispatch.city ? ` (${dispatch.city})` : ""}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        Guía: {dispatch.trackingNumber?.trim() || "—"} · {dispatch.createdAt}
                        {dispatch.carrierSupplierId ? "" : " · sin transportadora puesta"}
                      </span>
                    </span>
                  </label>
                  {checked ? (
                    <>
                      <input type="hidden" name="dispatchId" value={dispatch.id} />
                      <div className="w-full sm:w-40">
                        <MoneyInput
                          name={`amount_${dispatch.id}`}
                          value={amounts[dispatch.id] ?? ""}
                          onValueChange={(raw) => setAmounts((current) => ({ ...current, [dispatch.id]: raw }))}
                          placeholder="Valor de la guía"
                          className="h-8"
                        />
                      </div>
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>
        )
      ) : null}

      {chosen.length > 0 ? (
        <Card className="border-border bg-card/95">
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Total pagado (lo que dice el comprobante)</label>
                <MoneyInput name="total" value={total} onValueChange={setTotal} className="h-8" />
                {sum > 0 && totalNumber !== sum ? (
                  <button type="button" onClick={() => setTotal(String(sum))} className="text-xs text-primary hover:underline">
                    Poner la suma de las guías ({pesos(sum)})
                  </button>
                ) : null}
              </div>
              <div className="space-y-1 text-sm">
                <p className="text-muted-foreground">
                  {chosen.length} guía(s) · suman <span className="font-semibold text-foreground">{pesos(sum)}</span>
                </p>
                {missingValue ? <p className="text-xs text-destructive">Falta el valor de alguna guía.</p> : null}
                {chosen.length > MAX_BATCH_DISPATCHES ? (
                  <p className="text-xs text-destructive">Máximo {MAX_BATCH_DISPATCHES} guías por pago.</p>
                ) : null}
                {totalNumber > 0 && difference !== 0 ? (
                  <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-800 dark:text-amber-300">
                    {batchDifferenceText(difference)}. No se reparte: cada orden queda con el valor de su guía y la
                    diferencia queda en la cuenta de la transportadora.
                  </p>
                ) : null}
              </div>
            </div>
            <LegPaymentFields
              accounts={accounts}
              amount={totalNumber}
              accountFieldName="accountId"
              receiptFieldName="shippingReceipt"
            />
            <div className="flex justify-end">
              <SubmitButton disabled={!canSubmit} />
            </div>
          </CardContent>
        </Card>
      ) : null}
    </form>
  );
}
