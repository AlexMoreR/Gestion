import type {
  DeliveryType,
  DispatchStatus,
  OrderStatus,
  ProductionJobStatus,
  ProductFulfillmentMode,
} from "@prisma/client";

const CODE_PATTERN = /^([A-Z]{3})-(\d+)$/;

function parseCodeNumber(code: string): number {
  const match = CODE_PATTERN.exec(code.trim());
  if (!match) {
    return 0;
  }

  const value = Number(match[2]);
  return Number.isFinite(value) ? value : 0;
}

function buildCode(prefix: string, index: number): string {
  return `${prefix}-${String(index).padStart(5, "0")}`;
}

export function parseOrderCodeNumber(code: string): number {
  return parseCodeNumber(code);
}

export function parseProductionJobCodeNumber(code: string): number {
  return parseCodeNumber(code);
}

export function parseDispatchCodeNumber(code: string): number {
  return parseCodeNumber(code);
}

export function buildOrderCode(index: number): string {
  return buildCode("ORD", index);
}

export function buildProductionJobCode(index: number): string {
  return buildCode("PRO", index);
}

export function buildDispatchCode(index: number): string {
  return buildCode("DSP", index);
}

export function parseInventoryChargeCodeNumber(code: string): number {
  return parseCodeNumber(code);
}

export function buildInventoryChargeCode(index: number): string {
  return buildCode("INV", index);
}

export function parsePurchaseCodeNumber(code: string): number {
  return parseCodeNumber(code);
}

export function buildPurchaseCode(index: number): string {
  return buildCode("COM", index);
}

export function parseManualChargeCodeNumber(code: string): number {
  return parseCodeNumber(code);
}

export function buildManualChargeCode(index: number): string {
  return buildCode("MAN", index);
}

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case "DRAFT":
      return "Borrador";
    case "RELEASED":
      // Liberada en la base: orden creada, aún sin empezar a fabricar ni a sacar de bodega.
      return "Pendiente";
    case "IN_PRODUCTION":
      return "Fabricación";
    case "READY_FOR_DISPATCH":
      return "Lista para enviar";
    case "DISPATCHED":
      return "Enviada";
    case "COMPLETED":
      return "Entregada";
    case "CANCELLED":
      return "Cancelada";
    default:
      return status;
  }
}

export function getProductionJobStatusLabel(status: ProductionJobStatus): string {
  switch (status) {
    case "PENDING":
      return "Pendiente";
    case "IN_PROGRESS":
      return "En proceso";
    case "PAUSED":
      return "Pausada";
    case "DONE":
      return "Terminada";
    case "CANCELLED":
      return "Cancelada";
    default:
      return status;
  }
}

export function getDispatchStatusLabel(status: DispatchStatus): string {
  switch (status) {
    case "PENDING":
      return "Pendiente";
    case "PACKING":
      return "Empacando";
    case "SHIPPED":
      return "Despachado";
    case "DELIVERED":
      return "Entregado";
    case "RETURNED":
      return "Devuelto";
    case "CANCELLED":
      return "Cancelado";
    default:
      return status;
  }
}

export function getDeliveryTypeLabel(type: DeliveryType): string {
  switch (type) {
    case "COUNTER":
      return "Mostrador (Cali)";
    case "PICKUP":
      return "Recoge en su local";
    case "SHIPPING":
      return "Envío a domicilio";
    default:
      return type;
  }
}

const GREEN_BADGE =
  "border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400";
const AMBER_BADGE =
  "border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400";
const VIOLET_BADGE =
  "border-violet-500/30 bg-violet-500/15 text-violet-600 dark:text-violet-400";

// Estado de devolución que calcula quien llama (DEVUELTA, PARCIAL o FALTA_REGISTRAR); null = sin devolución.
export type OrderReturnDisplay = "DEVUELTA" | "PARCIAL" | "FALTA_REGISTRAR";

