# DOC_MAESTRO - Casa del Rey

Guia tecnica de referencia. Actualizada en diciembre de 2026 (auditoria de entrega). Para desplegar, ver `DEPLOY.md`; para el uso diario, `MANUAL_USUARIO_CASADELREY.md`; para el estado de seguridad, `AUDITORIA_FINAL.md`.

## 1. Stack

| Capa | Tecnologia |
| --- | --- |
| Frontend | React 19, Vite 7, Tailwind CSS 3.4, React Router 7, Axios, TipTap 3 (editor), Recharts 3 (graficas) |
| Backend | Go 1.26 (toolchain fijado en `go.mod`), Echo v4, GORM |
| Base de datos | PostgreSQL (Supabase en produccion; 18 en local y CI) |
| Autenticacion | JWT propio (golang-jwt v5) + refresh token rotativo |
| Archivos | Cloudflare R2 (bucket publico y bucket privado de comprobantes); disco local en desarrollo |
| Correo | Brevo, con cola persistente (`email_messages`) y payload cifrado |
| Despliegue | Vercel (frontend), Render (backend, Docker) |
| Pruebas | `go test` (sqlite en memoria + PostgreSQL real), Playwright (Chromium) |
| CI | GitHub Actions: `validation.yml`, `recovery-backup.yml` |

Lo que **ya no** forma parte del proyecto: Fiber, SendGrid, Fly.io, SiteGround, Dokploy, Supabase Auth. Algunos documentos historicos de `docs/` los mencionan; no aplican.

```
Navegador -> Vercel (SPA) -- /api/* --> Render (Echo) -> PostgreSQL (Supabase)
                                              |-> R2 publico / R2 privado
                                              '-> Brevo (cola de correo)
```

## 2. Estructura del repositorio

```
casadelreyhue/
|-- backend/
|   |-- main.go              arranque: config, DB, middlewares globales, CORS, TTS
|   |-- routes/routes.go     todas las rutas y grupos por rol; programador semanal
|   |-- auth/                registro, login, refresh, verificacion, reset; HashToken, TokenMatch, NormalizeEmail
|   |-- handlers/            un archivo por modulo (blog, eventos, rsvp, comprobantes, celulas...)
|   |-- models/              modelos GORM
|   |-- middleware/          JWT, roles, rate limit, cache publica, IDs numericos
|   |-- storage/             R2 y disco local; comprobantes privados
|   |-- email/               cola (Enqueue), plantillas, envio por Brevo
|   |-- database/            conexion y AutoMigrate
|   |-- config/              lectura de variables de entorno
|   |-- cmd/                 seed (solo local), e2eseed, maintenance (respaldos), loadtest, prepare-production
|   '-- Dockerfile
|-- frontend/
|   |-- src/
|   |   |-- router.jsx       rutas; paginas diferidas con React.lazy
|   |   |-- context/         AuthContext.jsx (provider), useAuth.js (hook)
|   |   |-- lib/apiClient.js Axios con token, refresh automatico y timeout
|   |   |-- pages/public/    sitio publico
|   |   |-- pages/admin/     panel (admin, lider, voluntario)
|   |   '-- components/      layout, ui, sections, blog
|   |-- e2e/                 pruebas Playwright
|   '-- vercel.json
|-- ops/                     respaldo y recuperacion (Python + cmd/maintenance)
|-- .github/workflows/       validation.yml, recovery-backup.yml
|-- render.yaml              blueprint de Render
|-- vercel.json              copia del de frontend/ (deben ser identicos)
'-- docs/                    historial de entregas y auditorias anteriores
```

## 3. Backend

### 3.1 Arranque (`main.go`)

1. Carga `.env` solo si `ENV != production`.
2. `config.Load()`: exige `DATABASE_URL` y `JWT_SECRET`; avisa si el secreto tiene menos de 32 caracteres.
3. Conecta y migra (`AutoMigrate`). El logger de GORM esta en modo Warn con `ParameterizedQueries`: no escribe valores de usuario en los logs.
4. Middlewares globales: logger HTTP, Recover, encabezados de seguridad (nosniff, `X-Frame-Options: DENY`, HSTS sobre HTTPS, Referrer-Policy), Sentry opcional, CORS, limite global por IP.
5. CORS: `https://casadelreyhue.org` + `CLIENT_URL`; los origenes `localhost` solo fuera de produccion.
6. `/health` y `/ready`; `/api/v1/tts` con limite de cuerpo de 64 KB y su propio limitador.

