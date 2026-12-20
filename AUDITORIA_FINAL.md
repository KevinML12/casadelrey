# Auditoria final de entrega - Casa del Rey

Fecha: diciembre de 2026. Rama: `auditoria-entrega-final`, creada desde `origin/main` (`e0bb59b`).

Alcance: puesta en marcha local, ejecucion de todo lo que corre el CI, revision de dependencias, revision manual de cada handler del backend (roles, acceso a datos ajenos, validacion, archivos, comprobantes privados, limites de trafico, CORS, CSP, errores y logs), rendimiento del frontend, configuracion de despliegue y documentacion.

No se toco ningun servicio en produccion (Render, Vercel, Supabase, R2, Brevo). Todas las pruebas corrieron contra una base PostgreSQL local.

## 1. Resumen

| Severidad | Encontrados | Corregidos | Pendientes |
| --- | --- | --- | --- |
| Alta | 4 | 4 | 0 |
| Media | 10 | 8 | 2 (decisiones de producto) |
| Baja | 13 | 5 | 8 |

Estado: sin vulnerabilidades conocidas en dependencias (npm y Go), 0 avisos de ESLint, todas las pruebas del CI en verde (ver seccion 5).

## 2. Hallazgos corregidos

### Alta

| # | Hallazgo | Correccion | Commit |
| --- | --- | --- | --- |
| A1 | **Cambiar el correo del perfil sin verificarlo.** `PUT /profile` aplicaba el correo nuevo al instante. Como `/volunteer/me` y el directorio de lideres se enlazan por correo, cualquiera podia escribir el correo de otra persona y leer su solicitud de voluntariado (telefono, mensaje) o apropiarse de una ficha del directorio. | El correo queda pendiente hasta abrir un enlace enviado a la direccion nueva (24 h, token con hash). Al confirmarse se cierran las sesiones. | `34e1230` |
| A2 | **13 vulnerabilidades en la libreria estandar de Go y dependencias** (govulncheck), entre ellas en `net/http`, `crypto/x509` y `x/net`. | Go 1.26.10 -> 1.26.12 (go.mod, Dockerfile, CI), Echo 4.15.3 -> 4.16.6, `x/net` 0.62 -> 0.65 y relacionadas. | `0a21343` |
| A3 | **Tokens de restablecer contrasena y de verificacion guardados en claro.** Quien leyera la base (respaldo, consola) podia tomar cualquier cuenta con un reset pendiente. | Se guardan como SHA-256; un solo uso con actualizacion atomica. Los tokens antiguos en claro siguen sirviendo una vez durante la transicion. | `4cec853` |
| A4 | **La clave de Google TTS viajaba en la URL** y los errores devolvian el detalle de la respuesta de Google al navegador; la peticion no tenia tiempo limite ni limite de cuerpo. | Clave en el encabezado `X-Goog-Api-Key`, errores genericos, cliente HTTP con 20 s, cuerpo maximo 64 KB, limitador propio. | `7eae539` |

### Media

| # | Hallazgo | Correccion | Commit |
| --- | --- | --- | --- |
| M1 | Un lider podia enviar reportes a nombre de otra celula (codigo y nombre salian del formulario) y con cifras negativas, alterando las estadisticas. | La celula sale de la asignacion en la base; cifras negativas o desproporcionadas se rechazan. | `4d1a285` |
| M2 | La lista semanal de peticiones devolvia correo y telefono de quien pidio oracion a todos los lideres. | Solo el administrador los ve. | `47373e5` |
| M3 | Cualquier lider podia disparar en bucle el correo semanal a todos los admins y lideres. | `SubmissionRateLimit` en el envio manual. | `47373e5` |
| M4 | El logger de GORM escribia en los logs de Render las consultas lentas o fallidas con los valores: nombres, correos, telefonos, texto de peticiones. Varios handlers tambien registraban nombre y correo. | `ParameterizedQueries`; los handlers registran solo IDs. | `3a99a0b` |
| M5 | CORS aceptaba `localhost:5173` y `:3000` tambien en produccion. | Solo fuera de produccion. | `a1de47d` |
| M6 | Correos con mayusculas distintas se trataban como cuentas distintas (registro duplicado, login fallido, reset que no encontraba la cuenta). | `LOWER(email)` en todas las busquedas y normalizacion al guardar, incluida la cuenta creada desde un voluntario. | `6428282` |
| M7 | El resumen semanal usaba la zona del servidor (UTC) y, al enviarse el lunes a las 7:00, solo incluia las peticiones de esas 7 horas. | Zona `America/Guatemala` y semana anterior completa. Alternativas al programador en `DEPLOY.md`, seccion 4. | `e85705a` |
| M8 | Sin encabezados de seguridad en el backend; el frontend sin HSTS ni Permissions-Policy. | `SecureWithConfig` en Echo; HSTS y Permissions-Policy en ambos `vercel.json`. | `1ba3c7f`, `09471e0` |

