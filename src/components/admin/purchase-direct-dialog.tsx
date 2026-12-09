"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlignLeft, Boxes, ImagePlus, Loader2, Palette, Pencil, Plus, RefreshCw, Search, ShoppingCart, Trash2 } from "lucide-react";
import {
  adminCreateDirectPurchaseAction,
  adminUpdateDirectPurchaseAction,
} from "@/app/actions/inventory-actions";
import { adminUploadQuoteImageAction } from "@/app/actions/quote-actions";
import { todayInColombia } from "@/lib/colombia-time";
import { ProductThumb } from "@/components/admin/product-thumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TransactionModal } from "@/components/ui/transaction-modal";
import { cn } from "@/lib/utils";
import { formatMoney, type SupportedCurrencyCode } from "@/lib/currency";
import { displayCode } from "@/lib/code-display";

type ProductOption = {
  id: string;
  name: string;
  code: string | null;
  baseCost: number;
  stock: number;
  thumbnailUrl: string;
  isBundle: boolean;
};

type SupplierCost = {
  id: string;
  name: string;
  cost: number | null;
};

type ComboComponentOption = {
  childId: string;
  name: string;
  code: string | null;
  quantity: number;
  thumbnailUrl: string;
};

type SupplierOption = {
  id: string;
  name: string;
};