### 3.2 Roles y grupos de rutas (`routes/routes.go`)

| Grupo | Prefijo | Quien |
| --- | --- | --- |
| Publico | `/api/v1/...` | Cualquiera (lecturas con cache; envios con `SubmissionRateLimit`) |
| Auth | `/api/v1/auth` | Cualquiera, con `AuthRateLimit` |
| Perfil, soporte, subida | `/api/v1/profile`, `/support`, `/upload` | Usuario autenticado |
| `adminGroup` | `/api/v1/admin` | Solo `admin` |
| `adminOrLeader` | `/api/v1/admin` | `admin` y `leader` |
| `leaderGroup` | `/api/v1/leader` | `leader` (y admin) |
| `volunteerSelf` | `/api/v1/volunteer` | Voluntario autenticado, sobre sus propios datos |

Reglas de propiedad que aplica el codigo (no solo el rol):

- Un lider ve y edita solo sus reportes, su celula y su ficha del directorio.
- Un lider solo reporta su propia celula: el backend toma codigo, nombre y tipo de la celula asignada, no del formulario.
- Las boletas de un lider solo se enlazan a reportes suyos.
- La lista semanal de peticiones omite correo y telefono para los lideres.
- Los comprobantes se leen solo por el backend (`/admin/receipts/:id/file`), nunca por URL publica.

### 3.3 Autenticacion

- Login: correo normalizado (`LOWER(email)`), bcrypt, access token JWT de **15 minutos** con `session_version`, refresh token de **7 dias** guardado como SHA-256 y rotado en cada uso.
- `session_version` se incrementa al cambiar contrasena, rol o correo: invalida todas las sesiones.
- Tokens de un solo uso (restablecer contrasena, verificar correo, cambio de correo): se envian por correo en claro y se guardan como SHA-256 (`auth.HashToken`). `auth.TokenMatch` acepta durante la transicion tokens antiguos en claro (longitud distinta de 64).
- Cambio de correo desde el perfil: queda en `pending_email` hasta abrir el enlace enviado a la direccion nueva (vigencia 24 h); al confirmarse se cierran las sesiones.

### 3.4 Limites de trafico (`middleware/rate_limit.go`)

| Limitador | Ritmo | Uso |
| --- | --- | --- |
| Global | 50 req/s por IP | Todo el API |
| `AuthRateLimit` | 1 req/s, rafaga 5 | `/auth/*` |
| `SubmissionRateLimit` | 1 cada 10 s, rafaga 5 | Formularios publicos, RSVP, donaciones, soporte, envio manual del resumen semanal |
| `TTSRateLimit` | ~1 cada 3 s | `/tts` |

La IP sale de `X-Forwarded-For` leido de derecha a izquierda solo detras de proxies internos (`ConfigureClientIP`).

### 3.5 Correo

`email.Enqueue` guarda el mensaje cifrado (AES-GCM, clave derivada de `JWT_SECRET`) con una clave de idempotencia; un trabajador lo envia por Brevo y reintenta. **Si se cambia `JWT_SECRET`, los mensajes aun en cola no se pueden descifrar**: vaciar o reenviar la cola antes de rotarlo. Estado y reintentos: panel "Correos".

### 3.6 Resumen semanal de peticiones

`handlers/church_time.go` fija la zona `America/Guatemala` (respaldo UTC-6). El programador de `routes.go` envia los lunes a las 7:00 las peticiones de la semana anterior completa (`SendScheduledDigest`). En Render gratis el proceso puede estar dormido: ver `DEPLOY.md`, seccion 4.

### 3.7 Archivos

`storage/` elige R2 si todas las `CF_R2_*` estan definidas; si no, `./uploads` (solo desarrollo). En produccion la configuracion incompleta impide arrancar. Los comprobantes van al bucket privado con nombres aleatorios y se validan por tipo real del archivo.

## 4. Frontend

- `router.jsx`: Inicio, Login y 404 en el bundle inicial; el resto con `React.lazy`. Las paginas publicas se precargan en segundo plano (`requestIdleCallback`). El editor de blog (`PostForm`) y la grafica del panel (`TrendChart`) se cargan al abrirse.
- `ProtectedRoute` y los layouts `AdminLayout`, `LeaderLayout`, `VolunteerLayout` muestran el menu segun el rol. La autorizacion real la hace el backend.
- `apiClient.js`: base `VITE_API_URL`, agrega `Authorization`, en un 401 intenta un refresh y, si falla, cierra sesion.

