"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  AlertTriangle,
  ArrowUpRight,
  Ban,
  Calendar,
  CheckCircle2,
  CircleDollarSign,
  CircleDot,
  FileText,
  Filter,
  Hash,
  ImagePlus,
  MoreHorizontal,
  PlusCircle,
  Eye,
  FileCheck2,
  Trash2,
  Truck,
  User,
  Wallet,
  X,
  ArrowLeftRight,
  BadgePercent,
} from "lucide-react";
import { useFormStatus } from "react-dom";
import { saldoAFavor } from "@/lib/sale-item-cancel";
import {
  adminAddSalePaymentAction,
  adminChangeSalePaymentAccountAction,
  adminResendSaleReceiptAction,
  adminVoidSalePaymentAction,
  adminCancelSaleAction,
  adminHardDeleteSaleAction,
  adminUpdateSaleDateAction,
  adminUpdateSalePaymentMethodAction,
} from "@/app/actions/sales-actions";
import type { SalePaymentMethod } from "@/modules/ventas/domain/payment-method";
import { PaymentMethodBadge } from "@/modules/ventas/presentation/payment-method-badge";
import { PaymentMethodField } from "@/modules/ventas/presentation/payment-method-field";
import { SaleDiscountDialog } from "@/modules/ventas/presentation/sale-discount-button";
import type { SaleOriginCode } from "@/modules/ventas/domain/sale-origin";
import { SaleOriginBadge } from "@/modules/ventas/presentation/sale-origin-badge";
import {
  WITHHOLDING_ACCOUNT_VALUE,
  WITHHOLDING_CERTIFICATE_MAX,
  WITHHOLDING_LABEL,
} from "@/modules/ventas/domain/withholding";
import { adminCreateOrderFromSaleAction } from "@/app/actions/orders-actions";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ReceiptLightbox } from "@/components/ui/receipt-lightbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/ui/data-table";
import { formatMoney, type SupportedCurrencyCode } from "@/lib/currency";
import { todayInColombia } from "@/lib/colombia-time";
import { displayCode } from "@/lib/code-display";
import { MoneyInput } from "@/components/ui/money-input";
import { MotivoRetroactivoField } from "@/components/admin/motivo-retroactivo-field";

type SaleStatus = "DRAFT" | "ACTIVE" | "INVOICED" | "COMPLETED" | "CANCELLED";

type AccountType = "CASH" | "BANK" | "WALLET" | "OTHER" | "OWNER";

type AccountOption = {
  id: string;
  name: string;
  type: AccountType;
};

type SalePaymentRow = {
  id: string;
  amount: number;
  paymentMethod: string;
  note: string | null;
  receiptUrl: string | null;
  receiptName: string | null;
  receiptType: string | null;
  paidAt: string | null;
  // Recibo de caja al CRM: "ENVIADO", "FALLIDO" o null (no se mandó).
  reciboCajaEstado: string | null;
  accountId: string | null;
  accountName: string | null;
  isWithholding: boolean;
  // El mes del abono ya tiene cierre con el banco (cerrar_mes): cambiar la cuenta lo descuadra.
  mesCerrado: boolean;
};

type SaleRow = {
  id: string;
  code: string;
  quoteCode: string;
  clientName: string;
  total: number;
  downPaymentAmount: number;
  remainingBalance: number;
  status: SaleStatus;
  createdAt: string;
  createdAtISO: string;
  invoiceToken: string;
  paymentReceiptUrl: string;
  paymentReceiptType: string;
  salePayments: SalePaymentRow[];
  hasOrder: boolean;
  orderId: string | null;
  // Pagada por completo pero la orden aun no se entrega: solo falta la entrega.
  pendingDelivery?: boolean;
  salePaymentMethod: SalePaymentMethod | null;
  saleOrigin: SaleOriginCode | null;
  saleOriginDetail: unknown;
  hasCamillaCombo: boolean;
  // Combo Camillas (o sin productos) sin orden: no se pudo crear la orden sola.
  alertaCombo?: boolean;
  // Combo con orden: por qué la OF aún no se le puede mandar sola a la proveedora.
  alertaAvisoOF?: string | null;
  // Contraentrega ya contada en Balances con productos reversados (reversalMoneyWarning). Solo informa.
  alertaReversa?: string | null;
};

type SalesDataTableProps = {
  sales: SaleRow[];
  currency: SupportedCurrencyCode;
  accounts: AccountOption[];
  initialSearch?: string;
  onSearchChange?: (value: string) => void;
  fromDate: string;
  toDate: string;
  statusFilter: SaleStatus | "ALL";
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onStatusFilterChange: (value: SaleStatus | "ALL") => void;
  canHardDelete?: boolean;
};

function statusLabel(status: SaleStatus): string {
  switch (status) {
    case "DRAFT":
      return "Borrador";
    case "ACTIVE":
      return "Cobrar";
    case "INVOICED":
      return "Facturada";
    case "COMPLETED":
      return "Finalizada";
    case "CANCELLED":
      return "Anulada";
    default:
      return status;
  }
}

