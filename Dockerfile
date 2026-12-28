FROM node:24-alpine AS base

FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
WORKDIR /app
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_WHATSAPP
ARG NEXT_PUBLIC_CONTACT_EMAIL
ARG NEXT_PUBLIC_PHONE
# Fuente del catálogo también durante el build (vacío = strapi, el valor por defecto).
# Así las páginas que se generan al construir ya salen de la misma fuente que en ejecución.
ARG CATALOGO_FUENTE
ENV CATALOGO_FUENTE=${CATALOGO_FUENTE}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
# El sitio no corre como root (revisión de Seguridad 2026-12-28). Usuario propio con uid
# fijo 10103, mismo criterio que capiolab-web (10102) y Kaneo (10101).
RUN addgroup -S -g 10103 hayexperiencia && adduser -S -D -H -u 10103 -G hayexperiencia hayexperiencia
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
# El código sigue a nombre de root (solo lectura para el sitio). Next escribe en ejecución
# solo la caché de imágenes (.next/cache) y la de rutas (.next/server/route-cache).
# /app/media es un volumen del host; su dueño se cambia una vez en el host (chown -R 10103:10103).
RUN mkdir -p .next/cache .next/server/route-cache \
 && chown -R hayexperiencia:hayexperiencia .next/cache .next/server/route-cache
USER hayexperiencia
EXPOSE 3000
CMD ["node", "server.js"]
