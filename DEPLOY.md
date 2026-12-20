# Despliegue de Casa del Rey

Guia para poner en marcha, actualizar y recuperar el sitio. Los valores secretos no se escriben aqui: solo dice donde se configuran y de donde salen.

## 1. Arquitectura

```
Navegador
   |
   v
Vercel (frontend React, build estatico de /frontend)
   |  /api/*  -> rewrite a Render (mismo origen para el navegador)
   v
Render (backend Go + Echo, Docker, /backend)
   |-- PostgreSQL en Supabase (Session pooler, puerto 5432)
   |-- Cloudflare R2: bucket publico (fotos) y bucket privado (comprobantes)
   |-- Brevo: correo transaccional (cola en la tabla email_messages)
   '-- Opcional: ElevenLabs / Google TTS (voz del blog), Sentry (errores)

GitHub Actions
   |-- validation.yml        pruebas en cada push / PR
   '-- recovery-backup.yml   respaldo cifrado diario (03:00 Guatemala)
```

| Pieza | Donde vive | Archivo de configuracion |
| --- | --- | --- |
| Frontend | Vercel, proyecto `casadelreyhue`, raiz `frontend` | `vercel.json` y `frontend/vercel.json` (identicos) |
| Backend | Render, servicio `casadelrey-api-pruebas` | `render.yaml`, `backend/Dockerfile` |
| Base de datos | Supabase | `DATABASE_URL` en Render |
| Archivos | Cloudflare R2 | variables `CF_R2_*` en Render |
| Correo | Brevo | `BREVO_API_KEY`, `MAIL_*` en Render |
| Respaldos | GitHub Actions + bucket privado R2 | `.github/workflows/recovery-backup.yml`, `ops/` |

Puntos de control del backend:

- `GET /health`: el proceso responde.
- `GET /ready`: ademas, PostgreSQL responde en menos de 2 s. Render (`healthCheckPath: /ready`) y el `HEALTHCHECK` del Dockerfile usan este.

## 2. Variables de entorno

### Backend (Render > servicio > Environment)

| Variable | Requerida | De donde sale | Notas |
| --- | --- | --- | --- |
| `DATABASE_URL` | Si | Supabase > Project Settings > Database > Connection string > **Session pooler** | No usar el Transaction pooler (6543). |
| `JWT_SECRET` | Si | `openssl rand -hex 32` (el blueprint lo genera solo) | Minimo 32 caracteres; si es mas corto el servidor avisa en el log. Cambiarlo cierra todas las sesiones. |
| `ENV` | Si | Fijo: `production` | En produccion no lee `.env` y no acepta origenes `localhost` en CORS. |
| `CLIENT_URL` | Si | URL del frontend, sin barra final (p. ej. `https://casadelreyhue.vercel.app`) | Se agrega a CORS y se usa en los enlaces de los correos. |
| `BASE_URL` | Si | El blueprint la toma de `RENDER_EXTERNAL_URL` | URL publica del backend. |
| `DB_MAX_OPEN_CONNS` | Recomendada | Fijo: `3` | Rango 1-10. Supabase gratis admite pocas conexiones. |
| `CF_R2_ACCOUNT_ID` | Si en produccion | Cloudflare > R2 > Account ID | Sin las `CF_R2_*` completas, produccion no arranca. |
| `CF_R2_ACCESS_KEY` / `CF_R2_SECRET_KEY` | Si en produccion | Cloudflare > R2 > Manage API Tokens (Object Read & Write sobre los dos buckets) | |
| `CF_R2_BUCKET` | Si en produccion | Nombre del bucket **publico** (fotos, galeria, blog) | |
| `CF_R2_PUBLIC_URL` | Si en produccion | Dominio propio del bucket publico o su URL `r2.dev` | |
| `CF_R2_PRIVATE_BUCKET` | Si en produccion | Nombre del bucket **privado** de comprobantes | Debe ser distinto del publico; sin acceso publico. |
| `BREVO_API_KEY` | Para enviar correo | Brevo > SMTP y API > Claves API | Sin ella los correos quedan en cola y no salen. |
| `MAIL_FROM_EMAIL` | Para enviar correo | Remitente verificado en Brevo | |
| `MAIL_FROM_NAME` | No | Por defecto `Casa del Rey` | |
| `MAIL_REPLY_TO` | No | Correo de la iglesia que recibe respuestas | |
| `ELEVENLABS_API_KEY` / `GOOGLE_TTS_KEY` / `TTS_ENGINE` | No | ElevenLabs o Google Cloud | Sin claves, la voz del blog usa Google Translate. |
| `SENTRY_DSN` | No | Sentry > proyecto Go | |