type PurchaseDirectDialogProps = {
  products: ProductOption[];
  // Proveedores (con su costo) asociados a cada producto, para autocompletar el costo.
  suppliersByProduct: Record<string, SupplierCost[]>;
  // Componentes de cada combo (por id de combo), para listar item por item.
  comboComponents: Record<string, ComboComponentOption[]>;
  // Todos los proveedores activos (para costos adicionales como el envio).
  suppliers: SupplierOption[];
  currency: SupportedCurrencyCode;
  // Si viene, el dialogo abre en modo EDICION prellenado con esta compra.
  editOrder?: EditOrderData;
  // Si viene, quien lo usa pone su propio boton de apertura (no sale el «Nuevo»).
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export type EditOrderData = {
  orderId: string;
  code: string;
  movementDate: string; // YYYY-MM-DD
  lines: PurchaseLine[];
  // Lo que el total ya tiene encima de los productos (envío, descuentos y recargos previos).
  extrasTotal: number;
  // Cargos sin producto ya guardados (descuentos, recargos, envío), solo para ver.
  adjustments: Array<{ id: string; amount: number; note: string; supplierName: string }>;
};

// Cargo por componente de un combo (cada item con su proveedor y costo).
type LineComponent = {
  childId: string;
  name: string;
  quantity: number;
  supplierId: string;
  supplierName: string;
  cost: number;
};

export type PurchaseLine = {
  uid: string;
  productId: string;
  quantity: number;
  // Compra por lote: cuántas de la cantidad quedan pendientes por fabricar (no entran al inventario).
  pending?: number;
  isBundle: boolean;
  // Costo unitario: el costo del producto, o la suma de componentes del combo.
  unitCost: number;
  supplierId: string;
  supplierName: string;
  color: string;
  description: string;
  imageUrl: string;
  components: LineComponent[];
};

const controlClassName =
  "h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

// Casillas de Cant y Costo unit. dentro de la tabla: ocupan su columna sin desbordarla.
const tableInputClassName =
  "h-8 w-full min-w-0 rounded-md border border-input bg-transparent px-1.5 text-right [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-2 sm:text-sm dark:bg-input/30";

function today(): string {
  return todayInColombia();
}

export function PurchaseDirectDialog({
  products,
  suppliersByProduct,
  comboComponents,
  currency,
  editOrder,
  open: openProp,
  onOpenChange,
}: PurchaseDirectDialogProps) {
  const router = useRouter();
  const isEditing = Boolean(editOrder);
  // En modo edicion el dialogo arranca abierto y con las lineas de la compra.
  const [openState, setOpenState] = React.useState(isEditing);
  const open = openProp ?? openState;
  const setOpen = (value: boolean) => (onOpenChange ? onOpenChange(value) : setOpenState(value));
  const [lines, setLines] = React.useState<PurchaseLine[]>(editOrder?.lines ?? []);
  // Edicion: motivo (obligatorio) y descuento/recargo sobre el total.
  const [reason, setReason] = React.useState("");
  const [adjKind, setAdjKind] = React.useState<"DESCUENTO" | "RECARGO">("DESCUENTO");
  const [adjAmount, setAdjAmount] = React.useState("");
  const [adjSupplierId, setAdjSupplierId] = React.useState("");

  // Modal de seleccion de producto (mismo flujo que cotizacion).
  const [openProductModal, setOpenProductModal] = React.useState(false);
  const [productLookup, setProductLookup] = React.useState("");
  const [draftProductId, setDraftProductId] = React.useState("");
  const [draftSupplierId, setDraftSupplierId] = React.useState("");
  const [draftQuantity, setDraftQuantity] = React.useState("1");
  const [draftPending, setDraftPending] = React.useState("0");
  const [draftCost, setDraftCost] = React.useState("");
  const [draftColor, setDraftColor] = React.useState("");
  const [draftDescription, setDraftDescription] = React.useState("");
  const [draftImageUrl, setDraftImageUrl] = React.useState("");
  const [isUploadingImage, setIsUploadingImage] = React.useState(false);
  // Combo: proveedor y costo elegidos por cada componente (id de componente -> ...).
  const [componentCharges, setComponentCharges] = React.useState<
    Record<string, { supplierId: string; cost: string }>
  >({});
  const [productFormError, setProductFormError] = React.useState("");

  const productById = React.useMemo(() => {
    const map = new Map<string, ProductOption>();
    for (const product of products) map.set(product.id, product);
    return map;
  }, [products]);

  const draftProduct = draftProductId ? productById.get(draftProductId) ?? null : null;
  const draftSupplierOptions = draftProductId ? suppliersByProduct[draftProductId] ?? [] : [];
  const isComboDraft = Boolean(draftProduct?.isBundle);
  const draftComboParts = isComboDraft ? comboComponents[draftProductId] ?? [] : [];

  // Proveedores disponibles para un componente del combo.
  const suppliersForChild = React.useCallback(
    (childId: string): SupplierCost[] => suppliersByProduct[childId] ?? [],
    [suppliersByProduct],
  );

  const filteredProducts = React.useMemo(() => {
    const q = productLookup.trim().toLowerCase();
    if (!q) return products.slice(0, 24);
    return products
      .filter((product) => `${product.code ?? ""} ${product.name}`.toLowerCase().includes(q))
      .slice(0, 24);
  }, [products, productLookup]);

  // Costo por defecto del proveedor para el producto (cae al costo base).
  const costFor = React.useCallback(
    (productId: string, supplierId: string): number => {
      const fromSupplier = (suppliersByProduct[productId] ?? []).find((s) => s.id === supplierId);
      if (fromSupplier && fromSupplier.cost !== null) return Math.round(fromSupplier.cost);
      return Math.round(productById.get(productId)?.baseCost ?? 0);
    },
    [productById, suppliersByProduct],
  );

  const resetDraft = () => {
    setProductLookup("");
    setDraftProductId("");
    setDraftSupplierId("");
    setDraftQuantity("1");
    setDraftPending("0");
    setDraftCost("");
    setDraftColor("");
    setDraftDescription("");
    setDraftImageUrl("");
    setIsUploadingImage(false);
    setComponentCharges({});
    setProductFormError("");
  };

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setProductFormError("Solo se permiten archivos de imagen.");
      return;
    }
    setIsUploadingImage(true);
    setProductFormError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await adminUploadQuoteImageAction(formData);
      if (!result.ok) {
        setProductFormError(result.error);
        return;
      }
      setDraftImageUrl(result.url);
    } catch {
      setProductFormError("No se pudo subir la imagen.");
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Costo por defecto del primer proveedor de un componente (cae al costo base).
  const defaultChargeForChild = React.useCallback(
    (childId: string): { supplierId: string; cost: string } => {
      const supplier = (suppliersByProduct[childId] ?? [])[0];
      if (!supplier) return { supplierId: "", cost: "" };
      const cost = supplier.cost !== null ? Math.round(supplier.cost) : Math.round(productById.get(childId)?.baseCost ?? 0);
      return { supplierId: supplier.id, cost: cost > 0 ? String(cost) : "" };
    },
    [productById, suppliersByProduct],
  );

  const reset = () => {
    setLines([]);
    resetDraft();
    setOpenProductModal(false);
  };

  const handleClose = () => {
    setOpen(false);
    reset();
    // En edicion el dialogo vive en su propia pagina: al cerrar, vuelve a la lista.
    if (isEditing) {
      router.push("/admin/ordenes");
    }
  };

  const openAddProductModal = () => {
    resetDraft();
    setOpenProductModal(true);
  };

  // Al elegir producto del grid: si es combo, inicializa proveedor/costo por
  // cada componente; si no, preselecciona su proveedor por defecto.
  const applyProductSelection = (product: ProductOption) => {
    setDraftProductId(product.id);
    setProductLookup(product.code || product.name);
    setProductFormError("");

    if (product.isBundle) {
      const charges: Record<string, { supplierId: string; cost: string }> = {};
      for (const part of comboComponents[product.id] ?? []) {
        charges[part.childId] = defaultChargeForChild(part.childId);
      }
      setComponentCharges(charges);
      setDraftSupplierId("");
      setDraftCost("");
      return;
    }

    const defaultSupplier = (suppliersByProduct[product.id] ?? [])[0];
    const supplierId = defaultSupplier?.id ?? "";
    setDraftSupplierId(supplierId);
    const cost = costFor(product.id, supplierId);
    setDraftCost(cost > 0 ? String(cost) : "");
    setComponentCharges({});
  };

  const clearDraftProductSelection = () => {
    setProductLookup("");
    setDraftProductId("");
    setDraftSupplierId("");
    setDraftCost("");
    setComponentCharges({});
    setProductFormError("");
  };

  // Al cambiar el proveedor de la linea, reajusta el costo a su precio por defecto.
  const handleDraftSupplierChange = (supplierId: string) => {
    setDraftSupplierId(supplierId);
    if (draftProductId) {
      const cost = costFor(draftProductId, supplierId);
      setDraftCost(cost > 0 ? String(cost) : "");
    }
  };

  // Combo: cambiar el proveedor de un componente reajusta su costo por defecto.
  const handleComponentSupplierChange = (childId: string, supplierId: string) => {
    const supplier = suppliersForChild(childId).find((s) => s.id === supplierId);
    setComponentCharges((current) => ({
      ...current,
      [childId]: {
        supplierId,
        cost:
          supplier && supplier.cost !== null
            ? String(Math.round(supplier.cost))
            : current[childId]?.cost ?? "",
      },
    }));
  };

  const handleComponentCostChange = (childId: string, raw: string) => {
    const cost = raw.replace(/\D/g, "");
    setComponentCharges((current) => ({
      ...current,
      [childId]: { supplierId: current[childId]?.supplierId ?? "", cost },
    }));
  };

  // Costo unitario del borrador: combo = suma de sus componentes; si no, el costo.
  const draftUnitCost = isComboDraft
    ? draftComboParts.reduce(
        (sum, part) => sum + (Number(componentCharges[part.childId]?.cost || 0) || 0),
        0,
      )
    : Number(draftCost.replace(/\D/g, "")) || 0;

  const addDraftProduct = () => {
    setProductFormError("");
    if (!draftProductId) {
      setProductFormError("Selecciona un producto.");
      return;
    }
    const quantity = Math.trunc(Number(draftQuantity) || 0);
    if (quantity <= 0) {
      setProductFormError("La cantidad debe ser mayor a 0.");
      return;
    }
    const pending = Math.trunc(Number(draftPending) || 0);
    if (pending < 0 || pending > quantity) {
      setProductFormError("Las pendientes por fabricar deben estar entre 0 y la cantidad.");
      return;
    }

    const components: LineComponent[] = isComboDraft
      ? draftComboParts.map((part) => {
          const entry = componentCharges[part.childId] ?? { supplierId: "", cost: "" };
          const supplierName = suppliersForChild(part.childId).find((s) => s.id === entry.supplierId)?.name ?? "";
          return {
            childId: part.childId,
            name: part.name,
            quantity: part.quantity,
            supplierId: entry.supplierId,
            supplierName,
            cost: Number(entry.cost || 0) || 0,
          };
        })
      : [];

    const supplierName = draftSupplierOptions.find((s) => s.id === draftSupplierId)?.name ?? "";
    setLines((current) => [
      ...current,
      {
        uid: crypto.randomUUID(),
        productId: draftProductId,
        quantity,
        pending,
        isBundle: isComboDraft,
        unitCost: draftUnitCost,
        supplierId: isComboDraft ? "" : draftSupplierId,
        supplierName: isComboDraft ? "" : supplierName,
        color: isComboDraft ? "" : draftColor.trim(),
        description: isComboDraft ? "" : draftDescription.trim(),
        imageUrl: isComboDraft ? "" : draftImageUrl.trim(),
        components,
      },
    ]);
    setOpenProductModal(false);
    resetDraft();
  };

  const removeLine = (uid: string) => {
    setLines((current) => current.filter((line) => line.uid !== uid));
  };

  // Cantidad editable en la tabla (ej. bajar de 6 a 5 en "Editar compra"); mínimo 1.
  const setLineQuantity = (uid: string, raw: string) => {
    const quantity = Math.max(1, Math.trunc(Number(raw) || 0));
    setLines((current) =>
      current.map((line) =>
        line.uid === uid
          ? { ...line, quantity, pending: line.pending ? Math.min(line.pending, quantity) : line.pending }
          : line,
      ),
    );
  };

  // Costo unitario editable en la tabla (ej. corregir un precio en "Editar compra"); mínimo 0.
  const setLineCost = (uid: string, raw: string) => {
    const unitCost = Math.max(0, Number(raw) || 0);
    setLines((current) => current.map((line) => (line.uid === uid ? { ...line, unitCost } : line)));
  };

  // Proveedoras de la compra (para el descuento/recargo); si hay una sola, queda puesta.
  const adjSuppliers = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const line of lines) {
      if (line.supplierId) map.set(line.supplierId, line.supplierName || "Proveedora");
      for (const component of line.components) {
        if (component.supplierId) map.set(component.supplierId, component.supplierName || "Proveedora");
      }
    }
    return Array.from(map, ([id, name]) => ({ id, name }));
  }, [lines]);
  const effectiveAdjSupplierId =
    adjSuppliers.length === 1 ? adjSuppliers[0].id : adjSuppliers.some((s) => s.id === adjSupplierId) ? adjSupplierId : "";
  const adjValue = Math.max(0, Number(adjAmount) || 0);
  const adjSigned = adjKind === "DESCUENTO" ? -adjValue : adjValue;

  const draftLineTotal = draftUnitCost * (Math.trunc(Number(draftQuantity) || 0) || 0);
  const linesTotal = lines.reduce((sum, line) => sum + line.unitCost * line.quantity, 0);
  // Al editar, el total suma lo que ya tenía encima (envío, ajustes previos) y el ajuste nuevo.
  const total = isEditing ? linesTotal + (editOrder?.extrasTotal ?? 0) + adjSigned : linesTotal;

  const serializedItems = JSON.stringify(
    lines.map((line) =>
      line.isBundle
        ? {
            productId: line.productId,
            quantity: line.quantity,
            pending: line.pending || undefined,
            components: line.components.map((component) => ({
              childId: component.childId,
              supplierId: component.supplierId,
              cost: component.cost,
            })),
          }
        : {
            // En edicion, el id de la linea existente (uid = id del item): asi se
            // actualiza en su lugar en vez de borrarse y crearse otra vez.
            orderItemId: isEditing ? line.uid : undefined,
            productId: line.productId,
            quantity: line.quantity,
            pending: line.pending || undefined,
            cost: line.unitCost,
            supplierId: line.supplierId,
            color: line.color,
            description: line.description,
            imageUrl: line.imageUrl,
          },
    ),
  );

  const canSubmit = lines.length > 0;

  return (
    <>
      {!isEditing && openProp === undefined && (
        <Button type="button" size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Nuevo
        </Button>
      )}

      <TransactionModal
        open={open}
        onOpenChange={(value) => (value ? null : handleClose())}
        title={isEditing ? displayCode(editOrder?.code) ?? "" : "Comprar"}
        icon={isEditing ? <Pencil className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
        // Editar: ventana más ancha y con menos margen para que la tabla quepa sin deslizar.
        contentClassName={isEditing ? "w-[calc(100%-1rem)] max-w-5xl" : undefined}
        bodyClassName={isEditing ? "px-3 sm:px-4" : undefined}
        headerExtra={
          <DatePicker
            name="movementDate"
            required
            defaultValue={editOrder?.movementDate ?? today()}
            className="w-40"
          />
        }
        formProps={{ action: isEditing ? adminUpdateDirectPurchaseAction : adminCreateDirectPurchaseAction }}
        hiddenFields={
          <>
            <input type="hidden" name="returnTo" value="/admin/ordenes" />
            {editOrder ? <input type="hidden" name="orderId" value={editOrder.orderId} /> : null}
            {editOrder && adjValue > 0 ? (
              <input
                type="hidden"
                name="adjustment"
                value={JSON.stringify({ kind: adjKind, amount: adjValue, supplierId: effectiveAdjSupplierId })}
              />
            ) : null}
            <input type="hidden" name="items" value={serializedItems} />
          </>
        }
        total={{ label: "Total compra", value: formatMoney(total, currency) }}
        actions={
          <>
            <Button type="button" variant="outline" size="lg" onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit" size="lg" disabled={!canSubmit} className="w-full sm:w-auto">
              Registrar compra
            </Button>
          </>
        }
      >
        {/* Lineas agregadas. Tabla de ancho fijo: no se desliza a los lados; el nombre
            baja de línea y en el celular se ocultan las fotos para que todo quepa. */}
        <div className="overflow-hidden rounded-xl border border-border bg-card">
                <table className="w-full table-fixed text-xs sm:text-sm">
                  <colgroup>
                    <col />
                    <col className="w-10 sm:w-20" />
                    <col className="w-[4.75rem] sm:w-32" />
                    <col className="w-[5.25rem] sm:w-32" />
                    <col className="w-8 sm:w-12" />
                  </colgroup>
                  <thead className="bg-muted/60 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-1.5 py-2 text-left sm:px-3">Producto</th>
                      <th className="px-1 py-2 text-right sm:px-3">Cant</th>
                      <th className="px-1 py-2 text-right sm:px-3">Costo unit.</th>
                      <th className="px-1 py-2 text-right sm:px-3">Total</th>
                      <th className="px-1 py-2 sm:px-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {lines.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-10 text-center text-sm text-muted-foreground">
                          <div className="flex flex-col items-center gap-3">
                            <div className="rounded-full border border-border bg-muted p-2">
                              <Boxes className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <p>Aun no has agregado productos.</p>
                            <Button type="button" size="lg" onClick={openAddProductModal}>
                              <Plus className="h-4 w-4" />
                              Agregar producto
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      lines.map((line) => {
                        const product = productById.get(line.productId);

                        // Combo: una fila por cada componente (estilo cotizacion), con su foto.
                        // Un encabezado agrupa el combo y lleva el boton de quitar.
                        if (line.isBundle) {
                          return (
                            <React.Fragment key={line.uid}>
                              <tr className="border-t border-border bg-muted/30">
                                <td className="px-1.5 py-2 sm:px-3" colSpan={4}>
                                  <div className="flex items-center gap-2">
                                    <ProductThumb
                                      src={product?.thumbnailUrl ?? ""}
                                      alt={product?.name ?? "Combo"}
                                      className="hidden h-9 w-9 shrink-0 rounded-md border border-border object-cover sm:block"
                                    />
                                    <div className="min-w-0">
                                      <p className="break-words text-sm font-semibold text-foreground">
                                        {product?.name ?? "Combo"}
                                      </p>
                                      <p className="break-words text-xs text-muted-foreground">
                                        {product?.code || "Sin codigo"}
                                        {line.pending ? ` · ${line.pending} pendientes por fabricar` : ""}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-0.5 py-2 text-right align-middle sm:px-3">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => removeLine(line.uid)}
                                    aria-label="Quitar combo"
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </td>
                              </tr>
                              {line.components.map((component) => {
                                const child = productById.get(component.childId);
                                const units = component.quantity * line.quantity;
                                return (
                                  <tr key={component.childId} className="border-t border-border/50">
                                    <td className="px-1.5 py-1.5 pl-3 text-foreground sm:px-3 sm:pl-6">
                                      <div className="flex items-center gap-2">
                                        <ProductThumb
                                          src={child?.thumbnailUrl ?? ""}
                                          alt={component.name}
                                          className="hidden h-8 w-8 shrink-0 rounded-md border border-border object-cover sm:block"
                                        />
                                        <div className="min-w-0">
                                          <p className="break-words text-foreground">{component.name}</p>
                                          <p className="break-words text-xs text-muted-foreground">
                                            {child?.code || "Sin codigo"}
                                          </p>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="px-1 py-1.5 text-right text-foreground sm:px-3">{units}</td>
                                    <td className="px-1 py-1.5 text-right text-foreground sm:px-3">
                                      {formatMoney(component.cost, currency)}
                                    </td>
                                    <td className="px-1 py-1.5 text-right font-medium text-foreground sm:px-3">
                                      {formatMoney(component.cost * line.quantity, currency)}
                                    </td>
                                    <td className="px-1 py-1.5 sm:px-3" />
                                  </tr>
                                );
                              })}
                            </React.Fragment>
                          );
                        }

                        return (
                          <tr key={line.uid} className="border-t border-border">
                            <td className="px-1.5 py-2 text-foreground sm:px-3">
                              <div className="flex items-center gap-2">
                                <ProductThumb
                                  src={product?.thumbnailUrl ?? ""}
                                  alt={product?.name ?? "Producto"}
                                  className="hidden h-9 w-9 shrink-0 rounded-md border border-border object-cover sm:block"
                                />
                                <div className="min-w-0">
                                  <p className="break-words font-medium">{product?.name ?? "Producto"}</p>
                                  <p className="break-words text-xs text-muted-foreground">
                                    {product?.code || "Sin codigo"}
                                    {line.pending ? ` · ${line.pending} pendientes por fabricar` : ""}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-1 py-2 text-right text-foreground sm:px-3">
                              <input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                step={1}
                                value={line.quantity}
                                onChange={(event) => setLineQuantity(line.uid, event.target.value)}
                                aria-label={`Cantidad de ${product?.name ?? "producto"}`}
                                className={tableInputClassName}
                              />
                            </td>
                            <td className="px-1 py-2 text-right text-foreground sm:px-3">
                              <input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                step="any"
                                value={line.unitCost}
                                onChange={(event) => setLineCost(line.uid, event.target.value)}
                                aria-label={`Costo unitario de ${product?.name ?? "producto"}`}
                                className={tableInputClassName}
                              />
                            </td>
                            <td className="break-words px-1 py-2 text-right font-semibold text-foreground sm:px-3">
                              {formatMoney(line.unitCost * line.quantity, currency)}
                            </td>
                            <td className="px-0.5 py-2 text-right sm:px-3">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => removeLine(line.uid)}
                                aria-label="Quitar producto"
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {lines.length > 0 ? (
                <div className="flex justify-center">
                  <Button type="button" size="lg" onClick={openAddProductModal}>
                    <Plus className="h-4 w-4" />
                    Agregar producto
                  </Button>
                </div>
              ) : null}
              {/* Edicion: descuento/recargo sobre el total y motivo (obligatorio). */}
              {isEditing ? (
                <div className="space-y-3 rounded-xl border border-border bg-card p-3">
                  {editOrder && editOrder.adjustments.length > 0 ? (
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {editOrder.adjustments.map((entry) => (
                        <li key={entry.id} className="flex justify-between gap-2">
                          <span className="min-w-0 break-words">
                            {entry.note || "Costo adicional"} · {entry.supplierName}
                          </span>
                          <span className="shrink-0 font-medium text-foreground">{formatMoney(entry.amount, currency)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <select
                      value={adjKind}
                      onChange={(event) => setAdjKind(event.target.value === "RECARGO" ? "RECARGO" : "DESCUENTO")}
                      aria-label="Descuento o recargo"
                      className={cn(controlClassName, "appearance-none")}
                    >
                      <option value="DESCUENTO">Descuento (resta)</option>
                      <option value="RECARGO">Recargo (suma)</option>
                    </select>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step="any"
                      value={adjAmount}
                      onChange={(event) => setAdjAmount(event.target.value)}
                      placeholder="Monto"
                      aria-label="Monto del descuento o recargo"
                    />
                    <select
                      value={effectiveAdjSupplierId}
                      onChange={(event) => setAdjSupplierId(event.target.value)}
                      disabled={adjSuppliers.length <= 1}
                      required={adjValue > 0}
                      aria-label="Proveedora del descuento o recargo"
                      className={cn(controlClassName, "col-span-2 appearance-none sm:col-span-1")}
                    >
                      {adjSuppliers.length !== 1 ? <option value="">Proveedora</option> : null}
                      {adjSuppliers.map((supplier) => (
                        <option key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    name="motivo"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    required
                    minLength={3}
                    placeholder="Motivo del cambio (obligatorio)"
                    aria-label="Motivo del cambio"
                  />
                </div>
              ) : null}

      </TransactionModal>

      {/* Modal de seleccion de producto (mismo flujo que cotizacion) */}
      <Dialog
        open={open && openProductModal}
        onOpenChange={(value) => (value ? null : setOpenProductModal(false))}
      >
        <DialogContent className="flex max-h-[88vh] w-[calc(100%-1.5rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="shrink-0 px-5 py-4">
            <DialogTitle className="inline-flex items-center gap-2 pr-8 text-base font-semibold text-foreground">
              <Boxes className="h-4 w-4 text-muted-foreground" />
              <span>Agregar producto</span>
            </DialogTitle>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {!draftProductId ? (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={productLookup}
                    onChange={(event) => setProductLookup(event.target.value)}
                    className="pl-9"
                    placeholder="Buscar codigo o producto"
                    autoFocus
                  />
                </div>

                {filteredProducts.length > 0 ? (
                  <div className="grid max-h-[60vh] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredProducts.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => applyProductSelection(product)}
                        className="flex items-stretch overflow-hidden rounded-md border border-border bg-card text-left transition hover:border-[var(--primary)]/40 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="relative w-14 shrink-0 self-stretch">
                          <ProductThumb
                            src={product.thumbnailUrl}
                            alt={product.name}
                            className="h-full w-full bg-muted object-cover"
                          />
                          {/* Bolita de stock; para combos es cuantos se pueden armar con sus componentes */}
                          <span
                            className={`absolute bottom-0.5 right-0 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-semibold text-white shadow ${
                              product.stock <= 0 ? "bg-red-500" : "bg-emerald-500"
                            }`}
                          >
                            {product.stock}
                          </span>
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 p-2.5">
                          <p className="truncate text-sm font-medium text-foreground">{product.name}</p>
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs text-muted-foreground">{product.code || "Sin codigo"}</p>
                            <span className="shrink-0 text-xs font-semibold text-foreground">
                              {formatMoney(product.baseCost, currency)}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-border bg-card px-3 py-10 text-center text-sm text-muted-foreground">
                    Sin coincidencias
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/5 p-2.5">
                  <ProductThumb
                    src={draftProduct?.thumbnailUrl ?? ""}
                    alt={draftProduct?.name ?? ""}
                    className="h-12 w-12 shrink-0 rounded-md border border-border object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{draftProduct?.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {draftProduct?.code || "Sin codigo"}
                    </p>
                  </div>
                  <label className="flex shrink-0 flex-col gap-1">
                    <span className="text-[11px] font-medium text-muted-foreground">Cantidad</span>
                    <Input
                      type="number"
                      min={1}
                      step={1}
                      value={draftQuantity}
                      onChange={(event) => setDraftQuantity(event.target.value)}
                      className="h-9 w-20"
                    />
                  </label>
                  {/* La edición de una compra por lote se bloquea: el campo solo va al registrar. */}
                  {!isEditing ? (
                    <label className="flex shrink-0 flex-col gap-1">
                      <span className="text-[11px] font-medium text-muted-foreground">Pendientes por fabricar</span>
                      <Input
                        type="number"
                        min={0}
                        max={Math.trunc(Number(draftQuantity) || 0) || undefined}
                        step={1}
                        value={draftPending}
                        onChange={(event) => setDraftPending(event.target.value)}
                        className="h-9 w-20"
                      />
                    </label>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={clearDraftProductSelection}
                    aria-label="Cambiar producto"
                    title="Cambiar producto"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>

                {isComboDraft ? (
                  <div className="space-y-3 rounded-xl border border-border bg-muted/60 p-3">
                    <div className="space-y-2">
                      <div className="space-y-2">
                        {draftComboParts.map((part) => {
                          const partSuppliers = suppliersForChild(part.childId);
                          const entry = componentCharges[part.childId] ?? { supplierId: "", cost: "" };
                          return (
                            <div
                              key={part.childId}
                              className="grid items-end gap-2 sm:grid-cols-[1fr_minmax(0,10rem)_minmax(0,8rem)]"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <ProductThumb
                                  src={part.thumbnailUrl}
                                  alt={part.name}
                                  className="h-9 w-9 shrink-0 rounded-md border border-border object-cover"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-foreground">{part.name}</p>
                                  <p className="truncate text-xs text-muted-foreground">
                                    {part.code ? `${part.code} · ` : ""}x{part.quantity}
                                  </p>
                                </div>
                              </div>
                              <select
                                value={entry.supplierId}
                                onChange={(event) => handleComponentSupplierChange(part.childId, event.target.value)}
                                className={cn(controlClassName, "appearance-none")}
                              >
                                <option value="">Sin proveedor</option>
                                {partSuppliers.map((supplier) => (
                                  <option key={supplier.id} value={supplier.id}>
                                    {supplier.name}
                                  </option>
                                ))}
                              </select>
                              <Input
                                inputMode="numeric"
                                value={entry.cost ? Number(entry.cost).toLocaleString("es-CO") : ""}
                                onChange={(event) => handleComponentCostChange(part.childId, event.target.value)}
                                placeholder="Precio"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-3 rounded-xl border border-border bg-muted/60 p-3 md:grid-cols-2">
                    <label className="space-y-1.5 md:col-span-2">
                      <span className="text-sm font-medium text-foreground">Proveedor</span>
                      <select
                        value={draftSupplierId}
                        onChange={(event) => handleDraftSupplierChange(event.target.value)}
                        className={cn(controlClassName, "appearance-none")}
                      >
                        <option value="">Sin proveedor</option>
                        {draftSupplierOptions.map((supplier) => (
                          <option key={supplier.id} value={supplier.id}>
                            {supplier.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                        <Palette className="h-3.5 w-3.5 text-muted-foreground" />
                        Color
                      </span>
                      <Input
                        value={draftColor}
                        onChange={(event) => setDraftColor(event.target.value)}
                        placeholder="Color"
                      />
                    </label>

                    <label className="space-y-1.5">
                      <span className="text-sm font-medium text-foreground">Costo unitario</span>
                      <Input
                        inputMode="numeric"
                        value={draftCost ? Number(draftCost).toLocaleString("es-CO") : ""}
                        onChange={(event) => setDraftCost(event.target.value.replace(/\D/g, ""))}
                        placeholder="0"
                      />
                    </label>

                    {/* Foto opcional + descripcion */}
                    <div className="grid gap-3 rounded-xl border border-border bg-card p-3 md:col-span-2 md:grid-cols-[7rem_minmax(0,1fr)] md:items-start">
                      <div className="flex flex-col items-start gap-1.5">
                        <label
                          className="group relative flex h-24 w-24 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-border bg-muted transition hover:border-[var(--primary)]/50"
                          title="Subir foto del producto"
                        >
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            disabled={isUploadingImage}
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              event.target.value = "";
                              void handleImageUpload(file);
                            }}
                          />
                          {draftImageUrl || draftProduct?.thumbnailUrl ? (
                            <>
                              <ProductThumb
                                src={draftImageUrl || draftProduct?.thumbnailUrl || ""}
                                alt={draftProduct?.name ?? "Producto"}
                                className="h-full w-full object-cover"
                              />
                              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/45 text-white opacity-0 transition group-hover:opacity-100">
                                {isUploadingImage ? (
                                  <Loader2 className="h-5 w-5 animate-spin" />
                                ) : (
                                  <>
                                    <ImagePlus className="h-5 w-5" />
                                    <span className="text-[11px] font-medium">Cambiar foto</span>
                                  </>
                                )}
                              </div>
                            </>
                          ) : (
                            <div className="flex flex-col items-center justify-center gap-1 text-muted-foreground">
                              {isUploadingImage ? (
                                <Loader2 className="h-5 w-5 animate-spin" />
                              ) : (
                                <>
                                  <ImagePlus className="h-5 w-5" />
                                  <span className="text-[11px] font-medium">Agregar foto</span>
                                </>
                              )}
                            </div>
                          )}
                        </label>
                        {draftImageUrl ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-auto px-1 py-0 text-xs text-muted-foreground"
                            onClick={() => setDraftImageUrl("")}
                          >
                            Quitar foto
                          </Button>
                        ) : null}
                      </div>

                      <label className="space-y-1.5">
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                          <AlignLeft className="h-3.5 w-3.5 text-muted-foreground" />
                          Descripcion
                        </span>
                        <textarea
                          value={draftDescription}
                          onChange={(event) => setDraftDescription(event.target.value)}
                          rows={3}
                          className={cn(controlClassName, "h-auto resize-none py-2")}
                          placeholder="Descripcion del item"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {productFormError ? (
                  <p className="mt-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                    {productFormError}
                  </p>
                ) : null}

                <div className="mt-3 flex items-center justify-between rounded-xl border border-[var(--primary)]/20 bg-[var(--primary)]/5 px-4 py-3">
                  <span className="text-sm font-semibold text-foreground">Total a pagar</span>
                  <span className="text-xl font-bold text-[var(--primary)]">
                    {formatMoney(draftLineTotal, currency)}
                  </span>
                </div>

                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                  <Button type="button" variant="outline" size="lg" onClick={() => setOpenProductModal(false)}>
                    Cancelar
                  </Button>
                  <Button type="button" size="lg" onClick={addDraftProduct}>
                    Agregar producto
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
