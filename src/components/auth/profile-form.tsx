"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { KeyRound, ShieldCheck, X } from "lucide-react";
import { toast } from "react-toastify";
import { changePasswordAction, updateProfileAction } from "@/app/actions/auth-actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ActionState } from "@/lib/validations/auth";

const initialState: ActionState = { ok: false, message: "" };

type ProfileFormProps = {
  defaultName: string;
  defaultImage: string;
  email: string;
  role: string;
};

export function ProfileForm({
  defaultName,
  defaultImage,
  email,
  role,
}: ProfileFormProps) {
  const { update } = useSession();
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removedImage, setRemovedImage] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);
  const [profileState, profileAction, profilePending] = useActionState(
    updateProfileAction,
    initialState,
  );
  const [passwordState, passwordAction, passwordPending] = useActionState(
    changePasswordAction,
    initialState,
  );

  useEffect(() => {
    if (!profileState.message) return;
    if (profileState.ok) toast.success(profileState.message);
    else toast.error(profileState.message);
  }, [profileState]);

  useEffect(() => {
    if (!profileState.ok || !profileState.data) return;

    void update({
      name: profileState.data.name,
      email: profileState.data.email,
      image: profileState.data.image,
    });
  }, [profileState, update]);

  useEffect(() => {
    if (!passwordState.message) return;
    if (passwordState.ok) toast.success(passwordState.message);
    else toast.error(passwordState.message);
  }, [passwordState]);

  useEffect(() => {
    if (!passwordState.ok) return;

    const timeoutId = window.setTimeout(() => {
      setIsPasswordModalOpen(false);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [passwordState.ok]);

  const initials = (defaultName?.trim()?.charAt(0) || email.charAt(0) || "U").toUpperCase();

  const imageSrc = previewUrl ?? (removedImage ? "" : defaultImage);

  return (
    <div>
      <div className="space-y-4">
        <Card className="p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Perfil</h2>
            <p className="mt-0.5 text-sm text-slate-500">Así te ven los demás dentro de Gestión.</p>
          </div>
          <form action={profileAction}>
            <SettingsRow label="Foto" description="Una imagen de hasta 5 MB. Se ve en el menú.">
              <div className="flex items-center gap-3">
                <Avatar className="h-14 w-14 border border-[var(--line)]">
                  {imageSrc ? <AvatarImage src={imageSrc} alt={defaultName || email} /> : null}
                  <AvatarFallback className="bg-slate-800 text-lg text-white">{initials}</AvatarFallback>
                </Avatar>
                <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                  Cambiar
                </Button>
                {imageSrc ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      if (previewUrl) URL.revokeObjectURL(previewUrl);
                      setPreviewUrl(null);
                      setRemovedImage(true);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                  >
                    Quitar
                  </Button>
                ) : null}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                name="imageFile"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (previewUrl) URL.revokeObjectURL(previewUrl);
                  setPreviewUrl(file ? URL.createObjectURL(file) : null);
                }}
              />
              <input type="hidden" name="existingImage" value={removedImage ? "" : defaultImage} />
            </SettingsRow>

            <SettingsRow label="Nombre" description="Aparece en ventas, cotizaciones y la bitácora.">
              <Input name="name" defaultValue={defaultName} placeholder="Nombre completo" required />
            </SettingsRow>

            <SettingsRow label="Correo" description="Con este correo entras a Gestión.">
              <Input type="email" name="email" defaultValue={email} placeholder="correo@empresa.com" required />
            </SettingsRow>

            <SettingsRow label="Rol" description="Lo asigna el administrador.">
              <div className="flex w-fit items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                <ShieldCheck className="h-4 w-4 text-slate-500" />
                <span>{role}</span>
              </div>
            </SettingsRow>

            <div className="flex justify-end border-t border-[var(--line)] pt-5">
              <Button type="submit" className="w-full sm:w-auto" disabled={profilePending}>
                {profilePending ? "Guardando..." : "Guardar perfil"}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Seguridad</h2>
            <p className="mt-0.5 text-sm text-slate-500">Protege el acceso a tu cuenta.</p>
          </div>
          <SettingsRow label="Contraseña" description="Cámbiala si crees que alguien más la conoce." last>
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => setIsPasswordModalOpen(true)}>
              Cambiar contraseña
            </Button>
          </SettingsRow>
        </Card>
      </div>

      {isPasswordModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-6 backdrop-blur-sm"
          onClick={() => setIsPasswordModalOpen(false)}
        >
          <Card
            className="w-full max-w-md space-y-4 p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <KeyRound className="h-4 w-4 text-slate-500" />
                  Cambiar contraseña
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Ingresa tu contraseña actual y define una nueva clave.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full"
                onClick={() => setIsPasswordModalOpen(false)}
              >
                <X className="h-4 w-4 text-slate-500" />
              </Button>
            </div>

            <form action={passwordAction} className="grid gap-3">
              <Input
                type="password"
                name="currentPassword"
                placeholder="Contraseña actual"
                required
              />
              <Input
                type="password"
                name="newPassword"
                placeholder="Nueva contraseña"
                required
              />
              <Input
                type="password"
                name="confirmPassword"
                placeholder="Confirmar nueva contraseña"
                required
              />
              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsPasswordModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" className="w-full sm:w-auto" disabled={passwordPending}>
                  {passwordPending ? "Actualizando..." : "Actualizar contraseña"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

/** Fila de ajustes: etiqueta y ayuda a la izquierda, el campo a la derecha (en el celular, uno debajo del otro). */
function SettingsRow({
  label,
  description,
  last,
  children,
}: {
  label: string;
  description: string;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`grid gap-3 border-t border-[var(--line)] py-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-8 ${last ? "pb-0" : ""}`}
    >
      <div>
        <div className="text-sm font-medium text-slate-900">{label}</div>
        <p className="mt-0.5 text-sm text-slate-500">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