### Baja

| # | Hallazgo | Correccion | Commit |
| --- | --- | --- | --- |
| B1 | Una boleta de un lider podia enlazarse a reportes de otro lider. | Se comprueba la propiedad del reporte. | `dea8a77` |
| B2 | `JWT_SECRET` corto aceptado sin aviso. | Advertencia al arrancar si tiene menos de 32 caracteres (no detiene el servicio para no tumbar un despliegue existente). | `a1de47d` |
| B3 | Dependencias npm con avisos (`dompurify`, `cross-spawn`). | `npm audit fix`; 0 vulnerabilidades. | `0a21343` |
| B4 | `node_modules` (5.356 archivos) y `package-lock.json` de la raiz versionados; `backend/casadelrey.db` versionado. | Fuera del indice; `.gitignore` actualizado. | `6a8aa6e`, `601701f` |
| B5 | Configuracion y documentos de servicios retirados (Fly, Dokploy, Supabase Auth) que podian llevar a desplegar en el lugar equivocado; `backend/.env.example` incluia la URL de un proyecto Supabase real. | Eliminados o reescritos. | `ba060ea` |

### Rendimiento y mantenimiento

- **Imagenes:** 46 fotos reescaladas a 2400 px de lado mayor, JPEG calidad 82 progresivo, sin metadatos, mismos nombres. **185,4 MB -> 12,6 MB (-93 %)**; `frontend/public` paso de 203 MB a 30 MB. Detalle por archivo en `docs/auditoria-2026-12/imagenes.csv`; script en `docs/auditoria-2026-12/resize_images.py`. Commit `02ae62b`.
- **Bundle inicial:** 384 KB -> 220 KB (gzip 116 -> 66 KB). El editor del blog (403 KB) y la grafica del panel (348 KB) se cargan al usarse; las paginas publicas se precargan en segundo plano. Commit `63a1cd7`.
- **ESLint:** 10 avisos -> 0 (contexto de autenticacion separado del provider, dependencias de hooks, contexto sin uso eliminado). Commit `7f314bd`.
- **Pruebas:** portables a Windows; ya no sobrescriben capturas versionadas en `docs/`. Commits `c78987e`, `1925894`.

## 3. Pendientes

### Decisiones del propietario (no se cambiaron)

| # | Tema | Situacion | Opciones |
| --- | --- | --- | --- |
| P1 | **Tokens en localStorage** | Evaluado en `DOC_MAESTRO.md` 4.1. Riesgo medio-bajo gracias a la CSP estricta y al access token de 15 min. | Mantener, o mover el refresh token a cookie `HttpOnly` (cambio en backend y frontend). |
| P2 | **Direccion de las celulas publica** | `GET /cells` y la pagina Celulas muestran la direccion y el enlace de mapa ("Se reunen en: ..."). El propio modelo indica que solo la zona deberia ser publica. Son casas particulares. | Mostrar solo la zona y dar la direccion por WhatsApp o al registrarse; o mantenerla si los anfitriones lo autorizan. |
| P3 | **Inscritos de eventos visibles para todo lider** | `/leader/events/:id/rsvps` deja a cualquier lider ver nombre y contacto de los inscritos de cualquier evento. | Mantener (los lideres coordinan eventos), o limitarlo a eventos asignados. |
| P4 | **Resumen semanal en Render gratis** | El proceso puede estar dormido el lunes a las 7:00. | `DEPLOY.md` seccion 4: cron externo sin codigo (recomendado), endpoint protegido por secreto (requiere aprobacion) o plan de pago. |

### Mejoras recomendadas (riesgo bajo)

