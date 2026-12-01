// Nota corta por cuenta de Marketplace (ej. "MDF 3": el equipo al que pertenece). Se guarda en AppSetting
// como JSON { idCuenta: nota }. Puro, para probarlo sin base.
export const NOTAS_CUENTAS_KEY = "marketplaceNotasCuentas";
export const NOTA_MAX = 30;

export function parseNotasCuentas(raw: string | null): Record<string, string> {
  try {
    const value: unknown = JSON.parse(raw ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== ""));
  } catch {
    return {};
  }
}

// Nota vacia = se borra. Devuelve null si la entrada no sirve.
export function conNota(notas: Record<string, string>, cuentaId: string, nota: string): Record<string, string> | null {
  const id = cuentaId.trim();
  const texto = nota.trim().replace(/\s+/g, " ");
  if (!id || id.length > 40 || texto.length > NOTA_MAX) return null;
  const next = { ...notas };
  if (texto) next[id] = texto;
  else delete next[id];
  return next;
}
