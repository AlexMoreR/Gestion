"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Banknote,
  Barcode,
  Boxes,
  FileText,
  Hash,
  ImagePlus,
  Package,
  Pencil,
  ChevronLeft,
  ChevronRight,
  Plus,
  Tag,
  TrendingUp,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { adminUpdateProductAction, type ProductActivityRow } from "@/app/actions/product-actions";
import {
  ProductBundleField,
  type BundleProductOption,
  type ProductComponentDraft,
} from "@/components/admin/product-bundle-field";
import { ProductSuppliersField, type ProductSupplierDraft } from "@/components/admin/product-suppliers-field";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatMoney, type SupportedCurrencyCode } from "@/lib/currency";
import { displayCode, stripCodeZeros } from "@/lib/code-display";
import type { ProductPromoFormFields } from "@/lib/product-promo";
import type { ProductPurchaseRow } from "@/lib/product-purchase-history";
import { calculateProfit, calculateRetailPrice, calculateWholesalePrice } from "@/lib/pricing";
import { COMBO_SIN_PIEZAS_MENSAJE, faltanPiezasCombo } from "@/lib/combo";
import { Button, buttonVariants } from "../ui/button";

type CategoryOption = {
  id: string;
  name: string;
};

type SupplierOption = {
  id: string;
  name: string;
};

type EditProductInitialData = {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  baseCost: number;
  additionalCost: number;
  price: number;
  wholesalePrice: number;
  retailMarginPct: number;
  wholesaleMarginPct: number;
  minWholesaleQty: number;
  minStock: number;
  categoryId: string | null;
  isBundle: boolean;
  hiddenFromStore: boolean;
  // Envio ADICIONAL propio (COP). null = usa el de la categoria.
  shippingExtra: number | null;
  // Precio normal y oferta con fechas (AAAA-MM-DD, hora Colombia).
  promo: ProductPromoFormFields;
  suppliers: Array<{
    supplierId: string;
    supplierCost: number | null;
  }>;
  components: Array<{
    childId: string;
    quantity: number;
    alternateIds?: string[];
  }>;
  imageUrls: string[];
};

type EditProductFormProps = {
  categories: CategoryOption[];
  suppliers: SupplierOption[];
  currency: SupportedCurrencyCode;
  bundleProducts: BundleProductOption[];
  initialData: EditProductInitialData;
  purchaseHistory?: ProductPurchaseRow[];
  purchaseHistoryLoading?: boolean;
  activity?: ProductActivityRow[];
  activityLoading?: boolean;
};

function stripQuotes(value: string): string {
  return value.replace(/^"([\s\S]*)"$/, "$1").trim();
}

