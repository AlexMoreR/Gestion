// Qué columnas de una DataTable salen en la tarjeta del celular (debajo de md).
export type MobileCardConfig = {
  /** Columna del título; por defecto la primera visible. */
  title?: string;
  /** Columna de la etiqueta de estado; por defecto `status` si existe. */
  badge?: string;
  /** Columnas de los datos de abajo; por defecto las siguientes visibles (hasta 3). */
  fields?: string[];
  /** Columna del menú ⋯; por defecto `actions` o `acciones` si existe. */
  menu?: string;
};

export type MobileCardColumns = {
  title: string | null;
  badge: string | null;
  fields: string[];
  menu: string | null;
};

const MAX_FIELDS = 3;

export function pickMobileCardColumns(columnIds: string[], config: MobileCardConfig = {}): MobileCardColumns {
  const has = (id: string | undefined): id is string => Boolean(id) && columnIds.includes(id as string);
  const badge = has(config.badge) ? config.badge : columnIds.includes("status") ? "status" : null;
  const menu = has(config.menu) ? config.menu : columnIds.find((id) => id === "actions" || id === "acciones") ?? null;
  const libres = columnIds.filter((id) => id !== badge && id !== menu);
  const title = has(config.title) ? config.title : libres[0] ?? null;
  const fields = config.fields
    ? config.fields.filter((id) => has(id) && id !== title)
    : libres.filter((id) => id !== title).slice(0, MAX_FIELDS);
  return { title, badge, fields, menu };
}
