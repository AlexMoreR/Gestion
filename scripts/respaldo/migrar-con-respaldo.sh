#!/bin/sh
# Arranque de la app: migra la base, pero con un respaldo justo antes si hay migraciones pendientes.
# respaldo-antes-de-migrar
#  - Pendientes: pg_dump (custom) -> revisa tamano y pg_restore --list -> guarda
#    antes-de-migrar-AAAA-MM-DD-HHMM.dump en RESPALDO_MIGRAR_DIR. Si algo falla, NO migra y sale con error.
#  - Sin pendientes: migra como siempre (no hay nada que aplicar), sin respaldo.
# Solo lee la base. La conexion sale de DATABASE_URL.
set -eu

DIR="${RESPALDO_MIGRAR_DIR:-/respaldos-migracion}"
GUARDAR="${RESPALDO_MIGRAR_GUARDAR:-14}"

estado="$(npx prisma migrate status 2>&1 || true)"
echo "$estado"

# Solo "al dia" salta el respaldo; cualquier otra respuesta (pendientes, error) respalda por seguridad.
case "$estado" in
  *"Database schema is up to date"*)
    echo "Sin migraciones pendientes: no se respalda."
    ;;
  *)
    echo "Migraciones pendientes: respaldando antes de migrar."
    : "${DATABASE_URL:?Falta DATABASE_URL}"
    mkdir -p "$DIR"
    nombre="antes-de-migrar-$(TZ=America/Bogota date '+%Y-%m-%d-%H%M').dump"
    parcial="$DIR/$nombre.parcial"
    # pg_dump no acepta el parametro ?schema= de Prisma.
    url="$(printf '%s' "$DATABASE_URL" | sed -E 's/([?&])schema=[^&]*&?/\1/; s/[?&]$//')"
    trap 'rm -f "$parcial"' EXIT
    pg_dump --format=custom --compress=6 --dbname="$url" --file="$parcial"
    [ -s "$parcial" ] || { echo "El respaldo quedo vacio. No se migra."; exit 1; }
    pg_restore --list "$parcial" > /dev/null
    mv "$parcial" "$DIR/$nombre"
    trap - EXIT
    echo "Respaldo listo: $DIR/$nombre"
    # Deja solo los ultimos $GUARDAR respaldos de este tipo.
    ls -1t "$DIR"/antes-de-migrar-*.dump 2>/dev/null | tail -n +$((GUARDAR + 1)) | while read -r viejo; do rm -f -- "$viejo"; done
    ;;
esac

exec npx prisma migrate deploy
