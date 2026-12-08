import { ChevronRight } from "lucide-react";

import { saveTeamMemberAction, setTeamExitAction } from "@/app/actions/team-actions";
import type { TeamBoardMember } from "../application/use-cases";
import {
  TEAM_EMPLOYMENT_LABELS,
  TEAM_EMPLOYMENT_TYPES,
  TEAM_PAY_LABELS,
  TEAM_PAY_TYPES,
  TEAM_STATUS_LABELS,
  type TeamFilter,
  type TeamMember,
} from "../domain/team-member";

// Ficha y formulario de un trabajador (pantalla Equipo). Formularios de servidor, sin JS.

type StaffUserOption = { id: string; label: string; linkedTo: string | null };

const inputClass = "h-8 w-full rounded-md border border-border bg-background px-2 text-sm";
const buttonClass = "h-8 rounded-md border border-border bg-card px-3 text-sm hover:bg-muted";
const primaryButtonClass = "h-8 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90";

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={`break-words text-sm ${value ? "text-foreground" : "text-muted-foreground"}`}>{value || "Sin dato"}</p>
    </div>
  );
}

// Columnas de la tabla en pantalla ancha; en el celular cada fila muestra solo nombre, cargo y estado.
const ROW_GRID = "sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_6rem_1rem] sm:items-center sm:gap-3";

export function TeamTableHeader() {
  return (
    <div className={`hidden px-4 py-2 text-xs font-medium text-muted-foreground ${ROW_GRID}`}>
      <span>Nombre</span>
      <span>Cargo</span>
      <span>Forma de pago</span>
      <span>Ingreso</span>
      <span>Celular</span>
      <span>Estado</span>
      <span />
    </div>
  );
}

function StatusBadge({ member }: { member: TeamBoardMember }) {
  const retired = member.status === "RETIRADO";
  return (
    <span
      className={`w-fit rounded-full px-2 py-0.5 text-[11px] ${
        retired ? "bg-muted text-muted-foreground" : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
      }`}
    >
      {TEAM_STATUS_LABELS[member.status]}
    </span>
  );
}

/** Una fila de la tabla de Equipo: al tocarla se abren los datos y los botones. Sin JS (details/summary). */
export function TeamMemberRow({
  member,
  staffUsers,
  estado,
  today,
}: {
  member: TeamBoardMember;
  staffUsers: StaffUserOption[];
  estado: TeamFilter["estado"];
  today: string;
}) {
  const retired = member.status === "RETIRADO";
  const emergency = [member.emergencyName, member.emergencyPhone].filter(Boolean).join(" · ") || null;
  const cargo = member.isOwner ? "Dueño" : member.jobTitle || null;
  const pago = member.payType ? TEAM_PAY_LABELS[member.payType] : null;
  return (
    <details className={`group ${retired ? "bg-muted/20" : ""}`}>
      <summary className={`flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-muted/40 [&::-webkit-details-marker]:hidden ${ROW_GRID}`}>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{member.fullName}</p>
          <p className="truncate text-xs text-muted-foreground sm:hidden">{[cargo, pago].filter(Boolean).join(" · ") || "Sin cargo"}</p>
        </div>
        <span className="hidden truncate text-sm text-muted-foreground sm:block">{cargo ?? "—"}</span>
        <span className="hidden truncate text-sm text-muted-foreground sm:block">{pago ?? "—"}</span>
        <span className="hidden text-sm text-muted-foreground sm:block">{member.startDate ?? "—"}</span>
        <span className="hidden truncate text-sm text-muted-foreground sm:block">{member.phone ?? "—"}</span>
        <StatusBadge member={member} />
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
      </summary>

      <div className="space-y-4 border-t border-border bg-muted/20 px-4 py-4">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-4">
          <Detail label="Cédula" value={member.document} />
          <Detail
            label="Nacimiento"
            value={member.birthDate ? `${member.birthDate}${member.age !== null ? ` (${member.age} años)` : ""}` : null}
          />
          <Detail label="Celular" value={member.phone} />
          <Detail label="Correo" value={member.email} />
          <Detail label="Dirección" value={member.address} />
          <Detail label="Contacto de emergencia" value={emergency} />
          <Detail label="Vinculación" value={TEAM_EMPLOYMENT_LABELS[member.employmentType]} />
          <Detail label="Usuario en Gestión" value={member.userLabel} />
          <Detail label="Ingreso" value={member.startDate} />
          {member.endDate ? (
            <Detail label="Salida" value={`${member.endDate} · ${member.exitReason || "motivo sin escribir"}`} />
          ) : null}
          {member.notes ? <Detail label="Notas" value={member.notes} /> : null}
        </div>

        <div className="flex flex-wrap items-start gap-2">
          <details className="w-full rounded-lg border border-border bg-card p-3 md:w-auto md:min-w-[520px]">
            <summary className="cursor-pointer text-sm font-medium text-primary">Editar ficha</summary>
            <TeamMemberForm member={member} staffUsers={staffUsers} estado={estado} />
          </details>

          {member.endDate ? (
            <form action={setTeamExitAction}>
              <input type="hidden" name="memberId" value={member.id} />
              <input type="hidden" name="estado" value={estado} />
              <input type="hidden" name="reactivar" value="1" />
              <button type="submit" className={buttonClass}>
                {retired ? "Reactivar (volvió)" : "Quitar fecha de salida"}
              </button>
            </form>
          ) : (
            <details className="w-full rounded-lg border border-border bg-card p-3 md:w-auto md:min-w-[360px]">
              <summary className="cursor-pointer text-sm font-medium text-destructive">Dar de baja</summary>
              <form action={setTeamExitAction} className="mt-3 grid gap-2 sm:grid-cols-2">
                <input type="hidden" name="memberId" value={member.id} />
                <input type="hidden" name="estado" value={estado} />
                <label className="space-y-1 text-xs text-muted-foreground">
                  Último día trabajado
                  <input type="date" name="endDate" required defaultValue={today} className={inputClass} />
                </label>
                <label className="space-y-1 text-xs text-muted-foreground">
                  Motivo
                  <input name="exitReason" maxLength={300} className={inputClass} />
                </label>
                <div className="sm:col-span-2">
                  <button type="submit" className={primaryButtonClass}>
                    Dar de baja
                  </button>
                </div>
              </form>
            </details>
          )}
        </div>
      </div>
    </details>
  );
}

