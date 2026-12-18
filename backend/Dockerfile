# ─────────────────────────────────────────────────────────────────────────────
# STAGE 1 — Builder
# Compila el binario Go con todas las optimizaciones de tamaño activadas.
# El binario resultante es estático (CGO_ENABLED=0) y no necesita libc.
# Toolchain con versión fija; CI comprueba avisos aplicables con govulncheck.
# ─────────────────────────────────────────────────────────────────────────────
FROM golang:1.26.12-alpine AS builder

# git es necesario para go mod download con dependencias de VCS
RUN apk add --no-cache git

WORKDIR /build

# Copiar los archivos de dependencias primero para aprovechar el cache de Docker.
# Si go.mod y go.sum no cambian, este layer se reutiliza en rebuilds subsecuentes.
COPY go.mod go.sum ./
RUN go mod download

# Copiar el código fuente completo
COPY . .

# Compilar con flags de optimización de tamaño:
#   -w  → elimina la tabla de símbolos de debug
#   -s  → elimina la tabla de símbolos
#   CGO_ENABLED=0 → binario estático, sin dependencias de libc
#   GOOS=linux    → target explícito (necesario si se compila desde macOS/Windows)
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
    go build -ldflags="-w -s" -o casadelrey-backend .

# ─────────────────────────────────────────────────────────────────────────────
# STAGE 2 — Runtime
# Imagen final mínima (~5MB base). Solo contiene el binario compilado.
# scratch sería más pequeño, pero scratch-alpine permite usar ca-certificates
# para conexiones TLS (necesario para Supabase, R2 y Brevo).
# ─────────────────────────────────────────────────────────────────────────────
FROM alpine:3.24

# ca-certificates: necesario para conexiones HTTPS salientes
# tzdata: soporte para zonas horarias (logs con hora local)
RUN apk add --no-cache ca-certificates tzdata

# Usuario no-root por seguridad: el servidor no corre como root
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

# Copiar solo el binario compilado desde el stage anterior
COPY --from=builder /build/casadelrey-backend .

# Crear el directorio de uploads con permisos correctos
# Para storage local, montar volúmenes separados en /app/uploads y
# /app/uploads-private. La carpeta privada nunca se sirve por Static.
RUN mkdir -p /app/uploads /app/uploads-private && chmod 700 /app/uploads-private && chown -R appuser:appgroup /app

# Cambiar al usuario no-root antes de ejecutar
USER appuser

# Exponer el puerto del servidor (configurable via PORT env var)
EXPOSE 8080

# Healthcheck de Docker: consulta /ready (servidor y base de datos) cada 30 s.
# Render usa su propio healthCheckPath (/ready, en render.yaml).
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://localhost:${PORT:-8080}/ready || exit 1

# Comando de arranque del servidor
CMD ["./casadelrey-backend"]
