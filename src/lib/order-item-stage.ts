// Etapa de cada producto de la orden y la acción que toca ahora (botón de abajo en el celular).

export type Stage = "fabricar" | "recoger" | "despachar" | "done";

type ItemEtapa = {
  isConfirmed: boolean;
  isRecogido: boolean;
  isDespachado: boolean;
  isDeliveryReversed: boolean;
  requiresManufacturing: boolean;
};

export function stageOf(item: ItemEtapa): Stage {
  if (item.isDespachado) return "done";
  if (!item.isConfirmed) return "fabricar";
  if (!item.isRecogido) return "recoger";
  return "despachar";
}

export type AccionPrincipal = "fabricar" | "confirmar" | "recoger" | "despachar" | "entregar";

// Mismo texto que el menú ⋯ de cada producto (Claude y el manual lo nombran).
export const TEXTO_ACCION: Record<AccionPrincipal, string> = {
  fabricar: "Fabricar",
  confirmar: "Confirmar",
  recoger: "Recoger",
  despachar: "Despachar",
  entregar: "Registrar entrega",
};

// El primer producto pendiente, en el orden de la lista, y su acción. Si ninguno está pendiente,
// el primero con la entrega reversada (Registrar entrega). Orden cancelada o todo listo: null.
export function itemPrincipal<T extends ItemEtapa>(
  items: T[],
  locked: boolean,
): { item: T; accion: AccionPrincipal } | null {
  if (locked) return null;
  for (const item of items) {
    const stage = stageOf(item);
    if (stage === "fabricar") return { item, accion: item.requiresManufacturing ? "fabricar" : "confirmar" };
    if (stage === "recoger" || stage === "despachar") return { item, accion: stage };
  }
  const reversado = items.find((item) => item.isDeliveryReversed);
  return reversado ? { item: reversado, accion: "entregar" } : null;
}