const RETURN_DISPLAY: Record<OrderReturnDisplay, { label: string; className: string }> = {
  DEVUELTA: { label: "Devuelta", className: VIOLET_BADGE },
  PARCIAL: { label: "Devolución parcial", className: AMBER_BADGE },
  FALTA_REGISTRAR: { label: "Devuelta – falta registrar", className: AMBER_BADGE },
};

/**
 * Etiqueta y color del estado "real" de la orden de cara al usuario.
 * Distingue los dos cierres verdes que pidió el negocio:
 *   - "Enviada": despachada por transportadora, aún no entregada.
 *   - "Entregada": el cliente ya recibió.
 * `delivery` es el despacho más reciente (o null si aún no se despacha).
 * `reversedItems`: productos con la entrega deshecha (countReversedItems). Solo cambia la etiqueta, nunca el estado.
 * `devolucion`: manda sobre los cierres (también en COMPLETED), salvo en una orden cancelada.
 */
export function getOrderDisplayState(
  status: OrderStatus,
  delivery: { deliveryType: DeliveryType; status: DispatchStatus } | null,
  reversedItems = 0,
  devolucion: OrderReturnDisplay | null = null,
): { label: string; className: string } {
  if (devolucion && status !== "CANCELLED") return RETURN_DISPLAY[devolucion];

  if (status === "COMPLETED") {
    if (reversedItems > 0) {
      return { label: `Entregada parcial – ${reversedItems} sin entregar`, className: AMBER_BADGE };
    }
    return { label: "Entregada", className: GREEN_BADGE };
  }

  if (status === "DISPATCHED" && delivery) {
    if (delivery.deliveryType === "SHIPPING") {
      return { label: "Enviada", className: GREEN_BADGE };
    }
    // Mostrador / Recoge: ya despachado, solo falta el registro de entrega.
    return { label: "Por entregar", className: AMBER_BADGE };
  }

  return {
    label: getOrderStatusLabel(status),
    className: getOrderStatusBadgeClassName(status),
  };
}

export function getFulfillmentModeLabel(mode: ProductFulfillmentMode): string {
  switch (mode) {
    case "STOCK":
      return "Stock";
    case "MANUFACTURE":
      return "Fabricación";
    case "MIXED":
      return "Mixto";
    default:
      return mode;
  }
}

export function getOrderStatusBadgeClassName(status: OrderStatus): string {
  switch (status) {
    case "DRAFT":
      return "border-border bg-muted text-muted-foreground";
    case "RELEASED":
      return "border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-400";
    case "IN_PRODUCTION":
      return "border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400";
    case "READY_FOR_DISPATCH":
      return "border-violet-500/30 bg-violet-500/15 text-violet-600 dark:text-violet-400";
    case "DISPATCHED":
      return "border-blue-500/30 bg-blue-500/15 text-blue-600 dark:text-blue-400";
    case "COMPLETED":
      return "border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400";
    case "CANCELLED":
      return "border-destructive/30 bg-destructive/10 text-destructive";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}

export function getProductionJobStatusBadgeClassName(status: ProductionJobStatus): string {
  switch (status) {
    case "PENDING":
      return "border-border bg-muted text-muted-foreground";
    case "IN_PROGRESS":
      return "border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400";
    case "PAUSED":
      return "border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-400";
    case "DONE":
      return "border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400";
    case "CANCELLED":
      return "border-destructive/30 bg-destructive/10 text-destructive";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}

export function getDispatchStatusBadgeClassName(status: DispatchStatus): string {
  switch (status) {
    case "PENDING":
      return "border-border bg-muted text-muted-foreground";
    case "PACKING":
      return "border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400";
    case "SHIPPED":
      return "border-blue-500/30 bg-blue-500/15 text-blue-600 dark:text-blue-400";
    case "DELIVERED":
      return "border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400";
    case "RETURNED":
      return "border-violet-500/30 bg-violet-500/15 text-violet-600 dark:text-violet-400";
    case "CANCELLED":
      return "border-destructive/30 bg-destructive/10 text-destructive";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}