### 4.1 Tokens en localStorage (evaluado, sin cambios)

El access token y el refresh token se guardan en `localStorage` (`AuthContext.jsx`, `apiClient.js`).

**Riesgo.** Cualquier script que logre ejecutarse en el sitio (XSS) puede leerlos y usarlos desde otra maquina; en particular el refresh token da 7 dias de acceso renovable. Una cookie `HttpOnly` no se puede leer desde JavaScript.

**Mitigaciones que ya existen.**

- CSP estricta en Vercel: `script-src 'self'`, sin `unsafe-inline` ni `unsafe-eval` para scripts; `object-src 'none'`, `frame-ancestors 'none'`.
- El HTML del blog se sanea con DOMPurify; React escapa el resto.
- Access token de 15 minutos; refresh rotativo guardado como hash; `session_version` permite cerrar todas las sesiones de un usuario (cambio de contrasena) o de todos (rotar `JWT_SECRET`).

**Valoracion.** Riesgo medio-bajo con la CSP actual. No se cambio por indicacion del propietario.

**Si se decide cambiar:** mover el refresh token a una cookie `HttpOnly; Secure; SameSite=Strict` con `Path=/api/v1/auth`, dejar el access token solo en memoria y agregar proteccion CSRF al endpoint de refresh. Funciona sin cambios de dominio porque Vercel reescribe `/api` al mismo origen. Requiere cambios en backend (login, refresh, logout) y frontend (AuthContext, apiClient) y pruebas de Playwright.

## 5. Variables de entorno

Tabla completa en `DEPLOY.md`, seccion 2. Ejemplos comentados en `backend/.env.example` y `frontend/.env.example`.

## 6. Desarrollo local

Requisitos: Go (el toolchain se descarga solo con `GOTOOLCHAIN=auto`), Node 24, Docker.

```sh
# PostgreSQL local (puerto 5433 para no chocar con otro Postgres)
docker run -d --name cdr-postgres -m 256m -p 127.0.0.1:5433:5432 \
  -e POSTGRES_USER=cdr_test -e POSTGRES_PASSWORD=<local> postgres:18-alpine
docker exec cdr-postgres createdb -U cdr_test casadelrey_dev

# Backend
cp backend/.env.example backend/.env      # completar DATABASE_URL, JWT_SECRET
go -C backend run ./cmd/seed              # solo acepta bases locales (CDR_ALLOW_LOCAL_SEED=1)
go -C backend run main.go                 # http://localhost:8080/ready

# Frontend
cp frontend/.env.example frontend/.env.local
npm --prefix frontend ci
npm --prefix frontend run dev             # http://localhost:5173
```

El seed crea usuarios de ejemplo con las contrasenas de `SEED_*_PASSWORD` del `.env`. Se niega a correr contra un host que no sea local.

## 7. Pruebas

| Comando | Que cubre |
| --- | --- |
| `go vet ./...` | Analisis estatico |
| `go test ./...` | Unitarias e integracion con sqlite en memoria |
| `CDR_TEST_POSTGRES_DSN=... go test -race ./...` | Lo mismo contra PostgreSQL real, con detector de carreras (necesita CGO; en Windows usar un contenedor `golang`) |
| `govulncheck ./...` | Vulnerabilidades conocidas en dependencias Go |
| `npm run lint` / `npm run build` | ESLint (0 avisos) y build de produccion |
| `npx playwright test <suites>` | E2E; la lista exacta esta en `validation.yml` |
| `npm audit` | Vulnerabilidades en dependencias npm |

Las pruebas de regresion de seguridad estan en `backend/routes/*_test.go` (fixture `newSecurityFixture`).

## 8. Convenciones

- Un handler por modulo en `handlers/`; las rutas solo se declaran en `routes.go`.
- Toda comparacion de correo con `LOWER(email) = ?` y el valor pasado por `auth.NormalizeEmail`.
- Todo token que llegue por correo se guarda con `auth.HashToken`.
- No registrar en logs nombres, correos, telefonos ni texto libre del usuario; usar IDs.
- Mensajes de error al cliente genericos; el detalle va al log.
- Commits en espanol, un tema por commit, prefijo convencional (`fix(...)`, `chore(...)`).