// Muestra el detalle de actividad con etiquetas "Antes → Después" y valores en negrita.
function ActivitySummary({ summary }: { summary: string }) {
  const raw = stripCodeZeros(summary).replace(/^(Actualizó|Creó|Eliminó|Importó)\s+/, "");
  const dashIdx = raw.indexOf("—");

  if (dashIdx >= 0) {
    const segments = raw
      .slice(dashIdx + 1)
      .trim()
      .split(/;\s*/)
      .filter(Boolean);

    return (
      <>
        {segments.map((segment, i) => {
          const labelMatch = segment.match(/^([^:]+):\s+([\s\S]*)$/);
          let label = "";
          let body = segment;
          if (labelMatch && labelMatch[2].includes("→")) {
            label = labelMatch[1].trim();
            body = labelMatch[2].trim();
          }
          const sides = body.split(/\s*→\s*/);
          return (
            <span key={i}>
              {i > 0 ? " · " : ""}
              {label ? `${label}: ` : ""}
              {sides.length === 2 ? (
                <>
                  <strong className="font-semibold text-slate-900">{stripQuotes(sides[0])}</strong>
                  {" → "}
                  <strong className="font-semibold text-slate-900">{stripQuotes(sides[1])}</strong>
                </>
              ) : (
                stripQuotes(body)
              )}
            </span>
          );
        })}
      </>
    );
  }

  const display = raw.charAt(0).toUpperCase() + raw.slice(1);
  return (
    <>
      {display.split(/("[^"]*")/g).map((part, i) =>
        /^"[^"]*"$/.test(part) ? (
          <strong key={i} className="font-semibold text-slate-900">
            {part.slice(1, -1)}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function EditProductForm({
  categories,
  suppliers,
  currency,
  bundleProducts,
  initialData,
  purchaseHistory = [],
  purchaseHistoryLoading = false,
  activity = [],
  activityLoading = false,
}: EditProductFormProps) {
  const initialWholesaleEnabled =
    initialData.wholesalePrice > 0 ||
    initialData.wholesaleMarginPct > 0 ||
    initialData.minWholesaleQty > 1;
  const [name, setName] = useState(initialData.name);
  const [code, setCode] = useState(initialData.code ?? "");
  const [description, setDescription] = useState(initialData.description ?? "");
  const [seoTitle, setSeoTitle] = useState(initialData.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(initialData.seoDescription ?? "");
  const [baseCost, setBaseCost] = useState(String(Math.round(initialData.baseCost)));
  // Costo adicional por unidad (flete/transporte). Costo total = baseCost + additionalCost.
  const [additionalCost, setAdditionalCost] = useState(String(Math.round(initialData.additionalCost)));
  const [retailMarginPct, setRetailMarginPct] = useState(initialData.retailMarginPct.toFixed(2));
  const [retailPriceInput, setRetailPriceInput] = useState(String(Math.round(initialData.price)));
  const [retailPriceDirty, setRetailPriceDirty] = useState(true);
  const [wholesaleEnabled, setWholesaleEnabled] = useState(() => initialWholesaleEnabled);
  const [wholesaleMarginPct, setWholesaleMarginPct] = useState(initialData.wholesaleMarginPct.toFixed(2));
  const [wholesalePriceInput, setWholesalePriceInput] = useState(String(Math.round(initialData.wholesalePrice)));
  const [wholesalePriceDirty, setWholesalePriceDirty] = useState(true);
  const [minWholesaleQty, setMinWholesaleQty] = useState(String(initialData.minWholesaleQty));
  const [categoryId, setCategoryId] = useState(initialData.categoryId ?? "");
  const [minStock, setMinStock] = useState(String(initialData.minStock));
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [newImageUrls, setNewImageUrls] = useState<string[]>([]);
  const [existingImageUrls, setExistingImageUrls] = useState(initialData.imageUrls);
  const [currentStep, setCurrentStep] = useState(1);
  // 27-oct-2026: si un campo obligatorio de otro paso no cumple (p. ej. el código de un producto viejo), el
  // navegador frenaba el guardado sin decir nada porque el campo estaba oculto. Ahora se abre ese paso y se dice el motivo.
  const [avisoInvalido, setAvisoInvalido] = useState<string | null>(null);
  const yaAvisado = useRef(false);
  const alCampoInvalido = (evento: React.FormEvent<HTMLFormElement>) => {
    if (yaAvisado.current) return;
    yaAvisado.current = true;
    setTimeout(() => { yaAvisado.current = false; }, 300);
    const campo = evento.target as HTMLInputElement;
    const paso = Number(campo.closest("[data-paso]")?.getAttribute("data-paso") ?? 0);
    if (paso) setCurrentStep(paso);
    const etiqueta = (campo.closest("label")?.textContent ?? campo.name ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
    const motivo = campo.validity?.patternMismatch && campo.title ? campo.title : campo.validationMessage;
    setAvisoInvalido(`No se pudo guardar${paso ? ` (paso ${paso})` : ""}: ${etiqueta ? `${etiqueta}: ` : ""}${motivo}`);
    setTimeout(() => { campo.focus(); campo.reportValidity(); }, 60);
  };
  const [supplierRows, setSupplierRows] = useState<ProductSupplierDraft[]>(() =>
    initialData.suppliers.length > 0
      ? initialData.suppliers.map((supplier) => ({
          id: globalThis.crypto?.randomUUID?.() ?? `${supplier.supplierId}-${Math.random()}`,
          supplierId: supplier.supplierId,
          supplierCost: String(Math.round(supplier.supplierCost ?? initialData.baseCost)),
        }))
      : [
          {
            id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
            supplierId: "",
            supplierCost: String(Math.round(initialData.baseCost)),
          },
        ],
  );
  const [isBundle, setIsBundle] = useState(initialData.isBundle);
  const [hiddenFromStore, setHiddenFromStore] = useState(initialData.hiddenFromStore);
  const [componentRows, setComponentRows] = useState<ProductComponentDraft[]>(() =>
    initialData.components.length > 0
      ? initialData.components.map((component) => ({
          id: globalThis.crypto?.randomUUID?.() ?? `${component.childId}-${Math.random()}`,
          childId: component.childId,
          quantity: String(component.quantity),
          alternateIds: component.alternateIds ?? [],
        }))
      : [
          {
            id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
            childId: "",
            quantity: "1",
          },
        ],
  );
  const [dragActive, setDragActive] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Un combo o kit no se guarda sin sus piezas: se avisa aca para no perder lo escrito (el servidor revisa lo mismo).
  const alEnviar = (evento: React.FormEvent<HTMLFormElement>) => {
    setAvisoInvalido(null);
    const components = componentRows.filter((row) => row.childId).map((row) => ({ quantity: Number(row.quantity) || 0 }));
    if (faltanPiezasCombo({ code, name, isBundle, components })) {
      evento.preventDefault();
      setCurrentStep(1);
      setAvisoInvalido(COMBO_SIN_PIEZAS_MENSAJE);
    }
  };

  useEffect(() => {
    return () => {
      newImageUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newImageUrls]);

  const pricing = useMemo(() => {
    // Costo total = costo del proveedor + costo adicional (flete).
    const cost = (Number(baseCost) || 0) + (Number(additionalCost) || 0);
    const retailMargin = Number(retailMarginPct) || 0;
    const wholesaleMargin = wholesaleEnabled ? Number(wholesaleMarginPct) || 0 : 0;
    const suggestedRetail = calculateRetailPrice(cost, retailMargin);
    const finalRetail = retailPriceDirty ? Number(retailPriceInput) || 0 : suggestedRetail;
    const suggestedWholesale = calculateWholesalePrice(cost, wholesaleMargin);
    const finalWholesale = wholesaleEnabled
      ? wholesalePriceDirty
        ? Number(wholesalePriceInput) || 0
        : suggestedWholesale
      : 0;
    const profit = calculateProfit(cost, finalRetail);
    const wholesaleProfit = calculateProfit(cost, finalWholesale);

    return {
      suggestedRetail,
      finalRetail,
      profit,
      suggestedWholesale,
      finalWholesale,
      wholesaleProfit,
      retail: formatMoney(finalRetail, currency),
      wholesale: formatMoney(finalWholesale, currency),
    };
  }, [
    baseCost,
    additionalCost,
    retailMarginPct,
    retailPriceInput,
    retailPriceDirty,
    wholesaleMarginPct,
    wholesalePriceInput,
    wholesalePriceDirty,
    currency,
    wholesaleEnabled,
  ]);

  // El % Detal es el margen sobre el precio: % = (precio - costo total) / precio * 100.
  useEffect(() => {
    const price = Number(retailPriceInput) || 0;
    const cost = (Number(baseCost) || 0) + (Number(additionalCost) || 0);
    if (cost <= 0 || price <= 0) {
      return;
    }
    setRetailMarginPct(String(Math.round(((price - cost) / price) * 10000) / 100));
  }, [baseCost, additionalCost, retailPriceInput]);

  // El % Mayor tambien es el margen sobre el precio mayorista.
  useEffect(() => {
    const price = Number(wholesalePriceInput) || 0;
    const cost = (Number(baseCost) || 0) + (Number(additionalCost) || 0);
    if (cost <= 0 || price <= 0) {
      return;
    }
    setWholesaleMarginPct(String(Math.round(((price - cost) / price) * 10000) / 100));
  }, [baseCost, additionalCost, wholesalePriceInput]);

  const allImageUrls = useMemo(
    () => [...existingImageUrls, ...newImageUrls],
    [existingImageUrls, newImageUrls],
  );

  // Mantiene el indice de la foto visible dentro de rango.
  useEffect(() => {
    setPhotoIndex((index) => Math.min(index, Math.max(0, allImageUrls.length - 1)));
  }, [allImageUrls.length]);
  const safePhotoIndex = Math.min(photoIndex, Math.max(0, allImageUrls.length - 1));

  const step1Ready = name.trim().length >= 2;
  const step2Ready =
    Number(baseCost) > 0 &&
    Number(retailMarginPct) >= 0 &&
    pricing.finalRetail > 0 &&
    (!wholesaleEnabled ||
      (Number(wholesaleMarginPct) >= 0 && pricing.finalWholesale > 0 && Number(minWholesaleQty) >= 1));
  const steps = [
    { id: 1, label: "Producto", icon: Package },
    { id: 2, label: "Precios y compra", icon: Banknote },
    { id: 3, label: "Inventario", icon: Boxes },
    { id: 4, label: "Actividad", icon: Activity },
  ] as const;

  const maxReachableStep = !step1Ready ? 1 : !step2Ready ? 2 : 3;
  // La pestaña de actividad es solo lectura: siempre accesible.
  const canGoToStep = (target: number) => target === 4 || target <= Math.max(currentStep, maxReachableStep);
  const goToStep = (target: number) => {
    if (canGoToStep(target)) {
      setCurrentStep(target);
    }
  };
  const canSubmit = step1Ready && step2Ready;
  // Qué falta para poder guardar (antes el botón quedaba gris sin decir por qué).
  const faltaParaGuardar: string[] = [];
  if (!step1Ready) faltaParaGuardar.push("nombre (paso 1)");
  if (!(Number(baseCost) > 0)) faltaParaGuardar.push("costo de compra (paso 2)");
  if (!(pricing.finalRetail > 0)) faltaParaGuardar.push("precio final (paso 2)");
  if (wholesaleEnabled && !(pricing.finalWholesale > 0 && Number(minWholesaleQty) >= 1)) faltaParaGuardar.push("precio mayor y cantidad mínima (paso 2)");

  const syncSelectedFiles = (files: File[]) => {
    const input = fileInputRef.current;
    if (!input) {
      return;
    }

    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    input.files = transfer.files;
    setSelectedFiles(files);

    newImageUrls.forEach((url) => URL.revokeObjectURL(url));
    setNewImageUrls(files.map((file) => URL.createObjectURL(file)));
  };

  const removeImageAt = (index: number) => {
    if (index < existingImageUrls.length) {
      setExistingImageUrls((current) => current.filter((_, i) => i !== index));
      return;
    }

    const newIndex = index - existingImageUrls.length;
    const nextFiles = selectedFiles.filter((_, i) => i !== newIndex);
    syncSelectedFiles(nextFiles);
  };

  const addSupplierRow = () => {
    setSupplierRows((current) => [
      ...current,
      {
        id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
        supplierId: "",
        supplierCost: baseCost || "0",
      },
    ]);
  };

  const removeSupplierRow = (rowId: string) => {
    setSupplierRows((current) => current.filter((row) => row.id !== rowId));
  };

  const updateSupplierRow = (rowId: string, values: Partial<Omit<ProductSupplierDraft, "id">>) => {
    setSupplierRows((current) => current.map((row) => (row.id === rowId ? { ...row, ...values } : row)));
  };

  const addComponentRow = () => {
    setComponentRows((current) => [
      ...current,
      {
        id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
        childId: "",
        quantity: "1",
      },
    ]);
  };

  const removeComponentRow = (rowId: string) => {
    setComponentRows((current) => current.filter((row) => row.id !== rowId));
  };

  const updateComponentRow = (rowId: string, values: Partial<Omit<ProductComponentDraft, "id">>) => {
    setComponentRows((current) => current.map((row) => (row.id === rowId ? { ...row, ...values } : row)));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col">
        <Tabs
          value={String(currentStep)}
          onValueChange={(value) => goToStep(Number(value))}
          className="shrink-0 px-6 pt-5"
        >
          {/* En el celular las pestañas no activas van solo con su icono para que quepan todas. */}
          <TabsList className="w-full max-w-full justify-start sm:w-fit">
            {steps.map((step) => (
              <TabsTrigger
                key={step.id}
                value={String(step.id)}
                disabled={!canGoToStep(step.id)}
                aria-label={step.label}
                title={step.label}
                className="group min-w-0"
              >
                <step.icon className="h-4 w-4" />
                <span className="hidden truncate group-data-[state=active]:inline sm:inline">{step.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <form action={adminUpdateProductAction} className="flex min-h-0 flex-1 flex-col" onInvalidCapture={alCampoInvalido} onSubmitCapture={alEnviar}>
            <input type="hidden" name="productId" value={initialData.id} />
            <input type="hidden" name="existingImages" value={existingImageUrls.join("\n")} />
            <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-6 py-5">

            <div data-paso="1" className={currentStep === 1 ? "space-y-4" : "hidden"}>
              <div className="space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="block w-full shrink-0 space-y-2 sm:w-64">
                    <div
                      className={`flex flex-wrap items-start gap-2 rounded-xl p-1 transition ${
                        dragActive ? "bg-slate-100/80 ring-2 ring-[var(--primary)]/30" : ""
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                        const dropped = Array.from(e.dataTransfer.files).filter((file) =>
                          file.type.startsWith("image/"),
                        );
                        if (dropped.length === 0) {
                          return;
                        }
                        syncSelectedFiles([...selectedFiles, ...dropped]);
                        setPhotoIndex(existingImageUrls.length + selectedFiles.length + dropped.length - 1);
                      }}
                    >
                      <input
                        ref={fileInputRef}
                        name="images"
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          const files = Array.from(e.target.files ?? []);
                          if (files.length === 0) {
                            return;
                          }
                          syncSelectedFiles([...selectedFiles, ...files]);
                          setPhotoIndex(existingImageUrls.length + selectedFiles.length + files.length - 1);
                        }}
                      />
                      {allImageUrls.length > 0 ? (
                        // Foto completa con flechas (en el celular hasta un tercio de la pantalla) y miniaturas en una fila que se desliza.
                        <div className="relative h-[35vh] w-full overflow-hidden rounded-xl border border-[var(--line)] bg-white sm:h-auto sm:aspect-square">
                          <img
                            src={allImageUrls[safePhotoIndex]}
                            alt={`Foto ${safePhotoIndex + 1}`}
                            className="h-full w-full object-contain"
                          />
                          {allImageUrls.length > 1 ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setPhotoIndex((safePhotoIndex - 1 + allImageUrls.length) % allImageUrls.length)}
                                className="absolute left-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow hover:bg-white"
                                aria-label="Foto anterior"
                              >
                                <ChevronLeft className="h-5 w-5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setPhotoIndex((safePhotoIndex + 1) % allImageUrls.length)}
                                className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow hover:bg-white"
                                aria-label="Foto siguiente"
                              >
                                <ChevronRight className="h-5 w-5" />
                              </button>
                            </>
                          ) : null}
                          <Button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeImageAt(safePhotoIndex);
                            }}
                            className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-black"
                            aria-label="Eliminar foto"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="absolute bottom-2 right-2 inline-flex h-7 items-center gap-1 rounded-full bg-white/90 px-2.5 text-xs font-medium text-slate-600 shadow-sm hover:bg-white hover:text-slate-800"
                            aria-label="Agregar mas fotos"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Foto
                          </button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                          className="h-32 w-32 flex-col gap-1.5 bg-zinc-200 text-zinc-500 hover:bg-zinc-300 hover:text-zinc-600"
                          aria-label="Subir fotos del producto"
                        >
                          <ImagePlus className="size-6" />
                          <span className="text-xs font-medium">Fotos</span>
                        </Button>
                      )}
                    </div>
                    {allImageUrls.length > 0 ? (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {allImageUrls.map((url, i) => (
                          <button
                            key={`${url}-${i}`}
                            type="button"
                            onClick={() => setPhotoIndex(i)}
                            className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border bg-white transition ${
                              i === safePhotoIndex ? "border-2 border-slate-800" : "border-[var(--line)] hover:border-slate-400"
                            }`}
                            aria-label={`Ver foto ${i + 1}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt="" className="h-full w-full object-contain" />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex-1 space-y-4">
                    <label className="block space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Package className="h-4 w-4 text-slate-500" />Nombre</span>
                      <Input name="name" placeholder="EJ. CAMISA OXFORD" required value={name} onChange={(e) => setName(e.target.value.toUpperCase())} className="uppercase" />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Banknote className="h-4 w-4 text-slate-500" />Precio</span>
                      <MoneyInput
                        value={retailPriceInput}
                        onValueChange={(raw) => {
                          setRetailPriceInput(raw);
                          setRetailPriceDirty(true);
                        }}
                      />
                    </label>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Barcode className="h-4 w-4 text-slate-500" />Codigo *</span>
                    <Input name="code" placeholder="Ej. CAM001" required maxLength={6} pattern="[A-Za-z]{2,3}[0-9]{3}" title="2 o 3 letras y 3 numeros, sin puntos ni guiones (ej. CAM001)" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
                  </label>
                  <label className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Tag className="h-4 w-4 text-slate-500" />Categoria</span>
                    <select name="categoryId" className="field-select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                      <option value="">Sin categoria</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><FileText className="h-4 w-4 text-slate-500" />Descripcion</span>
                  <Textarea
                    name="description"
                    placeholder="Descripcion del producto"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </label>
                {/* SEO va fijo en el código (product-seo-content.ts): sin cuadro, pero se conserva lo guardado. */}
                <input type="hidden" name="seoTitle" value={seoTitle} />
                <input type="hidden" name="seoDescription" value={seoDescription} />
              </div>
            </div>

            <div data-paso="2" className={currentStep === 2 ? "space-y-4" : "hidden"}>
              <div className="grid gap-4 md:grid-cols-12">
                <label className="space-y-1.5 md:col-span-5">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Tag className="h-4 w-4 text-slate-500" />Precio final</span>
                  <MoneyInput
                    name="retailPrice"
                    value={retailPriceInput}
                    onValueChange={(raw) => {
                      setRetailPriceInput(raw);
                      setRetailPriceDirty(true);
                    }}
                  />
                </label>
                <label className="space-y-1.5 md:col-span-4">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Wallet className="h-4 w-4 text-slate-500" />Costo ({currency})</span>
                  <MoneyInput
                    name="baseCost"
                    value={baseCost}
                    onValueChange={setBaseCost}
                  />
                </label>
                <label className="space-y-1.5 md:col-span-3">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Truck className="h-4 w-4 text-slate-500" />Envio / Flete</span>
                  <MoneyInput
                    name="additionalCost"
                    value={additionalCost}
                    onValueChange={setAdditionalCost}
                  />
                </label>
              </div>

              {/* Resumen de costo de compra y rentabilidad */}
              <div className="rounded-lg border border-[var(--line)] bg-slate-50/70 p-3">
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-6">
                  <div>
                    <p className="text-xs text-slate-500">Costo</p>
                    <p className="text-sm font-medium text-slate-700">{formatMoney(Number(baseCost) || 0, currency)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">+ Envio / Flete</p>
                    <p className="text-sm font-medium text-slate-700">{formatMoney(Number(additionalCost) || 0, currency)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">= Compra</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {formatMoney((Number(baseCost) || 0) + (Number(additionalCost) || 0), currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Precio final</p>
                    <p className="text-sm font-semibold text-slate-900">{pricing.retail}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Ganancia</p>
                    <p className="text-sm font-semibold text-emerald-700">{formatMoney(pricing.profit, currency)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">% Detal (margen)</p>
                    <p className="text-sm font-semibold text-slate-900">{retailMarginPct ? `${retailMarginPct}%` : "—"}</p>
                  </div>
                </div>
                {purchaseHistory && purchaseHistory[0] ? (
                  <p className="mt-2 border-t border-[var(--line)] pt-2 text-xs text-slate-500">
                    Origen:{" "}
                    <span className="font-medium text-slate-700">
                      {displayCode(purchaseHistory[0].orderCode ?? purchaseHistory[0].purchaseCode) ?? "—"}
                    </span>
                    {purchaseHistory[0].purchaseCode && purchaseHistory[0].orderCode
                      ? ` · ${displayCode(purchaseHistory[0].purchaseCode)}`
                      : ""}
                  </p>
                ) : null}
                <input type="hidden" name="retailMarginPct" value={retailMarginPct} />
              </div>
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-slate-900"
                  checked={wholesaleEnabled}
                  onChange={(e) => setWholesaleEnabled(e.target.checked)}
                />
                Habilitar venta por mayor
              </label>
              <div className="grid gap-4 md:grid-cols-12">
                {wholesaleEnabled ? (
                  <>
                    <label className="space-y-1.5 md:col-span-6">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Tag className="h-4 w-4 text-slate-500" />Precio final</span>
                      <MoneyInput
                        name="wholesalePrice"
                        value={wholesalePriceInput}
                        onValueChange={(raw) => {
                          setWholesalePriceInput(raw);
                          setWholesalePriceDirty(true);
                        }}
                      />
                    </label>
                    <label className="space-y-1.5 md:col-span-4">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Wallet className="h-4 w-4 text-slate-500" />Costo de compra ({currency})</span>
                      <Input
                        value={((Number(baseCost) || 0) + (Number(additionalCost) || 0)).toLocaleString("es-CO")}
                        readOnly
                        className="bg-slate-100 text-slate-600"
                      />
                    </label>
                    <label className="space-y-1.5 md:col-span-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Boxes className="h-4 w-4 text-slate-500" />% Mayor</span>
                      <Input
                        value={wholesaleMarginPct ? `${wholesaleMarginPct}%` : ""}
                        readOnly
                        className="bg-slate-100 text-slate-600"
                      />
                      <input type="hidden" name="wholesaleMarginPct" value={wholesaleMarginPct} />
                    </label>
                    <label className="space-y-1.5 md:col-span-12">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Hash className="h-4 w-4 text-slate-500" />Min. unidades mayor</span>
                      <Input
                        name="minWholesaleQty"
                        type="number"
                        min="1"
                        step="1"
                        placeholder="6"
                        required
                        value={minWholesaleQty}
                        onChange={(e) => setMinWholesaleQty(e.target.value)}
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <input type="hidden" name="wholesaleMarginPct" value="0" />
                    <input type="hidden" name="wholesalePrice" value="0" />
                    <input type="hidden" name="minWholesaleQty" value="1" />
                  </>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2 border-t pt-4">
                <label className="hidden">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Truck className="h-4 w-4 text-slate-500" />Proveedor principal</span>
                  <select name="legacySupplierId" className="hidden" defaultValue="">
                    <option value="">Sin proveedor</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </label>
                {!isBundle ? (
                  <ProductSuppliersField
                    suppliers={suppliers}
                    rows={supplierRows}
                    currency={currency}
                    onAdd={addSupplierRow}
                    onRemove={removeSupplierRow}
                    onChange={updateSupplierRow}
                  />
                ) : (
                  <p className="rounded-lg border border-dashed border-[var(--line)] bg-slate-50/60 px-3 py-3 text-xs text-slate-500 md:col-span-2">
                    Este producto es un combo: los proveedores se toman de cada componente.
                  </p>
                )}
              </div>
              <div className="space-y-4 border-t pt-4">
                <ProductBundleField
                  isBundle={isBundle}
                  onToggle={setIsBundle}
                  products={bundleProducts}
                  rows={componentRows}
                  currency={currency}
                  comboPrice={pricing.finalRetail}
                  onAdd={addComponentRow}
                  onRemove={removeComponentRow}
                  onChange={updateComponentRow}
                />

                {/* Ocultar de la tienda principal (catalogo publico) */}
                <input type="hidden" name="hiddenFromStore" value={hiddenFromStore ? "true" : "false"} />
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-slate-900"
                    checked={hiddenFromStore}
                    onChange={(event) => setHiddenFromStore(event.target.checked)}
                  />
                  Ocultar de la tienda principal
                </label>
              </div>
            </div>

            <div data-paso="3" className={currentStep === 3 ? "space-y-4" : "hidden"}>
              <label className="block max-w-xs space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Boxes className="h-4 w-4 text-slate-500" />Stock minimo</span>
                <Input
                  name="minStock"
                  type="number"
                  min="0"
                  step="1"
                  value={minStock}
                  onChange={(e) => setMinStock(e.target.value)}
                />
                <span className="text-xs text-slate-500">Cantidad minima antes de marcar bajo stock.</span>
              </label>
              <label className="block max-w-xs space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Truck className="h-4 w-4 text-slate-500" />Envio adicional (COP)</span>
                <Input
                  name="shippingExtra"
                  inputMode="numeric"
                  defaultValue={initialData.shippingExtra != null ? String(initialData.shippingExtra) : ""}
                  placeholder="Vacio = el de la categoria"
                />
                <span className="text-xs text-slate-500">Se suma al precio en ciudades con envio adicional. Vacio usa el valor de la categoria.</span>
              </label>

              <div className="space-y-3 rounded-xl border border-[var(--line)] p-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-slate-700">Precio normal (COP)</span>
                    <Input
                      name="regularPrice"
                      inputMode="numeric"
                      defaultValue={initialData.promo.regularPrice != null ? String(initialData.promo.regularPrice) : ""}
                      placeholder="Vacio = precio detal"
                    />
                    <span className="text-xs text-slate-500">Precio real sin oferta. Es el que sale tachado cuando hay oferta.</span>
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-slate-700">Oferta: precio (COP)</span>
                    <Input
                      name="promoPrice"
                      inputMode="numeric"
                      defaultValue={initialData.promo.promoPrice != null ? String(initialData.promo.promoPrice) : ""}
                      placeholder="Vacio = sin oferta"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-slate-700">Oferta desde</span>
                    <Input name="promoStartsAt" type="date" defaultValue={initialData.promo.promoStartsAt ?? ""} />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-slate-700">Oferta hasta</span>
                    <Input name="promoEndsAt" type="date" defaultValue={initialData.promo.promoEndsAt ?? ""} />
                  </label>
                </div>
                <p className="text-xs text-slate-500">
                  La tienda muestra el precio normal tachado solo entre esas fechas y si la oferta es menor. Por ahora la
                  oferta es solo visual en la tienda: cotizaciones y ventas siguen usando el precio detal.
                </p>
              </div>

              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"><Boxes className="h-4 w-4 text-slate-500" />Compras en inventario</span>
                {purchaseHistoryLoading ? (
                  <p className="rounded-lg border border-dashed border-[var(--line)] bg-slate-50/60 px-3 py-3 text-xs text-slate-500">
                    Cargando movimientos...
                  </p>
                ) : purchaseHistory.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[var(--line)] bg-slate-50/60 px-3 py-3 text-xs text-slate-500">
                    Este producto no tiene compras registradas en inventario.
                  </p>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-[var(--line)]">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50/70 text-xs text-slate-500">
                        <tr>
                          <th className="px-3 py-2 text-left">Fecha</th>
                          <th className="px-3 py-2 text-left">Cant</th>
                          <th className="px-3 py-2 text-left">Precio compra</th>
                          <th className="px-3 py-2 text-left">Pagado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {purchaseHistory.map((row) => (
                          <tr key={row.id} className="border-t border-[var(--line)]">
                            <td className="px-3 py-2 text-slate-700">
                              {new Date(row.date).toLocaleDateString("es-CO", { year: "numeric", month: "short", day: "2-digit" })}
                            </td>
                            <td className="px-3 py-2 text-slate-700">{row.quantity}</td>
                            <td className="px-3 py-2 text-slate-700">{formatMoney(row.purchaseCost, currency)}</td>
                            <td className="px-3 py-2">
                              <span
                                className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                  row.isPaid
                                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                                    : "border-amber-500/30 bg-amber-500/10 text-amber-600"
                                }`}
                              >
                                {row.isPaid ? "Pagado" : "Pendiente"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div data-paso="4" className={currentStep === 4 ? "space-y-3" : "hidden"}>
              {activityLoading ? (
                <p className="rounded-lg border border-dashed border-[var(--line)] bg-slate-50/60 px-3 py-3 text-xs text-slate-500">
                  Cargando actividad...
                </p>
              ) : activity.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[var(--line)] bg-slate-50/60 px-3 py-3 text-xs text-slate-500">
                  Aun no hay actividad registrada para este producto.
                </p>
              ) : (
                <ul className="space-y-0">
                  {activity.map((item, index) => {
                    const dot =
                      item.action === "CREATE"
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : item.action === "DELETE"
                          ? "border-red-500 bg-red-500 text-white"
                          : "border-amber-500 bg-amber-500 text-white";
                    const isLast = index === activity.length - 1;
                    return (
                      <li key={item.id} className="relative flex gap-3 pb-4 last:pb-0">
                        {!isLast ? (
                          <span
                            className="absolute left-[11px] top-6 bottom-0 w-px bg-[var(--line)]"
                            aria-hidden
                          />
                        ) : null}
                        <span
                          className={`relative z-10 mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${dot}`}
                        >
                          {item.action === "CREATE" ? (
                            <Plus className="h-3.5 w-3.5" />
                          ) : item.action === "DELETE" ? (
                            <X className="h-3.5 w-3.5" />
                          ) : (
                            <Pencil className="h-3 w-3" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1 pb-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="text-xs text-slate-700">
                              <ActivitySummary summary={item.summary} />
                            </p>
                            <span className="shrink-0 text-[11px] text-slate-500">
                              {new Date(item.createdAt).toLocaleString("es-CO", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">Por {item.actorName}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            </div>

            {!canSubmit && currentStep !== 4 && faltaParaGuardar.length > 0 ? (
              <p className="shrink-0 border-t bg-white px-6 pt-3 text-right text-xs font-medium text-amber-700">
                Para guardar falta: {faltaParaGuardar.join(", ")}
              </p>
            ) : null}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t bg-white px-6 py-4">
              <div>
                {currentStep > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentStep((step) => Math.max(1, step - 1))}
                  >
                    ← Atras
                  </Button>
                ) : (
                  <Link href="/admin/productos" className={buttonVariants({ variant: "outline" })}>
                    Cancelar
                  </Link>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {avisoInvalido ? <p role="alert" className="mr-auto max-w-md text-sm font-medium text-red-600">{avisoInvalido}</p> : null}
                {currentStep >= 2 && currentStep !== 4 ? (
                  <Button type="submit" disabled={!canSubmit}>
                    Guardar cambios
                  </Button>
                ) : null}
                {currentStep < 3 ? (
                  <Button type="button" onClick={() => goToStep(currentStep + 1)} disabled={!canGoToStep(currentStep + 1)}>
                    Siguiente
                  </Button>
                ) : null}
              </div>
            </div>
        </form>
      </div>
    </div>
  );
}
