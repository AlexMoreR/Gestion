"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { hasAdminModuleAccess } from "@/lib/admin-module-access";
import { conNota, NOTA_MAX, NOTAS_CUENTAS_KEY, parseNotasCuentas } from "@/lib/marketplace-account-notes";
import { getAppSettingValue, setAppSettingValue } from "@/lib/system-settings";

/** Nota de una cuenta de Marketplace (badge al lado del nombre). Vacía la borra. */
export async function adminSetMarketplaceAccountNoteAction(cuentaId: string, nota: string): Promise<{ ok: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN" || !(await hasAdminModuleAccess(session.user.id, session.user.role, "marketplace"))) {
    return { ok: false, error: "Sin permiso" };
  }
  const next = conNota(parseNotasCuentas(await getAppSettingValue(NOTAS_CUENTAS_KEY)), String(cuentaId), String(nota));
  if (!next) return { ok: false, error: `La nota va de máximo ${NOTA_MAX} letras` };
  // shortcut: leer y escribir el JSON entero pierde una nota si dos personas guardan en el mismo instante; tabla propia si pasa.
  await setAppSettingValue(NOTAS_CUENTAS_KEY, JSON.stringify(next));
  revalidatePath("/admin/marketplace");
  return { ok: true };
}