| # | Tema | Detalle |
| --- | --- | --- |
| P5 | Bloqueo por cuenta en el login | Hoy el limite es por IP (1/s, rafaga 5). Un atacante con muchas IP puede probar contrasenas contra una cuenta. Sugerido: contador de intentos por cuenta con espera creciente. |
| P6 | Capacidad de eventos con RSVP pendientes | Inscripciones pendientes de pago ocupan cupo (hasta 100 personas cada una) sin pagar. Sugerido: vencimiento de pendientes o no contarlas hasta verificar. |
| P7 | Enumeracion por RSVP | Inscribirse dos veces con el mismo correo responde "Ya existe un registro con este correo", lo que confirma que esa persona asistira. |
| P8 | Limite global de subida de comprobantes | El tope agregado es alto (1 GB); con limites por IP es dificil de abusar, pero conviene bajarlo o hacerlo por dia. |
| P9 | Referencias de comprobante | Se aceptan referencias que no existen en el registro de subidas; `Donation.ReceiptURL` no queda reservado para un solo pago. |
| P10 | Longitudes maximas | Faltan limites en algunos campos (`PayerPhone`, `PaymentReference` y similares); hoy los corta la base con error 500 en vez de un 400 claro. |
| P11 | Cuentas creadas por lideres | Un lider crea cuentas de miembro con una contrasena que el escoge. Sugerido: enviar un enlace para que la persona la defina. |
| P12 | IP real detras de Render | `ConfigureClientIP` confia en `X-Forwarded-For` solo desde rangos internos; no se pudo verificar en Render sin tocar produccion. Comprobar en el log que las IP registradas son las de los visitantes y no la del balanceador. |

Ninguno de estos pendientes permite tomar una cuenta ajena ni leer comprobantes.

### Fuera del alcance de esta rama

- El backend antiguo de Fly tiene sus maquinas detenidas, pero su retiro definitivo depende de la cuenta del titular (ver `ops/README.md`).
- Documentos historicos de `docs/` (auditorias y entregas anteriores) mencionan servicios retirados; se conservan como historial.

## 4. Lo que se reviso y esta bien

- Middleware JWT: exige HMAC, valida expiracion y compara `session_version` y rol con la base en cada peticion; un cambio de rol invalida el token anterior.
- Comprobantes: bucket privado, nombres aleatorios, tipo real del archivo, lectura solo por el backend con sesion de admin; produccion no arranca sin bucket privado separado.
- Refresh token: guardado como hash, rotado en cada uso, actualizacion atomica.
- Ambos `vercel.json` identicos; rewrite `/api`, CSP `connect-src` y `frontend/.env.production` apuntan al mismo backend.
- `render.yaml`: health check en `/ready`; el backend se despliega solo cuando el commit de `main` pasa el CI (`autoDeployTrigger: checksPass`).
- Dockerfile: imagen fijada, usuario sin privilegios, `tzdata` incluido.
- Seed: se niega a correr contra hosts no locales.
- Respaldo diario cifrado con cuenta de solo lectura y ensayos de restauracion documentados.

## 5. Evidencia

Todas las ejecuciones en la maquina del auditor (Windows 11, Docker Desktop), con PostgreSQL 18 local.

| Comprobacion | Resultado |
| --- | --- |
| `go vet ./...` | Sin hallazgos |
| `go test ./...` (nativo) | Todos los paquetes OK |
| `go test -race ./...` con `CDR_TEST_POSTGRES_DSN` (contenedor Linux) | Todos los paquetes OK |
| `govulncheck` (modo binario) | No vulnerabilities found (antes: 13) |
| `npm audit` | 0 vulnerabilities |
| `npm run lint` | 0 errores, 0 avisos (antes: 10 avisos) |
| `npm run build` | OK; `index` 220 KB (gzip 66 KB) |
| Playwright, suites de `validation.yml` | Ver resultado final en la descripcion del PR |
| Arranque local | `/health` 200, `/ready` 200; sitio publico con 8 llamadas al API en 200; login de administrador y panel con datos del seed |

Pruebas nuevas de regresion (backend/routes y handlers):

- `TestAccountEmailsAreNormalized`
- `TestResetTokenIsHashedAtRestAndSingleUse`, `TestLegacyPlaintextResetTokenStillWorksOnce`, `TestVerificationTokenIsHashedAtRest`
- `TestEmailChangeRequiresConfirmationFromNewAddress`, `TestEmailChangeToTakenAddressIsRejected`
- `TestWeeklyPetitionsHideContactFromLeaders`
- `TestLeaderCellReportUsesOwnCell`, `TestLeaderWithLegacyCodeCannotReportAnotherCell`
- `TestLeaderBoletaCannotLinkAnotherLeadersReport`
- `TestCORSOriginsExcludeLocalhostInProduction`
- Pruebas de zona horaria y semana del resumen (`digest_schedule_test.go`, `church_time_test.go`)
- Pruebas de la clave de TTS (`tts_key_test.go`)
