# Entrega del sitio Casa del Rey

Documento de cierre para la iglesia Casa del Rey (Huehuetenango). No contiene contrasenas ni claves: esas se entregan por un canal privado (ver seccion 2).

## 1. Que se entrega

### Sistema

| Componente | Descripcion |
| --- | --- |
| Sitio publico | Inicio, Nosotros, Celulas, Voluntariado, Eventos (con inscripcion), Blog (con lectura en voz alta), Galeria, Oracion, Dar (donaciones y comprobantes), Conectate. |
| Panel de administracion | Blog, eventos e inscritos, comprobantes, donaciones, celulas y reportes, boletas, voluntarios y areas, galeria, anuncios, preguntas frecuentes, portada (hero) y fotos del sitio, configuracion bancaria, usuarios y roles, peticiones (lista semanal y correo), tarjetas de conexion, correos, actividad, soporte. |
| Panel de lider | Su celula, reportes, boletas, directorio, peticiones de la semana, voluntarios asignados. |
| Panel de voluntario | Reportes de servicio propios. |
| Respaldo diario | Copia cifrada de la base y de los archivos, todos los dias a las 03:00. |

### Codigo y documentos

| Elemento | Ubicacion |
| --- | --- |
| Codigo fuente | Repositorio GitHub `casadelrey` (frontend, backend, operaciones) |
| Manual de usuario | `MANUAL_USUARIO_CASADELREY.md` (breve, por rol) y su version en Word, `entrega/Manual_Usuario_Casa_del_Rey.docx`. Guia detallada pantalla por pantalla: `docs/MANUAL_DETALLADO.md` |
| Guia de despliegue | `DEPLOY.md` |
| Guia tecnica | `DOC_MAESTRO.md` |
| Auditoria final | `AUDITORIA_FINAL.md` |
| Respaldo y recuperacion | `ops/README.md` |

## 2. Accesos que debe recibir la iglesia

Cada acceso debe quedar **a nombre de una cuenta institucional** (correo de la iglesia), con verificacion en dos pasos activada, y al menos dos personas con acceso de administrador. Las contrasenas y claves se entregan en persona o por un gestor de contrasenas compartido, nunca por correo ni por chat.

| Servicio | Para que | Que se entrega |
| --- | --- | --- |
| GitHub | Codigo, pruebas automaticas, respaldo diario | Propiedad o rol de administrador del repositorio; secretos de Actions ya configurados |
| Vercel | Publica el frontend | Proyecto transferido o miembro con rol Owner |
| Render | Publica el backend | Servicio transferido o miembro con rol Admin; variables de entorno ya cargadas |
| Supabase | Base de datos | Proyecto transferido o miembro Owner |
| Cloudflare | Archivos (R2) y, si aplica, dominio | Cuenta o miembro Super Administrator; dos buckets (publico y privado) |
| Brevo | Envio de correos | Cuenta con el remitente verificado |
| Dominio (`casadelreyhue.org`) | Direccion del sitio | Acceso al registrador y al DNS |
| Panel del sitio | Uso diario | Cuenta de administrador para el pastor y para una segunda persona |
| Clave de respaldo | Descifrar los respaldos | Copia impresa o en un gestor de contrasenas, guardada fuera de GitHub |

Al terminar la transferencia: retirar los accesos del desarrollador que ya no correspondan, cambiar `JWT_SECRET` (cierra todas las sesiones) y rotar las claves de R2 y Brevo.

## 3. Lista de aceptacion

Marcar cada punto en el sitio publicado, con una cuenta real de cada rol.

### Sitio publico

- [ ] El inicio carga en un telefono y en una computadora; la primera visita del dia puede tardar hasta un minuto (servidor gratuito).
- [ ] Todos los enlaces del menu abren su pagina.
- [ ] Se puede enviar una peticion de oracion y llega el correo de confirmacion.
- [ ] Se puede inscribir a un evento y cancelar la inscripcion con el codigo.
- [ ] Se puede subir un comprobante de pago y aparece en el panel como pendiente.
- [ ] El blog abre un articulo y la lectura en voz alta funciona.

### Cuentas

- [ ] Registro, enlace de verificacion e inicio de sesion.
- [ ] "Olvide mi contrasena": llega el correo, el enlace funciona una sola vez.
- [ ] Cambiar el correo desde el perfil: llega el enlace al correo nuevo y, al abrirlo, se puede entrar con el nuevo.

### Administrador

- [ ] Crear, editar y publicar una entrada del blog con foto.
- [ ] Crear un evento y ver la lista de sus inscritos.
- [ ] Verificar y revertir un comprobante; el archivo solo se ve desde el panel.
- [ ] Cambiar la portada y una foto del sitio.
- [ ] Editar los datos bancarios y verlos en la pagina Dar.
- [ ] Crear un usuario lider y asignarle una celula.
- [ ] Imprimir la lista semanal de peticiones y enviarla por correo.
- [ ] Revisar la seccion Correos sin mensajes fallidos.

### Lider

- [ ] Ve solo su celula y sus reportes.
- [ ] Envia un reporte de celula y el administrador lo aprueba.
- [ ] Registra una boleta de invitado.
- [ ] La lista semanal de peticiones no muestra correos ni telefonos.

### Operacion

- [ ] La ultima ejecucion del respaldo diario en GitHub Actions esta en verde.
- [ ] Se hizo al menos un ensayo de restauracion (`ops/README.md`).
- [ ] Se eligio como enviar el resumen semanal de los lunes (`DEPLOY.md`, seccion 4).
- [ ] Se revisaron y decidieron los pendientes P1 a P4 de `AUDITORIA_FINAL.md`.

## 4. Garantia y soporte

Los terminos concretos (duracion, horario, costos) se acuerdan con el propietario; esta seccion describe el alcance tecnico propuesto.

**Garantia.** Durante el periodo acordado desde la aceptacion se corrigen sin costo los errores en funciones entregadas y documentadas en el manual: algo que funcionaba segun la lista de aceptacion y deja de hacerlo sin que se haya cambiado el codigo ni la configuracion.

**No cubre:**

- Cambios de diseno, textos o funciones nuevas.
- Fallas de servicios externos (Render, Vercel, Supabase, Cloudflare, Brevo) o cambios en sus planes y precios.
- Problemas causados por cambios de codigo o de configuracion hechos por terceros.
- La perdida de datos si no se resguardo la clave de respaldo.

**Como pedir soporte.**

1. Usar la seccion Soporte del panel: crear un ticket con lo que paso, la pagina, la hora aproximada y una captura de pantalla.
2. Para algo urgente (sitio caido, datos expuestos), ademas avisar por el canal directo acordado.

**Tiempos de respuesta sugeridos:** urgente (sitio caido o datos expuestos) el mismo dia; error que impide usar una funcion, 2 dias habiles; consultas y mejoras, a convenir.

**Mantenimiento recomendado despues de la garantia:**

- Mensual: revisar GitHub Actions (pruebas y respaldo) y la seccion Correos.
- Trimestral: actualizar dependencias (`npm audit`, `govulncheck`) y ensayar una restauracion.
- Anual: renovar el dominio y revisar los planes de los servicios.
