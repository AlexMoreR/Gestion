import { Check, PackageX } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { OrderDeliveryManager } from "@/components/admin/order-delivery-manager";
import type { DeliveryConfirmInfo } from "@/components/admin/delivery-confirm-dialog";
import { UndoDeliveryButton } from "@/components/admin/undo-delivery-button";
import { cn } from "@/lib/utils";

type CarrierOption = {
  id: string;
  name: string;
};

type AccountOption = {
  id: string;
  name: string;
};

type DispatchData = {
  orderId: string;
  returnTo: string;
  carriers: CarrierOption[];
  accounts: AccountOption[];
  defaultAddress: string;
  canDispatch: boolean;
  allItemsConfirmed: boolean;
  allItemsPaymentSet: boolean;
  allItemsHavePhotos: boolean;
};

type DeliveryData = {
  dispatchId: string | null;
  returnTo: string;
  defaultInstagram: string;
  defaultTiktok: string;
  info: DeliveryConfirmInfo;
};

type OrderStepperProps = {
  step1Done: boolean;
  step2Done: boolean;
  step3Done: boolean;
  step4Done: boolean;
  dispatch: DispatchData;
  delivery: DeliveryData;
  // Etiqueta de devolución de la orden (getOrderDisplayState con devolución); null = sin paso «Devuelta».
  returnState?: { label: string; className: string } | null;
};

const STEPS = [
  {
    n: 1,
    title: "Fabricar",
    hint: 'En cada ítem pulsa el botón verde "Fabricar": confirma el proveedor y el costo. El ítem pasa a producción.',
  },
  {
    n: 2,
    title: "Recoger",
    hint: 'En cada ítem pulsa el botón azul "Recoger": registra el pago al proveedor y sube la foto del producto terminado.',
  },
  {
    n: 3,
    title: "Despachar",
    hint: "Elige la modalidad de entrega y crea el despacho de la orden.",
  },
  {
    n: 4,
    title: "Entregar",
    hint: "Registra la entrega: foto de quien recibió y redes del cliente (opcional).",
  },
];

export function OrderStepper({
  step1Done,
  step2Done,
  step3Done,
  step4Done,
  delivery,
  returnState = null,
}: OrderStepperProps) {
  const done = [step1Done, step2Done, step3Done, step4Done];
  const current = !step1Done ? 1 : !step2Done ? 2 : !step3Done ? 3 : !step4Done ? 4 : 0;
  const allDone = current === 0;

  return (
    <Card className="border-border bg-card/95">
      <CardContent className="space-y-4">
        {/* Celular: más compacta; si aun así no cabe, se desliza solo esta barra, nunca la página. */}
        <div className="-mx-1 overflow-x-auto px-1">
        <div className="flex w-full min-w-max items-center">
          {STEPS.map((step, idx) => {
            const isDone = done[idx];
            const isCurrent = current === step.n;
            return (
              <div key={step.n} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={cn(
                      "inline-flex h-7 w-7 items-center sm:h-9 sm:w-9 justify-center rounded-full border text-sm font-semibold",
                      isDone
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : isCurrent
                          ? "border-blue-500 bg-blue-500/10 text-blue-600 ring-2 ring-blue-500/30"
                          : "border-border bg-muted text-muted-foreground",
                    )}
                  >
                    {isDone ? <Check className="h-4 w-4" /> : step.n}
                  </div>
                  <span
                    className={cn(
                      "text-xs font-medium",
                      isDone || isCurrent ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {step.title}
                  </span>
                </div>
                {idx < STEPS.length - 1 ? (
                  <div className={cn("mx-1 h-0.5 min-w-3 flex-1 sm:mx-2", isDone ? "bg-emerald-500" : "bg-border")} />
                ) : null}
              </div>
            );
          })}
          {returnState ? (
            <div className="ml-2 flex flex-col items-center gap-1">
              <div
                className={cn(
                  "inline-flex h-7 w-7 items-center sm:h-9 sm:w-9 justify-center rounded-full border text-sm font-semibold",
                  returnState.className,
                )}
              >
                <PackageX className="h-4 w-4" />
              </div>
              <span className="max-w-[5.5rem] text-center text-xs font-medium leading-tight text-foreground">{returnState.label}</span>
            </div>
          ) : null}
        </div>
        </div>

        {allDone ? (
          <div className="flex flex-wrap items-center gap-2">
            {delivery.dispatchId ? (
              <UndoDeliveryButton dispatchId={delivery.dispatchId} returnTo={delivery.returnTo} />
            ) : null}
          </div>
        ) : current === 4 && delivery.dispatchId ? (
          <OrderDeliveryManager
            dispatchId={delivery.dispatchId}
            returnTo={delivery.returnTo}
            defaultInstagram={delivery.defaultInstagram}
            defaultTiktok={delivery.defaultTiktok}
            info={delivery.info}
            buttonLabel="Registrar entrega"
            buttonClassName="w-full bg-emerald-600 text-white hover:bg-emerald-700 sm:w-auto"
          />
        ) : null}
      </CardContent>
    </Card>
  );
}