function statusBadgeClassName(status: SaleStatus): string {
  switch (status) {
    case "DRAFT":
      return "border-border bg-muted text-muted-foreground";
    case "ACTIVE":
      return "border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-400";
    case "INVOICED":
      return "border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400";
    case "COMPLETED":
      return "border-primary/30 bg-primary/15 text-primary";
    case "CANCELLED":
      return "border-destructive/30 bg-destructive/10 text-destructive";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}

function StatusBadge({ status }: { status: SaleStatus }) {
  if (status === "INVOICED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-foreground">
        <CheckCircle2 className="h-3.5 w-3.5 fill-emerald-500 text-white" />
        {statusLabel(status)}
      </span>
    );
  }
  if (status === "ACTIVE") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-foreground">
        <CircleDollarSign className="h-3.5 w-3.5 fill-amber-500 text-white" />
        {statusLabel(status)}
      </span>
    );
  }
  return (
    <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${statusBadgeClassName(status)}`}>
      {statusLabel(status)}
    </span>
  );
}

// Recaudo completo y entrega pendiente: la venta ya cuenta en Balances (salvo
// contraentrega) y solo falta entregarla.
function SaleStatusCell({
  sale,
}: {
  sale: Pick<SaleRow, "status" | "pendingDelivery" | "alertaCombo" | "alertaAvisoOF" | "alertaReversa" | "total" | "downPaymentAmount">;
}) {
  // Tras cancelar un producto la clienta puede haber pagado de más: queda a favor (los abonos no se tocan).
  const aFavor = saldoAFavor(sale.downPaymentAmount, sale.total);
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <StatusBadge status={sale.status} />
      {aFavor > 0 && sale.status !== "CANCELLED" ? (
        <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
          A favor de la clienta: ${Math.round(aFavor).toLocaleString("es-CO")}
        </span>
      ) : null}
      {sale.pendingDelivery ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
          <Truck className="h-3.5 w-3.5" />
          Falta entregar
        </span>
      ) : null}
      {sale.alertaCombo ? (
        <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-700 dark:text-red-400">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          Falta el producto: no se pudo crear la orden
        </span>
      ) : null}
      {sale.alertaAvisoOF ? (
        <span className="inline-flex max-w-xs items-start gap-1 whitespace-normal rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {sale.alertaAvisoOF}
        </span>
      ) : null}
      {sale.alertaReversa ? (
        <span className="inline-flex max-w-xs items-start gap-1 whitespace-normal rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {sale.alertaReversa}
        </span>
      ) : null}
    </span>
  );
}

function getReceiptLabel(receiptType: string): string {
  if (receiptType.startsWith("image/")) {
    return "Imagen del comprobante";
  }

  if (receiptType === "application/pdf") {
    return "Comprobante PDF";
  }

  return "Comprobante";
}

function getPaymentMethodLabel(paymentMethod: string): string {
  switch (paymentMethod) {
    case "EFECTIVO":
      return "Efectivo";
    case "TARJETA":
      return "Tarjeta";
    case "TRANSFERENCIA":
      return "Transferencia";
    case "OTRO":
      return "Otro";
    default:
      return paymentMethod || "N/A";
  }
}

function getAccountTypeLabel(type: AccountType): string {
  switch (type) {
    case "CASH":
      return "Efectivo";
    case "BANK":
      return "Banco";
    case "WALLET":
      return "Billetera";
    case "OTHER":
      return "Otro";
    default:
      return type;
  }
}

function RowActions({
  sale,
  onViewReceipts,
  onAddPayment,
  onEditDate,
  onEditPaymentMethod,
  onApplyDiscount,
  onCancel,
  onHardDelete,
}: {
  sale: SaleRow;
  onViewReceipts: () => void;
  onAddPayment: () => void;
  onEditDate: () => void;
  onEditPaymentMethod: () => void;
  onApplyDiscount: () => void;
  onCancel: () => void;
  /** Solo llega si quien mira tiene el permiso "Borrado definitivo". */
  onHardDelete?: () => void;
}) {
  const isCancelled = sale.status === "CANCELLED";
  const hasReceipts =
    sale.salePayments.length > 0 ||
    Boolean(sale.paymentReceiptUrl);
  const canAddPayment = sale.status !== "CANCELLED" && sale.remainingBalance > 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Acciones ${displayCode(sale.code)}`}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={onAddPayment} disabled={!canAddPayment}>
          <PlusCircle className="mr-2 h-4 w-4" />
          {canAddPayment ? "Registrar abono" : "Venta saldada"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`/sales/${sale.invoiceToken}`}>
            <ArrowUpRight className="mr-2 h-4 w-4" />
            Ver recibo
          </Link>
        </DropdownMenuItem>
        {sale.hasOrder && sale.orderId && !isCancelled ? (
          // «Cambiar producto» se hace en la orden: menú ⋯ → Editar orden → Cambiar producto.
          <DropdownMenuItem asChild>
            <Link href={`/admin/ordenes/${sale.orderId}?editar=1`}>
              <ArrowLeftRight className="mr-2 h-4 w-4" />
              Cambiar producto
            </Link>
          </DropdownMenuItem>
        ) : null}
        {sale.hasOrder && sale.orderId ? (
          <DropdownMenuItem asChild>
            <Link href={`/admin/ordenes/${sale.orderId}`}>
              <FileText className="mr-2 h-4 w-4" />
              Ver orden
            </Link>
          </DropdownMenuItem>
        ) : isCancelled ? null : (
          <DropdownMenuItem
            onClick={() => {
              const form = document.querySelector<HTMLFormElement>(`form[data-create-order-sale-id="${sale.id}"]`);
              form?.requestSubmit();
            }}
            className="text-emerald-600 hover:text-emerald-600 focus:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-400 dark:focus:text-emerald-400"
          >
            <FileText className="mr-2 h-4 w-4" />
            Crear orden
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onEditDate}>
          <Calendar className="mr-2 h-4 w-4" />
          Editar fecha
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onEditPaymentMethod}>
          <Wallet className="mr-2 h-4 w-4" />
          Cambiar forma de pago
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onApplyDiscount} disabled={!canAddPayment}>
          <BadgePercent className="mr-2 h-4 w-4" />
          Aplicar descuento
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onViewReceipts} disabled={!hasReceipts}>
          <Eye className="mr-2 h-4 w-4" />
          {hasReceipts ? "Ver comprobantes" : "Sin comprobantes"}
        </DropdownMenuItem>
        {!isCancelled || onHardDelete ? <DropdownMenuSeparator /> : null}
        {!isCancelled ? (
          <DropdownMenuItem
            className="text-destructive hover:bg-destructive/10 hover:text-destructive focus:bg-destructive/10 focus:text-destructive"
            onClick={onCancel}
          >
            <Ban className="mr-2 h-4 w-4" />
            Anular venta
          </DropdownMenuItem>
        ) : null}
        {onHardDelete ? (
          <DropdownMenuItem
            className="text-destructive hover:bg-destructive/10 hover:text-destructive focus:bg-destructive/10 focus:text-destructive"
            onClick={onHardDelete}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Borrar definitivamente
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SaleReceiptsSheet({
  sale,
  currency,
  accounts,
  open,
  onOpenChange,
}: {
  sale: SaleRow | null;
  currency: SupportedCurrencyCode;
  accounts: AccountOption[];
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  const [receiptUrl, setReceiptUrl] = React.useState<string | null>(null);
  const receipts = sale
    ? sale.salePayments.length > 0
      ? sale.salePayments
      : sale.paymentReceiptUrl
        ? [
            {
              id: "",
              amount: sale.downPaymentAmount,
              paymentMethod: "N/A",
              note: null,
              receiptUrl: sale.paymentReceiptUrl,
              receiptName: "Comprobante principal",
              receiptType: sale.paymentReceiptType,
              paidAt: null,
              reciboCajaEstado: null,
              accountId: null,
              accountName: null,
              isWithholding: false,
              mesCerrado: false,
            } satisfies SalePaymentRow,
          ]
        : []
    : [];

  return (
    <>
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>Comprobantes de pago</SheetTitle>
          <SheetDescription>
            {sale ? `Venta ${displayCode(sale.code)} · ${displayCode(sale.quoteCode)}` : "Lista de comprobantes asociados a la venta."}
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4 pt-2">
          {sale ? (
            <>
              <div className="rounded-2xl border border-border bg-muted/20 p-3 text-sm">
                <p className="font-semibold text-foreground">{sale.clientName}</p>
                <p className="text-muted-foreground">Abonos registrados: {receipts.length}</p>
              </div>

              {receipts.length > 0 ? (
                <div className="space-y-2">
                  {receipts.map((receipt, index) => (
                    <div key={`${receipt.receiptUrl ?? index}-${index}`} className="rounded-2xl border border-border bg-background p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-semibold text-foreground">Abono #{index + 1}</p>
                          {/* Una sola cuenta: el método guardado es el nombre de la cuenta original y no cambia con «Cambiar cuenta». */}
                          {receipt.id && !receipt.isWithholding ? (
                            <p className="text-xs text-muted-foreground">Cuenta: {receipt.accountName ?? "Sin cuenta"}</p>
                          ) : (
                            <p className="text-xs text-muted-foreground">{getPaymentMethodLabel(receipt.paymentMethod)}</p>
                          )}
                          {receipt.paidAt ? (
                            <p className="text-xs text-muted-foreground">{receipt.paidAt}</p>
                          ) : null}
                        </div>
                        <p className="text-sm font-semibold text-foreground">{formatMoney(receipt.amount, currency)}</p>
                      </div>
                      {receipt.note ? <p className="mt-2 text-xs text-muted-foreground">{receipt.note}</p> : null}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-2">
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground">
                            {receipt.receiptName || "Sin comprobante"}
                          </p>
                          {receipt.receiptType ? (
                            <p className="text-xs text-muted-foreground">{getReceiptLabel(receipt.receiptType)}</p>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {receipt.receiptUrl ? (
                            <button
                              type="button"
                              onClick={() => setReceiptUrl(receipt.receiptUrl)}
                              className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                            >
                              <FileCheck2 className="h-3.5 w-3.5" />
                              Ver
                            </button>
                          ) : (
                            <span className="text-xs text-muted-foreground">Sin archivo</span>
                          )}
                          {receipt.id && !receipt.isWithholding ? (
                            <ChangePaymentAccountButton
                              payment={receipt}
                              accounts={accounts}
                              amountLabel={formatMoney(receipt.amount, currency)}
                            />
                          ) : null}
                          {receipt.id ? (
                            <VoidPaymentButton
                              paymentId={receipt.id}
                              amountLabel={formatMoney(receipt.amount, currency)}
                            />
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-6 text-sm text-muted-foreground">
                  Esta venta todavía no tiene comprobantes asociados.
                </div>
              )}
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
    <ReceiptLightbox url={receiptUrl} onClose={() => setReceiptUrl(null)} />
    </>
  );
}

function SavePaymentButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending || disabled}>
      <PlusCircle className="h-4 w-4" />
      {pending ? "Guardando..." : "Guardar abono"}
    </Button>
  );
}

function RemoveSaleButton({ hard }: { hard: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="destructive" disabled={pending}>
      {hard ? <Trash2 className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
      {pending ? "Guardando..." : hard ? "Borrar definitivamente" : "Anular venta"}
    </Button>
  );
}

// Anular abono: pide el motivo; la copia queda en RegistroAnulado.
// «Recibo enviado» / «Recibo no enviado» arriba a la derecha del abono: al tocarlo, volver a mandarlo a la clienta.
function ReciboBadge({ paymentId, estado, amountLabel }: { paymentId: string; estado: string | null; amountLabel: string }) {
  const [open, setOpen] = React.useState(false);
  if (estado !== "ENVIADO" && estado !== "FALLIDO") return null;
  const enviado = estado === "ENVIADO";
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors ${
          enviado
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400"
            : "border-amber-500/30 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-400"
        }`}
        aria-label={`Volver a enviar el recibo del abono de ${amountLabel}`}
      >
        {enviado ? "Recibo enviado" : "Recibo no enviado"}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Volver a enviar el recibo</DialogTitle>
          </DialogHeader>
          <form action={adminResendSaleReceiptAction} className="space-y-3">
            <input type="hidden" name="returnTo" value="/admin/ventas" />
            <input type="hidden" name="paymentId" value={paymentId} />
            <p className="text-sm text-muted-foreground">
              Se le manda otra vez a la clienta, por WhatsApp, el recibo de caja del abono de{" "}
              <span className="font-medium text-foreground">{amountLabel}</span>. No cambia el abono ni la venta.
            </p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Volver
              </Button>
              <ResendReceiptSubmit />
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ResendReceiptSubmit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Enviando..." : "Enviar recibo"}
    </Button>
  );
}

function VoidPaymentButton({ paymentId, amountLabel }: { paymentId: string; amountLabel: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        aria-label={`Anular abono de ${amountLabel}`}
      >
        <Ban className="h-3.5 w-3.5" />
        Anular
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Anular abono</DialogTitle>
          </DialogHeader>
          <form action={adminVoidSalePaymentAction} className="space-y-3">
            <input type="hidden" name="returnTo" value="/admin/ventas" />
            <input type="hidden" name="paymentId" value={paymentId} />
            <p className="text-sm text-muted-foreground">
              El abono de <span className="font-medium text-foreground">{amountLabel}</span> deja de contar en lo
              pagado. Si la venta queda debiendo, vuelve a activa. Queda una copia con el motivo.
            </p>
            <div className="space-y-1.5">
              <label htmlFor={`void-payment-motivo-${paymentId}`} className="text-sm font-medium text-foreground">
                Motivo
              </label>
              <Textarea
                id={`void-payment-motivo-${paymentId}`}
                name="motivo"
                required
                minLength={3}
                maxLength={300}
                placeholder="Ej.: el abono quedó repetido"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Volver
              </Button>
              <VoidPaymentSubmit />
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Cambiar la cuenta de un abono: solo la cuenta; monto, fecha y estado de la venta quedan igual.
function ChangePaymentAccountButton({
  payment,
  accounts,
  amountLabel,
}: {
  payment: SalePaymentRow;
  accounts: AccountOption[];
  amountLabel: string;
}) {
  const [open, setOpen] = React.useState(false);
  const otras = accounts.filter((account) => account.id !== payment.accountId);
  const [accountId, setAccountId] = React.useState(otras[0]?.id ?? "");
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label={`Cambiar cuenta del abono de ${amountLabel}`}
      >
        <ArrowLeftRight className="h-3.5 w-3.5" />
        Cambiar cuenta
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cambiar cuenta del abono</DialogTitle>
          </DialogHeader>
          <form action={adminChangeSalePaymentAccountAction} className="space-y-3">
            <input type="hidden" name="returnTo" value="/admin/ventas" />
            <input type="hidden" name="paymentId" value={payment.id} />
            <p className="text-sm text-muted-foreground">
              El abono de <span className="font-medium text-foreground">{amountLabel}</span> está en{" "}
              <span className="font-medium text-foreground">{payment.accountName ?? "Sin cuenta"}</span>. Al cambiarla,
              esa cuenta baja y la nueva sube el mismo valor. Lo pagado y la venta no cambian.
            </p>
            {payment.mesCerrado ? (
              <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                Este mes ya se cuadró con el banco; revisa el cuadre después de cambiarla.
              </p>
            ) : null}
            <div className="space-y-1.5">
              <label htmlFor={`change-account-${payment.id}`} className="text-sm font-medium text-foreground">
                Cuenta nueva
              </label>
              {otras.length === 0 ? (
                <p className="text-sm text-muted-foreground">No hay otra cuenta activa. Créala en Balances.</p>
              ) : (
                <select
                  id={`change-account-${payment.id}`}
                  name="accountId"
                  required
                  value={accountId}
                  onChange={(event) => setAccountId(event.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {otras.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`change-account-motivo-${payment.id}`} className="text-sm font-medium text-foreground">
                Motivo
              </label>
              <Textarea
                id={`change-account-motivo-${payment.id}`}
                name="motivo"
                required
                minLength={3}
                maxLength={300}
                placeholder="Ej.: la clienta consignó en otra cuenta"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Volver
              </Button>
              <ChangePaymentAccountSubmit disabled={otras.length === 0} />
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ChangePaymentAccountSubmit({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled}>
      <ArrowLeftRight className="h-4 w-4" />
      {pending ? "Guardando..." : "Cambiar cuenta"}
    </Button>
  );
}

function VoidPaymentSubmit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="destructive" disabled={pending}>
      <Ban className="h-4 w-4" />
      {pending ? "Guardando..." : "Anular abono"}
    </Button>
  );
}

function ReceiptUploadField() {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = React.useState<
    { url: string | null; name: string; isImage: boolean } | null
  >(null);

  React.useEffect(() => {
    return () => {
      if (preview?.url) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setPreview((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      if (!file) return null;
      const isImage = file.type.startsWith("image/");
      return { url: isImage ? URL.createObjectURL(file) : null, name: file.name, isImage };
    });
  };

  const clear = () => {
    setPreview((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-foreground">Comprobante</p>
      <div className="flex flex-wrap items-center gap-2">
        {preview ? (
          <span className="relative inline-block">
            {preview.isImage && preview.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview.url}
                alt={preview.name}
                className="h-16 w-16 rounded-md border border-border object-cover"
              />
            ) : (
              <span className="flex h-16 w-24 flex-col items-center justify-center gap-1 rounded-md border border-border px-2 text-center">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <span className="w-full truncate text-[10px] text-muted-foreground">{preview.name}</span>
              </span>
            )}
            <button
              type="button"
              onClick={clear}
              className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-white bg-red-600 text-white shadow-sm transition hover:bg-red-700"
              aria-label="Quitar comprobante"
              title="Quitar comprobante"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border text-muted-foreground transition hover:border-ring hover:text-foreground"
          title="Subir comprobante"
        >
          <ImagePlus className="h-5 w-5" />
          <span className="text-[10px] font-medium">Archivo</span>
        </button>
        <input
          ref={inputRef}
          id="add-payment-receipt"
          name="receipt"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={handleChange}
        />
      </div>
    </div>
  );
}

// Fecha de la venta + motivo si se cambia a un dia anterior a hoy.
function SaleDateInput({ original }: { original: string }) {
  const [value, setValue] = React.useState(original);
  return (
    <>
      <input
        id="sale-edit-date"
        name="date"
        type="date"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        required
        className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
      />
      <MotivoRetroactivoField fecha={value} fechaOriginal={original} className="mt-2" />
    </>
  );
}

function AddSalePaymentSheet({
  sale,
  currency,
  accounts,
  open,
  onOpenChange,
  initialAmount = "",
}: {
  sale: SaleRow | null;
  currency: SupportedCurrencyCode;
  accounts: AccountOption[];
  open: boolean;
  onOpenChange: (value: boolean) => void;
  /** Monto con el que abre (el saldo que falta, al volver a abrir después de guardar un abono). */
  initialAmount?: string;
}) {
  const inputClass =
    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
  const todayValue = todayInColombia();
  const [amount, setAmount] = React.useState("");
  const [paymentDate, setPaymentDate] = React.useState(todayValue);
  // Sin cuentas activas arranca vacio: la retencion se escoge a proposito, nunca por defecto.
  const defaultAccountId = accounts[0]?.id ?? "";
  const [accountId, setAccountId] = React.useState(defaultAccountId);
  // Retencion en la fuente: no entra a ninguna cuenta y no pide comprobante.
  const isWithholding = accountId === WITHHOLDING_ACCOUNT_VALUE;

  React.useEffect(() => {
    if (!open) {
      setAmount("");
      setPaymentDate(todayValue);
      setAccountId(defaultAccountId);
    } else {
      setAmount(initialAmount);
    }
  }, [open, todayValue, defaultAccountId, initialAmount]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader className="border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <SheetTitle className="shrink-0">Registrar abono</SheetTitle>
            {sale ? (
              <DatePicker
                id="add-payment-date"
                form="add-payment-form"
                name="paymentDate"
                required
                value={paymentDate}
                onChange={setPaymentDate}
                aria-label="Fecha del abono"
                className="w-44"
              />
            ) : null}
          </div>
          <SheetDescription>
            {sale ? `Venta ${displayCode(sale.code)} · ${sale.clientName}` : "Registra un nuevo abono para la venta."}
          </SheetDescription>
        </SheetHeader>

        {sale ? (
          <form
            // Formulario nuevo después de cada abono guardado (sin el comprobante del anterior).
            key={`${sale.id}-${sale.salePayments.length}`}
            id="add-payment-form"
            action={adminAddSalePaymentAction}
            className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-6 pt-3"
          >
            <input type="hidden" name="returnTo" value="/admin/ventas" />
            <input type="hidden" name="saleId" value={sale.id} />

            <MotivoRetroactivoField fecha={paymentDate} />

            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-muted/20 p-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Total venta</p>
                <p className="font-semibold text-foreground">{formatMoney(sale.total, currency)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Saldo pendiente</p>
                <p className="font-semibold text-foreground">{formatMoney(sale.remainingBalance, currency)}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="add-payment-amount" className="text-sm font-medium text-foreground">
                Monto del abono
              </label>
              <MoneyInput
                id="add-payment-amount"
                name="amount"
                value={amount}
                onValueChange={setAmount}
                className={inputClass}
              />
              <p className="text-xs text-muted-foreground">
                Maximo {formatMoney(sale.remainingBalance, currency)}
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="add-payment-account" className="text-sm font-medium text-foreground">
                Cuenta de balance
              </label>
              <select
                id="add-payment-account"
                name="accountId"
                required
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                className={inputClass}
              >
                {accounts.length === 0 ? (
                  <option value="" disabled>
                    Sin cuentas activas
                  </option>
                ) : null}
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name} - {getAccountTypeLabel(account.type)}
                  </option>
                ))}
                <option value={WITHHOLDING_ACCOUNT_VALUE}>{WITHHOLDING_LABEL}</option>
              </select>
              {isWithholding ? (
                <p className="text-xs text-muted-foreground">
                  Lo que la empresa retuvo y paga a la DIAN. Cuenta como pagado en la venta, pero no suma a
                  ninguna cuenta.
                </p>
              ) : null}
              {accounts.length === 0 ? (
                <p className="text-xs text-destructive">
                  Crea una cuenta activa en Balances para registrar abonos.
                </p>
              ) : null}
            </div>

            {isWithholding ? (
              <div className="space-y-1.5">
                <label htmlFor="add-payment-certificate" className="text-sm font-medium text-foreground">
                  N.º de certificado de retención <span className="font-normal text-muted-foreground">(opcional)</span>
                </label>
                <input
                  id="add-payment-certificate"
                  name="withholdingCertificate"
                  type="text"
                  maxLength={WITHHOLDING_CERTIFICATE_MAX}
                  className={inputClass}
                  placeholder="Ej. 2026-0153"
                />
              </div>
            ) : (
              <ReceiptUploadField />
            )}

            <div className="space-y-1.5">
              <label htmlFor="add-payment-note" className="text-sm font-medium text-foreground">
                Nota
              </label>
              <textarea
                id="add-payment-note"
                name="note"
                rows={2}
                className={inputClass}
                placeholder="Observaciones del abono"
              />
            </div>

            {!isWithholding ? (
              <label className="flex items-center gap-2 text-sm text-foreground">
                {/* Sin marcar, el navegador no manda nada: el oculto manda "off". */}
                <input type="hidden" name="enviarRecibo" value="off" />
                <input type="checkbox" name="enviarRecibo" value="on" defaultChecked className="h-4 w-4 accent-[var(--primary)]" />
                Enviar recibo a la clienta por WhatsApp
              </label>
            ) : null}

            <SavePaymentButton disabled={!accountId} />
          </form>
        ) : null}

        {sale && sale.salePayments.length > 0 ? (
          <div className="space-y-2 border-t border-border px-4 pb-6 pt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Abonos registrados
            </p>
            <div className="space-y-2">
              {sale.salePayments.map((payment, index) => (
                <div
                  key={payment.id || index}
                  className="space-y-1.5 rounded-lg border border-border bg-muted/20 px-3 py-2 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 font-medium text-foreground">
                      {formatMoney(payment.amount, currency)}
                      {payment.isWithholding ? (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          {getPaymentMethodLabel(payment.paymentMethod)}
                        </span>
                      ) : null}
                    </p>
                    {payment.id && sale.id ? (
                      <ReciboBadge paymentId={payment.id} estado={payment.reciboCajaEstado} amountLabel={formatMoney(payment.amount, currency)} />
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs text-muted-foreground">
                      {payment.paidAt || "Sin fecha"}
                      {payment.note ? ` · ${payment.note}` : ""}
                    </p>
                    {!payment.isWithholding ? (
                      <p className="truncate text-xs text-muted-foreground">
                        Cuenta: {payment.accountName ?? "Sin cuenta"}
                      </p>
                    ) : null}
                  </div>
                  {payment.id ? (
                    <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:flex-row sm:items-center">
                      {!payment.isWithholding ? (
                        <ChangePaymentAccountButton
                          payment={payment}
                          accounts={accounts}
                          amountLabel={formatMoney(payment.amount, currency)}
                        />
                      ) : null}
                      <VoidPaymentButton paymentId={payment.id} amountLabel={formatMoney(payment.amount, currency)} />
                    </div>
                  ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function HeaderWithIcon({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {icon}
      {children}
    </span>
  );
}

function SaleRowForms({ sale }: { sale: SaleRow }) {
  return (
    <>
      <form data-create-order-sale-id={sale.id} action={adminCreateOrderFromSaleAction}>
        <input type="hidden" name="returnTo" value="/admin/ventas" />
        <input type="hidden" name="saleId" value={sale.id} />
      </form>
    </>
  );
}

function SaleMobileCard({
  sale,
  currency,
  onViewReceipts,
  onAddPayment,
  onEditDate,
  onEditPaymentMethod,
  onApplyDiscount,
  onCancel,
  onHardDelete,
}: {
  sale: SaleRow;
  currency: SupportedCurrencyCode;
  onViewReceipts: () => void;
  onAddPayment: () => void;
  onEditDate: () => void;
  onEditPaymentMethod: () => void;
  onApplyDiscount: () => void;
  onCancel: () => void;
  onHardDelete?: () => void;
}) {
  return (
    <article className="space-y-2.5 rounded-xl border border-border bg-card p-3">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
            {displayCode(sale.code)}
            <PaymentMethodBadge method={sale.salePaymentMethod} />
            <SaleOriginBadge origin={sale.saleOrigin} detail={sale.saleOriginDetail} />
          </p>
          <SaleStatusCell sale={sale} />
        </div>
        <p className="text-sm text-foreground">{sale.clientName}</p>
        <p className="text-xs text-muted-foreground">{sale.createdAt}</p>
        <p className="text-sm font-semibold text-foreground">{formatMoney(sale.total, currency)}</p>
        <p className="text-xs text-muted-foreground">Abono: {formatMoney(sale.downPaymentAmount, currency)}</p>
        <p className="text-xs text-muted-foreground">{getReceiptLabel(sale.paymentReceiptType)}</p>
      </div>
      <div className="flex items-center justify-end">
        <SaleRowForms sale={sale} />
        <RowActions
          sale={sale}
          onViewReceipts={onViewReceipts}
          onAddPayment={onAddPayment}
          onEditDate={onEditDate}
          onEditPaymentMethod={onEditPaymentMethod}
          onApplyDiscount={onApplyDiscount}
          onCancel={onCancel}
          onHardDelete={onHardDelete}
        />
      </div>
    </article>
  );
}

export function SalesDataTable({
  sales,
  currency,
  accounts,
  initialSearch = "",
  onSearchChange,
  fromDate,
  toDate,
  statusFilter,
  onFromDateChange,
  onToDateChange,
  onStatusFilterChange,
  canHardDelete = false,
}: SalesDataTableProps) {
  const [selectedSale, setSelectedSale] = React.useState<SaleRow | null>(null);
  const [paymentSale, setPaymentSale] = React.useState<SaleRow | null>(null);
  // Después de guardar un abono que deja saldo, la acción vuelve con ?abono=<venta>: se reabre el cuadro
  // con los datos nuevos y el saldo que falta ya escrito, para subir el siguiente pago sin salir.
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const abonoSaleId = searchParams.get("abono");
  const [abonoInicial, setAbonoInicial] = React.useState("");
  React.useEffect(() => {
    if (!abonoSaleId) return;
    const venta = sales.find((s) => s.id === abonoSaleId);
    if (!venta || venta.remainingBalance <= 0) return;
    setAbonoInicial(String(Math.round(venta.remainingBalance)));
    setPaymentSale(venta);
  }, [abonoSaleId, sales]);
  const cerrarAbono = () => {
    setPaymentSale(null);
    setAbonoInicial("");
    if (abonoSaleId) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("abono");
      router.replace(params.size ? `${pathname}?${params}` : pathname, { scroll: false });
    }
  };
  const [dateSale, setDateSale] = React.useState<SaleRow | null>(null);
  const [paymentMethodSale, setPaymentMethodSale] = React.useState<SaleRow | null>(null);
  const [discountSale, setDiscountSale] = React.useState<SaleRow | null>(null);
  // Anular (hard=false) o borrar definitivamente (hard=true): ambos piden motivo.
  const [removeSale, setRemoveSale] = React.useState<{ sale: SaleRow; hard: boolean } | null>(null);

  // El padre (SalesWorkspace) ya aplica el filtro de fecha/estado; aqui solo
  // mostramos los controles y dejamos que DataTable busque, ordene y pagine.
  const filteredSales = sales;

  const columns = React.useMemo<ColumnDef<SaleRow, unknown>[]>(
    () => [
      {
        id: "code",
        // Se incluye el codigo de cotizacion en el valor buscable para que "Ver
        // ventas" (que busca por COT-xxxx) encuentre la venta; se muestra solo el
        // codigo de la venta.
        accessorFn: (row) => `${row.code} ${row.quoteCode}`,
        header: () => <HeaderWithIcon icon={<Hash className="h-3.5 w-3.5" />}>Venta</HeaderWithIcon>,
        cell: ({ row }) => (
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
            {displayCode(row.original.code)}
            <PaymentMethodBadge method={row.original.salePaymentMethod} />
            <SaleOriginBadge origin={row.original.saleOrigin} detail={row.original.saleOriginDetail} />
          </p>
        ),
      },
      {
        accessorKey: "clientName",
        header: () => <HeaderWithIcon icon={<User className="h-3.5 w-3.5" />}>Cliente</HeaderWithIcon>,
        cell: ({ row }) => <span className="text-sm text-foreground">{row.original.clientName}</span>,
      },
      {
        id: "status",
        accessorFn: (row) => statusLabel(row.status),
        header: () => <HeaderWithIcon icon={<CircleDot className="h-3.5 w-3.5" />}>Estado</HeaderWithIcon>,
        cell: ({ row }) => <SaleStatusCell sale={row.original} />,
      },
      {
        accessorKey: "total",
        header: () => <HeaderWithIcon icon={<CircleDollarSign className="h-3.5 w-3.5" />}>Total</HeaderWithIcon>,
        cell: ({ row }) => (
          <span className="text-sm font-semibold text-foreground">{formatMoney(row.original.total, currency)}</span>
        ),
      },
      {
        accessorKey: "downPaymentAmount",
        header: () => <HeaderWithIcon icon={<Wallet className="h-3.5 w-3.5" />}>Abono</HeaderWithIcon>,
        cell: ({ row }) => (
          <span className="text-sm font-semibold text-foreground">{formatMoney(row.original.downPaymentAmount, currency)}</span>
        ),
      },
      {
        accessorKey: "createdAtISO",
        header: () => <HeaderWithIcon icon={<Calendar className="h-3.5 w-3.5" />}>Fecha</HeaderWithIcon>,
        cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.createdAt}</span>,
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        enableGlobalFilter: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end">
            <SaleRowForms sale={row.original} />
            <RowActions
              sale={row.original}
              onViewReceipts={() => setSelectedSale(row.original)}
              onAddPayment={() => setPaymentSale(row.original)}
              onEditDate={() => setDateSale(row.original)}
              onEditPaymentMethod={() => setPaymentMethodSale(row.original)}
              onApplyDiscount={() => setDiscountSale(row.original)}
              onCancel={() => setRemoveSale({ sale: row.original, hard: false })}
              onHardDelete={canHardDelete ? () => setRemoveSale({ sale: row.original, hard: true }) : undefined}
            />
          </div>
        ),
      },
    ],
    [currency, canHardDelete],
  );

  const dateToolbar = (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-1.5">
      <Select
        value={statusFilter}
        onValueChange={(value) => onStatusFilterChange((value as SaleStatus | "ALL") ?? "ALL")}
      >
        <SelectTrigger aria-label="Filtrar por estado" className="h-9 w-full gap-2 sm:w-48">
          <Filter className="h-4 w-4 shrink-0 text-muted-foreground" />
          <SelectValue>
            {(value) =>
              value === "ALL" ? "Todos los estados" : statusLabel(value as SaleStatus)
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent align="start">
          <SelectItem value="ALL">Todos los estados</SelectItem>
          <SelectItem value="DRAFT">Borrador</SelectItem>
          <SelectItem value="ACTIVE">Cobrar</SelectItem>
          <SelectItem value="INVOICED">Facturada</SelectItem>
          <SelectItem value="COMPLETED">Finalizada</SelectItem>
          <SelectItem value="CANCELLED">Anulada</SelectItem>
        </SelectContent>
      </Select>
      <div className="flex items-center gap-1.5">
        <DateRangePicker
          from={fromDate}
          to={toDate}
          onChange={(range) => {
            onFromDateChange(range.from);
            onToDateChange(range.to);
          }}
          aria-label="Rango de fechas"
          className="sm:w-64"
          placeholder="Rango de fechas"
        />
        {fromDate || toDate ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => {
              onFromDateChange("");
              onToDateChange("");
            }}
            aria-label="Limpiar fechas"
            title="Limpiar fechas"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>
    </div>
  );

  return (
    <>
      <SaleReceiptsSheet
        sale={selectedSale}
        currency={currency}
        accounts={accounts}
        open={Boolean(selectedSale)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedSale(null);
          }
        }}
      />

      <AddSalePaymentSheet
        sale={paymentSale}
        currency={currency}
        accounts={accounts}
        open={Boolean(paymentSale)}
        initialAmount={abonoInicial}
        onOpenChange={(open) => {
          if (!open) cerrarAbono();
        }}
      />

      <DataTable
        data={filteredSales}
        columns={columns}
        initialSearch={initialSearch}
        onSearchChange={onSearchChange}
        searchPlaceholder="Buscar por venta, cliente o estado"
        emptyMessage="No hay ventas con los filtros seleccionados."
        minWidth="min-w-[980px]"
        paginate={false}
        toolbar={dateToolbar}
        searchFirst
        renderMobileCard={(sale) => (
          <SaleMobileCard
            sale={sale}
            currency={currency}
            onViewReceipts={() => setSelectedSale(sale)}
            onAddPayment={() => setPaymentSale(sale)}
            onEditDate={() => setDateSale(sale)}
            onEditPaymentMethod={() => setPaymentMethodSale(sale)}
            onApplyDiscount={() => setDiscountSale(sale)}
            onCancel={() => setRemoveSale({ sale, hard: false })}
            onHardDelete={canHardDelete ? () => setRemoveSale({ sale, hard: true }) : undefined}
          />
        )}
      />

      <Dialog open={Boolean(removeSale)} onOpenChange={(open) => (open ? null : setRemoveSale(null))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{removeSale?.hard ? "Borrar venta definitivamente" : "Anular venta"}</DialogTitle>
          </DialogHeader>
          {removeSale ? (
            <form
              action={removeSale.hard ? adminHardDeleteSaleAction : adminCancelSaleAction}
              className="space-y-3"
            >
              <input type="hidden" name="returnTo" value="/admin/ventas" />
              <input type="hidden" name="saleId" value={removeSale.sale.id} />
              <p className="text-sm text-muted-foreground">
                Venta <span className="font-medium text-foreground">{displayCode(removeSale.sale.code)}</span> —{" "}
                {removeSale.sale.clientName}
              </p>
              <p className="text-sm text-muted-foreground">
                {removeSale.hard
                  ? "Se borran la venta, la orden, los despachos, la producción, los abonos y los pagos/cargos a proveedores. Queda una copia en Actividad. No se puede deshacer."
                  : "La venta y su orden quedan anuladas. Los abonos, fletes, despachos y pagos a proveedores no se borran. Deja de contar en ventas, Balances y comisiones."}
              </p>
              <div className="space-y-1.5">
                <label htmlFor="sale-remove-motivo" className="text-sm font-medium text-foreground">
                  Motivo
                </label>
                <Textarea
                  key={`${removeSale.sale.id}-${removeSale.hard}`}
                  id="sale-remove-motivo"
                  name="motivo"
                  required
                  minLength={3}
                  maxLength={300}
                  placeholder="Ej.: la clienta devolvió el producto"
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setRemoveSale(null)}>
                  Volver
                </Button>
                <RemoveSaleButton hard={removeSale.hard} />
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <SaleDiscountDialog
        key={discountSale?.id ?? "none"}
        sale={discountSale}
        currency={currency}
        returnTo="/admin/ventas"
        onClose={() => setDiscountSale(null)}
      />

      <Dialog open={Boolean(paymentMethodSale)} onOpenChange={(open) => (open ? null : setPaymentMethodSale(null))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Forma de pago</DialogTitle>
          </DialogHeader>
          {paymentMethodSale ? (
            <form action={adminUpdateSalePaymentMethodAction} className="space-y-3">
              <input type="hidden" name="returnTo" value="/admin/ventas" />
              <input type="hidden" name="saleId" value={paymentMethodSale.id} />
              <p className="text-sm text-muted-foreground">
                Venta <span className="font-medium text-foreground">{displayCode(paymentMethodSale.code)}</span> —{" "}
                {paymentMethodSale.clientName}
              </p>
              <PaymentMethodField
                key={paymentMethodSale.id}
                id="sale-edit-payment-method"
                defaultValue={paymentMethodSale.salePaymentMethod}
                hasCamillaCombo={paymentMethodSale.hasCamillaCombo}
                required
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setPaymentMethodSale(null)}>
                  Cancelar
                </Button>
                <Button type="submit">Guardar</Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(dateSale)} onOpenChange={(open) => (open ? null : setDateSale(null))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar fecha de la venta</DialogTitle>
          </DialogHeader>
          {dateSale ? (
            <form action={adminUpdateSaleDateAction} className="space-y-3">
              <input type="hidden" name="returnTo" value="/admin/ventas" />
              <input type="hidden" name="saleId" value={dateSale.id} />

              <p className="text-sm text-muted-foreground">
                Venta <span className="font-medium text-foreground">{displayCode(dateSale.code)}</span> — {dateSale.clientName}
              </p>

              <div className="space-y-1.5">
                <label htmlFor="sale-edit-date" className="text-sm font-medium text-foreground">
                  Fecha de la venta
                </label>
                <SaleDateInput key={dateSale.id} original={dateSale.createdAtISO.slice(0, 10)} />
                <p className="text-xs text-muted-foreground">
                  Es la fecha usada en Balances (rentabilidad por venta).
                </p>
              </div>

              <label className="flex items-start gap-2 rounded-md border border-border p-3 text-sm">
                <input type="checkbox" name="alignAll" defaultChecked className="mt-0.5" />
                <span>
                  Alinear también la orden, cobros y cargos a proveedores
                  <span className="block text-xs text-muted-foreground">
                    Pone a esta fecha la orden ligada, sus movimientos, los cobros de la venta y los cargos/pagos a proveedores.
                  </span>
                </span>
              </label>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDateSale(null)}>
                  Cancelar
                </Button>
                <Button type="submit">Guardar</Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
