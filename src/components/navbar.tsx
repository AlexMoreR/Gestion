"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Fragment, useEffect, useState } from "react";
import type { Role } from "@prisma/client";
import { LayoutDashboard, LogOut, Menu, Settings, ShoppingBag, UserCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getPublicAssetUrl } from "@/lib/site";
import { NavbarSearch } from "@/components/navbar-search";
import { getMyAdminModuleAccessAction } from "@/app/actions/admin-menu-actions";

const roleLinks = {
  ADMIN: "/admin",
  EMPLEADO: "/empleado",
  CLIENTE: "/cliente",
} as const;

type InitialUser = {
  name?: string | null;
  image?: string | null;
  email?: string | null;
  role?: Role;
};

export function Navbar({
  initialUser,
  brandName,
  storefrontLogoPath,
  whatsAppHref,
}: {
  initialUser: InitialUser | null;
  brandName: string;
  storefrontLogoPath: string;
  whatsAppHref: string;
}) {
  const { data, status } = useSession();
  const user = data?.user ?? initialUser;
  const pathname = usePathname();
  const userId = status === "authenticated" ? data?.user?.id : undefined;
  // El menu admin se pide al servidor solo con sesion; mientras llega se ve como sin acceso.
  // Se guarda con el usuario que lo pidio: si la sesion cambia, el de antes ya no vale.
  const [menuAdmin, setMenuAdmin] = useState<{
    userId: string;
    access: Awaited<ReturnType<typeof getMyAdminModuleAccessAction>>;
  } | null>(null);
  useEffect(() => {
    if (!userId) return;
    let vigente = true;
    getMyAdminModuleAccessAction()
      .then((access) => {
        if (vigente) setMenuAdmin({ userId, access });
      })
      .catch(() => {
        // Si falla, el menu queda como sin acceso (sin "Configuracion").
      });
    return () => {
      vigente = false;
    };
  }, [userId]);
  const adminModuleAccess = userId && menuAdmin?.userId === userId ? menuAdmin.access : null;
  if (pathname === "/login" || pathname === "/register") return null;
  const dashboardHref = user?.role ? roleLinks[user.role] : null;
  const initials = (user?.name ?? user?.email ?? "U").slice(0, 1).toUpperCase();

  const canAccessConfig = Boolean(
    adminModuleAccess?.config_users ||
      adminModuleAccess?.config_business ||
      adminModuleAccess?.config_permissions,
  );

  const navLinks: Array<{ label: string; href: string }> = [];
  const isActiveLink = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);
  const navLinkClass = (href: string) =>
    isActiveLink(href)
      ? "rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[var(--primary)] shadow-[0_6px_16px_-10px_rgba(15,23,42,0.35)]"
      : "rounded-full px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/15 hover:text-white";
  const topMenuLinks = [
    { label: "Tiendas", href: "/cobertura", external: false },
    { label: "Centro de ayuda", href: whatsAppHref, external: true },
    { label: "Envíos", href: "/cobertura", external: false },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[var(--primary)] text-white backdrop-blur-md">
      <div className="hidden border-b border-white/10 bg-black/10 md:block">
        <div className="mx-auto flex h-8 w-full items-center justify-start gap-2 overflow-x-auto whitespace-nowrap px-3 text-[11px] text-white/80 md:justify-center md:px-7">
          <span className="font-medium text-white">Servicio al cliente +57 304-648-1994</span>
          {topMenuLinks.map((item) => (
            <Fragment key={item.label}>
              <span className="text-white/40">|</span>
              {item.external ? (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-white"
                >
                  {item.label}
                </a>
              ) : (
                <Link href={item.href} className="transition hover:text-white">
                  {item.label}
                </Link>
              )}
            </Fragment>
          ))}
        </div>
      </div>
      {/* Lupa a la izquierda, logo al centro y cuenta a la derecha (orden de Alexander, 20-dic-2026). */}
      <div className="mx-auto grid h-14 w-full grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 md:h-16 md:px-7">
        <div className="flex items-center gap-1.5 md:gap-2">
          <NavbarSearch />
        </div>
        <div className="flex min-w-0 items-center gap-2.5">
          <Link href="/" className="inline-flex items-center rounded-md" aria-label="Inicio">
            <Image
              src={getPublicAssetUrl(storefrontLogoPath)}
              alt={brandName}
              width={260}
              height={72}
              className="h-12 w-auto md:h-14"
              priority
            />
          </Link>

          <nav className="hidden items-center gap-4 md:flex">
            {navLinks.map((item) => {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={navLinkClass(item.href)}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center justify-end gap-1.5 md:gap-2">
          {user && navLinks.length > 0 ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative text-white after:absolute after:-inset-1.5 hover:bg-white/15 hover:text-white md:hidden" aria-label="Abrir menú">
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 md:hidden">
                {navLinks.map((item) => (
                  <DropdownMenuItem key={item.href} asChild>
                    <Link href={item.href} className={isActiveLink(item.href) ? "w-full font-medium text-foreground" : "w-full"}>
                      {item.label}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}

          {status === "loading" ? (
            <div className="hidden h-8 w-24 animate-pulse rounded-md bg-muted sm:block" />
          ) : !user ? (
            // Sin sesión: la bolsa lleva al catálogo (la tienda no tiene carrito). «Iniciar sesión» está en el pie.
            <Link
              href="/catalogo"
              aria-label="Ver catálogo"
              className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition after:absolute after:-inset-1 hover:bg-white/25 md:h-10 md:w-10"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Abrir menú de la cuenta"
                  className="relative inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[var(--line)] bg-background/90 p-0 text-sm font-semibold text-[var(--primary)] shadow-[0_8px_18px_-14px_rgba(15,23,42,0.45)] transition after:absolute after:-inset-1 hover:bg-muted md:h-10 md:w-10"
                >
                  {user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={getPublicAssetUrl(user.image)} alt="" className="h-full w-full object-cover" />
                  ) : (
                    initials
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="border-b border-slate-100 px-2 py-2">
                  <p className="truncate text-sm font-medium text-foreground">{user.name ?? "Usuario"}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="flex items-center gap-2">
                    <UserCircle2 className="h-4 w-4 text-muted-foreground" />
                    Perfil
                  </Link>
                </DropdownMenuItem>
                {dashboardHref && (
                  <DropdownMenuItem asChild>
                    <Link href={dashboardHref} className="flex items-center gap-2">
                      <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
                )}
                {user.role === "ADMIN" && canAccessConfig && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin/configuracion" className="flex items-center gap-2">
                      <Settings className="h-4 w-4 text-muted-foreground" />
                      Configuracion
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/login" })} className="flex items-center gap-2">
                  <LogOut className="h-4 w-4 text-muted-foreground" />
                  Cerrar sesion
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}
