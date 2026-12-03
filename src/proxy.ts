import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import NextAuth, { type NextAuthRequest } from "next-auth";
import authConfig from "@/auth.config";

const { auth } = NextAuth(authConfig);

const roleHome = {
  ADMIN: "/admin",
  EMPLEADO: "/empleado",
  CLIENTE: "/cliente",
} as const;

const authPages = ["/login", "/register"];
const canonicalHost = "magilus.com";
const legacyHosts = new Set(["www.magilus.com", "magilus.com.co", "www.magilus.com.co"]);

// Solo estas rutas leen la sesion aqui. auth() pide la sesion a Auth.js y este, si el visitante no trae
// cookie, le crea authjs.csrf-token y authjs.callback-url en cada respuesta: en la tienda y /uploads
// eso rompia la cache publica. Las paginas publicas que muestran la sesion la leen en el servidor.
const sessionPrefixes = ["/login", "/register", "/profile", "/admin", "/empleado", "/cliente"];

function needsSession(pathname: string) {
  return sessionPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

// Con el segundo parametro tipado como NextFetchEvent, auth() devuelve un NextMiddleware que se puede llamar abajo.
const withSession = auth((req: NextAuthRequest, _event: NextFetchEvent) => {
  const { nextUrl } = req;
  const session = req.auth;
  const pathname = nextUrl.pathname;
  const role = session?.user?.role;

  if (authPages.includes(pathname) && role) {
    return NextResponse.redirect(new URL(roleHome[role], nextUrl));
  }

  if (pathname.startsWith("/profile") && !session?.user) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  // Configuracion del negocio (usuarios, permisos, cuentas, etc.) queda reservada
  // al dueno/admin.
  if (pathname.startsWith("/admin/configuracion")) {
    if (role !== "ADMIN") {
      return NextResponse.redirect(new URL("/unauthorized", nextUrl));
    }
  } else if (pathname.startsWith("/admin")) {
    // El resto de /admin lo pueden abrir ADMIN y EMPLEADO; el acceso fino por
    // modulo lo valida cada pagina con requireModuleAccess (por persona).
    if (!role || !["ADMIN", "EMPLEADO"].includes(role)) {
      return NextResponse.redirect(new URL("/unauthorized", nextUrl));
    }
  }

  if (pathname.startsWith("/empleado")) {
    if (!role || !["ADMIN", "EMPLEADO"].includes(role)) {
      return NextResponse.redirect(new URL("/unauthorized", nextUrl));
    }
  }

  if (pathname.startsWith("/cliente")) {
    if (!role || !["ADMIN", "CLIENTE"].includes(role)) {
      return NextResponse.redirect(new URL("/unauthorized", nextUrl));
    }
  }

  return NextResponse.next();
});

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  const { nextUrl } = req;
  const pathname = nextUrl.pathname;
  const requestHost = req.headers.get("host")?.toLowerCase();

  if (requestHost && legacyHosts.has(requestHost)) {
    const redirectUrl = new URL(nextUrl.toString());
    redirectUrl.protocol = "https:";
    redirectUrl.host = canonicalHost;
    return NextResponse.redirect(redirectUrl, 301);
  }

  // El inicio va en cache y no lee la URL: busquedas, paginas y la categoria vieja van a /catalogo
  // con los mismos parametros. Los utm/fbclid de los anuncios se quedan en el inicio.
  if (pathname === "/" && ["q", "page", "category"].some((key) => nextUrl.searchParams.has(key))) {
    const catalogUrl = nextUrl.clone();
    catalogUrl.pathname = "/catalogo";
    return NextResponse.redirect(catalogUrl, 308);
  }

  // El inicio se sirve desde /inicio/portada (ISR, ver esa pagina). Es una reescritura interna, no
  // una redireccion. Ninguna regla manda /inicio de vuelta a "/": eso armo el bucle 308 de T-991.
  // La ruta interna tiene canonical a "/" y esta bloqueada en robots.
  if (pathname === "/") {
    const homeUrl = nextUrl.clone();
    homeUrl.pathname = "/inicio/portada";
    return NextResponse.rewrite(homeUrl);
  }

  if (!needsSession(pathname)) {
    return NextResponse.next();
  }

  return withSession(req, event);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