Variables solo locales (no poner en Render): `CDR_ALLOW_LOCAL_SEED`, `SEED_*_PASSWORD`, `CDR_LOCAL_E2E`, `E2E_QA_USERS_FILE`.

### Frontend (Vercel > Project Settings > Environment Variables)

| Variable | Requerida | Valor | Notas |
| --- | --- | --- | --- |
| `VITE_API_URL` | Si | `/api/v1` con el rewrite de Vercel, o la URL completa de Render terminada en `/api/v1` | `frontend/.env.production` trae la URL de Render; Vercel la puede sobrescribir. |
| `VITE_API_TIMEOUT_MS` | Recomendada | `65000` a `90000` | Render gratis tarda hasta ~60 s en despertar. |
| `VITE_SENTRY_DSN` | No | DSN publico de Sentry | |

Todo lo que empieza con `VITE_` queda visible en el navegador: nunca poner secretos ahi.

### GitHub (Settings > Secrets and variables > Actions)

Solo para el respaldo diario: `CDR_BACKUP_DATABASE_URL` (cuenta de solo lectura `cdr_backup_readonly`), `CDR_R2_ACCOUNT_ID`, `CDR_R2_ACCESS_KEY`, `CDR_R2_SECRET_KEY`, `CDR_R2_MEDIA_BUCKET`, `CDR_R2_PRIVATE_BUCKET`, `CDR_R2_PUBLIC_URL`, `CDR_BACKUP_KEY_BASE64`. Ver `ops/README.md`.

## 3. Puesta en marcha paso a paso

### 3.1 Supabase

1. Crear el proyecto (region cercana a Render; Render usa `ohio`, conviene `us-east`).
2. Project Settings > Database: copiar la cadena del **Session pooler** y reemplazar la contrasena. Esa es `DATABASE_URL`.
3. No hace falta crear tablas: el backend ejecuta `AutoMigrate` al arrancar.
4. Activar los respaldos del plan si el presupuesto lo permite; en cualquier caso el respaldo cifrado de GitHub (seccion 5) sigue funcionando.

### 3.2 Cloudflare R2

1. R2 > Create bucket: uno **publico** (p. ej. `casadelreyhue-media`) y uno **privado** (p. ej. `casadelreyhue-receipts-private`).
2. Bucket publico > Settings: conectar un dominio propio (recomendado, p. ej. `cdn.casadelreyhue.org`) o habilitar la URL `r2.dev`. Esa URL es `CF_R2_PUBLIC_URL`.
3. Bucket privado: **no** habilitar `r2.dev`, ni dominios, ni Workers publicos. Los comprobantes solo se leen a traves del backend, con sesion de administrador.
4. R2 > Manage API Tokens > Create: permiso Object Read & Write limitado a esos dos buckets. Guardar Access Key y Secret en Render.
5. Opcional: `go run ./cmd/prepare-production -credentials <archivo 0600>` comprueba la base y el bucket privado sin imprimir credenciales.

### 3.3 Brevo

