FROM node:20-alpine AS deps
WORKDIR /app
# puppeteer's bundled Chromium is a glibc build and won't run on alpine (musl);
# we use the system chromium in the runner instead, so skip the download.
ENV PUPPETEER_SKIP_DOWNLOAD=true
COPY package*.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
# Zona horaria de Colombia para que las fechas y el agrupamiento por mes
# coincidan con la operacion (sin esto el server corre en UTC y las fechas se
# corren un dia / al mes siguiente en la noche).
ENV TZ=America/Bogota

RUN apk add --no-cache chromium nss freetype harfbuzz ca-certificates ttf-freefont tzdata postgresql-client
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

COPY package*.json ./
COPY prisma ./prisma
COPY scripts/respaldo/migrar-con-respaldo.sh ./scripts/respaldo/migrar-con-respaldo.sh
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts

# Commit desplegado (lo lee /api/version). Va al final para no invalidar el cache de las capas pesadas.
ARG GIT_SHA=desconocida
ENV APP_VERSION=$GIT_SHA

EXPOSE 3000

# respaldo-antes-de-migrar: con migraciones pendientes saca un pg_dump a /respaldos-migracion (volumen) y,
# si falla, no migra ni arranca (el despliegue falla y se revierte).
RUN mkdir -p /respaldos-migracion
CMD ["sh", "-c", "sh scripts/respaldo/migrar-con-respaldo.sh && npm run start"]
