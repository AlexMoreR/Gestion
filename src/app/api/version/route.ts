import { NextResponse } from "next/server";

/**
 * Que commit esta sirviendo produccion AHORA. El Coordinador lo consulta despues de cada
 * subida para comprobar que el despliegue nuevo ya esta arriba. Publico, sin datos sensibles.
 * APP_VERSION la pone el Dockerfile con el sha del commit (build-arg GIT_SHA).
 */
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    { version: process.env.APP_VERSION?.trim() || "desconocida" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