1. Crear la cuenta y verificar el dominio o el remitente (Senders, domains & dedicated IPs).
2. Agregar en el DNS del dominio los registros SPF, DKIM y DMARC que indique Brevo; sin ellos los correos caen en spam.
3. SMTP y API > Claves API > Generar. Guardar en Render como `BREVO_API_KEY`, junto con `MAIL_FROM_EMAIL`.
4. Comprobar desde el panel: la seccion "Correos" (/admin/emails) muestra el estado de la cola y permite reintentar mensajes fallidos.

### 3.4 Render (backend)

1. New > Blueprint, apuntando al repositorio; Render lee `render.yaml` (servicio Docker con `rootDir: backend` y `healthCheckPath: /ready`).
2. Completar las variables marcadas `sync: false` (tabla de la seccion 2).
3. `autoDeployTrigger` esta en `checksPass`: Render despliega cada commit de `main` solo despues de que pasa el CI de GitHub. Si el servicio no quedo enlazado al Blueprint, el despliegue se lanza a mano (Manual Deploy > Deploy latest commit).
4. Verificar: `https://<servicio>.onrender.com/ready` debe responder 200.

### 3.5 Vercel (frontend)

1. Importar el repositorio con Root Directory `frontend`, framework Vite, Node 24.
2. Variables: `VITE_API_URL` y `VITE_API_TIMEOUT_MS` para Production y Preview.
3. `vercel.json` hace dos cosas:
   - Reescribe `/api/*` hacia el backend de Render. **Si cambia la URL de Render hay que cambiarla en los dos `vercel.json` y en `connect-src` de la CSP**, y tambien en `frontend/.env.production`.
   - Envia los encabezados de seguridad: CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
4. Dominio propio: Vercel > Domains. Despues, actualizar `CLIENT_URL` en Render. `https://casadelreyhue.org` ya esta permitido en CORS.

### 3.6 Primer administrador

El sistema no crea administradores por si solo (el seed solo corre contra una base local).

1. En el sitio publicado, registrarse con el correo institucional ("Registrate") y abrir el enlace de verificacion.
2. En Supabase > SQL Editor:

   ```sql
   UPDATE users SET role = 'admin', session_version = session_version + 1
   WHERE LOWER(email) = LOWER('correo@institucional');
   ```

3. Cerrar sesion y volver a entrar: el panel muestra el menu de administracion.
4. Los demas usuarios se crean o promueven desde Usuarios, sin SQL.

Conviene tener al menos dos administradores, para que perder un acceso no deje el sitio sin dueno.

## 4. Resumen semanal de peticiones

El backend envia los lunes a las 7:00 (America/Guatemala) un correo a administradores y lideres con las peticiones de la semana anterior completa. Lo programa una goroutine dentro del proceso.

**Problema:** en el plan gratuito, Render duerme el servicio tras ~15 minutos sin trafico. Si esta dormido a las 7:00, la goroutine no existe y el correo no sale. El boton "Enviar semana anterior" de Peticiones envia lo mismo que el envio automatico y siempre funciona como respaldo manual.

Alternativas, de menor a mayor esfuerzo:

| Opcion | Costo | Cambios de codigo | Fiabilidad |
| --- | --- | --- | --- |
| A. Envio manual cada lunes desde Peticiones ("Enviar semana anterior") | 0 | Ninguno | Depende de una persona |
| B. Mantener despierto el servicio el lunes temprano con un cron externo (p. ej. cron-job.org) que pida `/health` cada 10 minutos de 6:30 a 7:10 | 0 | Ninguno | Buena: al despertar, el proceso programa el envio de las 7:00 |
| C. Endpoint protegido con un secreto (`CRON_SECRET`) que dispare el envio, llamado por cron-job.org o por un `schedule` de GitHub Actions | 0 | Pequeno (endpoint + prueba) | Muy buena; necesita una marca para no enviar dos veces |
| D. Plan de pago de Render (instancia que no duerme) | Mensual; ver precio vigente en Render | Ninguno | La mejor; tambien quita la espera de ~1 min en la primera visita |