export function TeamMemberForm({
  member,
  staffUsers,
  estado,
}: {
  member?: TeamMember;
  staffUsers: StaffUserOption[];
  estado: TeamFilter["estado"];
}) {
  // Un usuario solo se une a una ficha: se ofrecen los libres y el de esta ficha.
  const userOptions = staffUsers.filter((user) => !user.linkedTo || user.id === member?.userId);
  return (
    <form action={saveTeamMemberAction} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {member ? <input type="hidden" name="memberId" value={member.id} /> : null}
      <input type="hidden" name="estado" value={estado} />

      <p className="text-xs font-semibold text-foreground sm:col-span-2 lg:col-span-3">Datos personales</p>
      <label className="space-y-1 text-xs text-muted-foreground sm:col-span-2">
        Nombre completo
        <input name="fullName" required minLength={2} maxLength={120} defaultValue={member?.fullName ?? ""} className={inputClass} />
        <span className="block text-[11px] text-muted-foreground">Si tiene usuario, este nombre se verá en ventas y nómina</span>
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Cédula
        <input name="document" maxLength={30} defaultValue={member?.document ?? ""} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Fecha de nacimiento
        <input type="date" name="birthDate" defaultValue={member?.birthDate ?? ""} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Celular
        <input name="phone" inputMode="tel" maxLength={30} defaultValue={member?.phone ?? ""} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Correo
        <input type="email" name="email" maxLength={120} defaultValue={member?.email ?? ""} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground sm:col-span-2 lg:col-span-3">
        Dirección
        <input name="address" maxLength={200} defaultValue={member?.address ?? ""} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Contacto de emergencia (nombre)
        <input name="emergencyName" maxLength={120} defaultValue={member?.emergencyName ?? ""} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Contacto de emergencia (celular)
        <input name="emergencyPhone" inputMode="tel" maxLength={30} defaultValue={member?.emergencyPhone ?? ""} className={inputClass} />
      </label>

      <p className="pt-2 text-xs font-semibold text-foreground sm:col-span-2 lg:col-span-3">Trabajo</p>
      <label className="space-y-1 text-xs text-muted-foreground">
        Cargo
        <input name="jobTitle" maxLength={60} placeholder="Asesora, Producción…" defaultValue={member?.jobTitle ?? ""} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Tipo de vinculación
        <select name="employmentType" defaultValue={member?.employmentType ?? "FREELANCE"} className={inputClass}>
          {TEAM_EMPLOYMENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {TEAM_EMPLOYMENT_LABELS[type]}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Forma de pago
        <select name="payType" defaultValue={member?.payType ?? ""} className={inputClass}>
          <option value="">Sin definir</option>
          {TEAM_PAY_TYPES.map((type) => (
            <option key={type} value={type}>
              {TEAM_PAY_LABELS[type]}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Usuario en Gestión
        <select name="userId" defaultValue={member?.userId ?? ""} className={inputClass}>
          <option value="">Sin usuario</option>
          {userOptions.map((user) => (
            <option key={user.id} value={user.id}>
              {user.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 self-end pb-1.5 text-xs text-muted-foreground">
        <input type="checkbox" name="isOwner" defaultChecked={member?.isOwner ?? false} />
        Es el dueño
      </label>

      <p className="pt-2 text-xs font-semibold text-foreground sm:col-span-2 lg:col-span-3">Fechas</p>
      <label className="space-y-1 text-xs text-muted-foreground">
        Fecha de ingreso
        <input type="date" name="startDate" defaultValue={member?.startDate ?? ""} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Fecha de salida (último día)
        <input type="date" name="endDate" defaultValue={member?.endDate ?? ""} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Motivo de salida
        <input name="exitReason" maxLength={300} defaultValue={member?.exitReason ?? ""} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground sm:col-span-2 lg:col-span-3">
        Notas
        <input name="notes" maxLength={500} defaultValue={member?.notes ?? ""} className={inputClass} />
      </label>

      <div className="sm:col-span-2 lg:col-span-3">
        <button type="submit" className={primaryButtonClass}>
          {member ? "Guardar ficha" : "Crear ficha"}
        </button>
      </div>
    </form>
  );
}