Recomendacion: B mientras se use el plan gratuito, D cuando haya presupuesto. La opcion C queda pendiente de aprobacion porque agrega un endpoint publico.

Nota: GitHub Actions puede retrasar los `schedule` varios minutos; por eso para B conviene un servicio de cron dedicado y una ventana de varios pings.

## 5. Respaldos

- **Diario, automatico:** `.github/workflows/recovery-backup.yml` a las 03:00 de Guatemala. Exporta la base con una cuenta de solo lectura y los archivos de R2, los cifra con una clave propia (AES-256-GCM, independiente de `JWT_SECRET`) y los sube al bucket privado bajo `backups/`. No publica nada como artifact.
- **Manual:** `python3 ops/recovery.py backup --active-only --storage`.
- **Ensayo de restauracion:** `python3 ops/recovery.py restore-check` (desde copias locales) o `remote-restore-check` (solo desde R2). Restauran en un PostgreSQL local desechable; nunca sobre produccion.
- **Clave de respaldo:** guardar una copia fuera de GitHub, en un lugar institucional. Sin ella los respaldos no se pueden descifrar.
- GitHub desactiva los `schedule` de repositorios publicos tras 60 dias sin actividad: revisar Actions una vez al mes.

Detalle completo en `ops/README.md`.

## 6. Actualizar y revertir

### Publicar una version

1. Abrir un PR hacia `main`. `validation.yml` corre `go vet`, `go test -race` con PostgreSQL, `npm run lint`, `npm run build` y las suites de Playwright.
2. Al fusionar, Vercel publica el frontend solo.
3. Render despliega el backend solo cuando el commit fusionado pasa el CI. Si no arranca, usar Manual Deploy > Deploy latest commit. Esperar a que `/ready` responda 200.
4. Revisar en el sitio: inicio, login, panel y una accion de escritura de prueba.

Si el cambio incluye columnas nuevas, `AutoMigrate` las crea al arrancar. Solo agrega; no borra columnas ni datos.

### Revertir

- **Frontend:** Vercel > Deployments > el despliegue anterior > Promote to Production. Es inmediato.
- **Backend:** Render > Events > el despliegue anterior > Rollback. Las columnas agregadas por la version nueva se quedan en la base; la version anterior las ignora.
- **Codigo:** `git revert <commit>` y PR, para que `main` vuelva a coincidir con lo publicado.
- **Datos:** solo como ultimo recurso, restaurar un respaldo en una base nueva (ver `ops/README.md`, "Para un incidente real"). Nunca sobrescribir la base activa sin una copia previa.

## 7. Lista de verificacion antes de produccion

- [ ] `ENV=production` en Render.
- [ ] `JWT_SECRET` aleatorio de 32 caracteres o mas, distinto del de pruebas.
- [ ] `DATABASE_URL` con el Session pooler; `DB_MAX_OPEN_CONNS=3`.
- [ ] `CLIENT_URL` con la URL final del frontend.
- [ ] Bucket privado de comprobantes sin `r2.dev`, sin dominio y distinto del publico.
- [ ] Token R2 limitado a los dos buckets.
- [ ] Remitente de Brevo verificado y registros SPF/DKIM/DMARC en el DNS.
- [ ] Rewrite `/api`, CSP `connect-src` y `frontend/.env.production` apuntan al backend correcto.
- [ ] `/ready` responde 200.
- [ ] Al menos dos administradores; las cuentas de prueba o del seed no existen en produccion.
- [ ] Correo de prueba recibido (registro o restablecer contrasena).
- [ ] Comprobante de prueba subido, visible para el admin y no accesible por URL publica.
- [ ] Ultima ejecucion de `recovery-backup.yml` correcta y clave de respaldo resguardada fuera de GitHub.
- [ ] Decidida la opcion para el resumen semanal (seccion 4).
- [ ] Workflow `validation.yml` en verde para el commit desplegado.
