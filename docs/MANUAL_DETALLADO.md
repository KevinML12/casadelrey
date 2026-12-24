# Guía detallada — Sitio web de la Iglesia Casa del Rey

> El manual para el día a día es el breve: `MANUAL_USUARIO_CASADELREY.md` y su versión en Word, `entrega/Manual_Usuario_Casa_del_Rey.docx`. Esta guía recorre cada pantalla y se conserva como referencia. Una revisión contra el código del 22 de diciembre de 2026 encontró pasos desactualizados en Células, Voluntariado, Galería, Blog, Eventos, Portada, Comprobantes y Líderes; ante la duda, vale el manual breve.

Iglesia Casa del Rey — Huehuetenango, Guatemala
Versión del manual: diciembre de 2026

Este manual explica, paso a paso, cómo usar el sitio web de la iglesia. Está pensado para el pastor, la secretaría, los líderes de célula y los voluntarios. No necesita conocimientos de computación para seguirlo.

Los textos que aparecen entre comillas, por ejemplo "Nuevo evento", son los nombres exactos de los botones y títulos que verá en la pantalla.

---

## Índice

1. [Introducción](#1-introducción)
   - [1.1 ¿Qué es el sitio?](#11-qué-es-el-sitio)
   - [1.2 Cómo entrar al sitio](#12-cómo-entrar-al-sitio)
   - [1.3 Los roles: quién puede hacer qué](#13-los-roles-quién-puede-hacer-qué)
   - [1.4 Antes de empezar: tres cosas importantes](#14-antes-de-empezar-tres-cosas-importantes)
2. [Su cuenta: entrar, contraseña y perfil](#2-su-cuenta-entrar-contraseña-y-perfil)
   - [2.1 Iniciar sesión](#21-iniciar-sesión)
   - [2.2 Verificar su correo (cuentas nuevas)](#22-verificar-su-correo-cuentas-nuevas)
   - [2.3 Olvidé mi contraseña](#23-olvidé-mi-contraseña)
   - [2.4 Mi perfil: nombre, correo, contraseña y metas](#24-mi-perfil-nombre-correo-contraseña-y-metas)
   - [2.5 Cerrar sesión](#25-cerrar-sesión)
3. [Visitante (sin cuenta)](#3-visitante-sin-cuenta)
   - [3.1 Recorrer el sitio](#31-recorrer-el-sitio)
   - [3.2 Blog](#32-blog)
   - [3.3 Eventos: inscribirse y cancelar](#33-eventos-inscribirse-y-cancelar)
   - [3.4 Donaciones ("Dar")](#34-donaciones-dar)
   - [3.5 Comprobantes de pago: subir y corregir](#35-comprobantes-de-pago-subir-y-corregir)
   - [3.6 Células: encontrar un grupo](#36-células-encontrar-un-grupo)
   - [3.7 Conéctate](#37-conéctate)
   - [3.8 Voluntariado: inscribirse](#38-voluntariado-inscribirse)
   - [3.9 Galería, anuncios y preguntas frecuentes](#39-galería-anuncios-y-preguntas-frecuentes)
   - [3.10 Peticiones de oración](#310-peticiones-de-oración)
   - [3.11 Cómo obtener una cuenta](#311-cómo-obtener-una-cuenta)
4. [Voluntario](#4-voluntario)
5. [Líder de célula](#5-líder-de-célula)
6. [Administrador](#6-administrador)
   - [6.1 El menú del panel](#61-el-menú-del-panel)
   - [6.2 Resumen](#62-resumen)
   - [6.3 Sitio web: portada, fotos y configuración bancaria](#63-sitio-web-portada-fotos-y-configuración-bancaria)
   - [6.4 Contenido: blog, eventos, galería, redes, preguntas frecuentes y anuncios](#64-contenido-blog-eventos-galería-redes-preguntas-frecuentes-y-anuncios)
   - [6.5 Comunidad: células, usuarios, voluntarios, peticiones y reportes](#65-comunidad-células-usuarios-voluntarios-peticiones-y-reportes)
   - [6.6 Finanzas: comprobantes, donaciones y destinos](#66-finanzas-comprobantes-donaciones-y-destinos)
   - [6.7 Sistema: soporte, correos y actividad](#67-sistema-soporte-correos-y-actividad)
7. [Soporte: reportar un problema](#7-soporte-reportar-un-problema)
8. [Preguntas frecuentes](#8-preguntas-frecuentes)
9. [Solución de problemas](#9-solución-de-problemas)

---

## 1. Introducción

### 1.1 ¿Qué es el sitio?

El sitio web de Casa del Rey tiene dos partes:

- **La parte pública.** La ve cualquier persona, sin cuenta. Ahí están la información de la iglesia, el blog, los eventos, las células, el voluntariado, la galería, las donaciones y el formulario de oración.
- **Los paneles internos.** Solo entran las personas que tienen una cuenta. Cada persona ve un panel distinto según su rol (voluntario, líder o administrador).

Dirección del sitio: **https://casadelreyhue.vercel.app**

### 1.2 Cómo entrar al sitio

1. Abra el navegador de internet (Chrome, Safari, Edge u otro) en su computadora o teléfono.
2. Escriba la dirección del sitio y presione Entrar.
3. Para entrar a su cuenta, toque "Ingresar" en la parte de arriba (en el teléfono, primero toque "Menú").

Los pasos completos para iniciar sesión están en la sección [2.1](#21-iniciar-sesión).

### 1.3 Los roles: quién puede hacer qué

Cada cuenta tiene un **rol**. El rol decide qué menús ve la persona. Solo un administrador puede cambiar el rol de alguien.

| Rol | ¿Quién es? | ¿Qué puede hacer? |
|-----|------------|-------------------|
| **Visitante** | Cualquier persona, sin cuenta | Ver el sitio público; inscribirse a eventos; donar; subir comprobantes de pago; enviar peticiones de oración; inscribirse como voluntario; pedir que lo contacten para una célula. |
| **Voluntario** | Persona que sirve en un departamento y ya tiene cuenta | Todo lo del visitante, más su panel de voluntario: ver a su líder, enviar reportes de servicio y llevar sus metas personales. |
| **Líder** | Líder de célula | Todo lo del visitante, más el "Panel Líder": enviar reportes de **su propia** célula, registrar boletas de nuevos, dar seguimiento a las tarjetas "Conéctate" que le asignen, atender a los voluntarios asignados, crear cuentas de miembro, ver quién se inscribió a los eventos, editar los datos de su célula y su ficha, recibir el correo semanal de peticiones y pedir ayuda en "Soporte". |
| **Administrador** | Pastor, secretaría o encargados del sitio | Todo lo anterior, más el panel de "Administración": publicar contenido, administrar eventos, células, usuarios y roles, verificar comprobantes y donaciones, configurar las cuentas bancarias, ver todas las peticiones de oración y atender los casos de soporte. |

Existe además el rol **Miembro**. Es una cuenta básica: la persona puede iniciar sesión y llevar sus metas en "Mi perfil", pero no tiene panel. Es el rol que reciben las cuentas que crea un líder.

### 1.4 Antes de empezar: tres cosas importantes

1. **La primera carga del día puede tardar.** El sitio usa un servidor gratuito que "se duerme" cuando nadie lo usa por un rato. La primera vez que alguien entra, puede tardar hasta un minuto en responder. Espere sin cerrar la página. Después funciona con normalidad. Más detalles en [Solución de problemas](#9-solución-de-problemas).
2. **Revise la carpeta de spam.** Los correos del sitio (verificación, contraseña, comprobantes, códigos) a veces llegan a "Spam" o "Correo no deseado".
3. **El correo no distingue mayúsculas.** Puede escribir su correo como quiera: "Pastor@gmail.com" y "pastor@gmail.com" son la misma cuenta.

---

## 2. Su cuenta: entrar, contraseña y perfil

Esta sección aplica a cualquier persona que tenga cuenta (miembro, voluntario, líder o administrador).

### 2.1 Iniciar sesión

1. En la parte de arriba del sitio, toque "Ingresar".
2. Escriba su "Correo electrónico" y su "Contraseña".
3. Toque "Ingresar".
4. El sitio lo lleva a su lugar según su rol:
   - Administrador: al panel de "Administración".
   - Líder: al "Panel Líder".
   - Voluntario: a su panel de voluntario.
   - Miembro: a "Mi Perfil".

Si ya inició sesión, en la parte de arriba verá su nombre. Al tocarlo se abre un menú con "Panel Admin" (solo administradores), "Panel Líder" (líderes y administradores), "Mi perfil" y "Cerrar sesión".

### 2.2 Verificar su correo (cuentas nuevas)

Cuando un líder o administrador le crea una cuenta, el sitio le envía un correo con el asunto "Verifica tu correo — Casa del Rey".

1. Abra ese correo y toque el enlace.
2. Verá el mensaje "¡Correo verificado!".
3. Toque "Ir a iniciar sesión" y entre con su correo y la contraseña que le dieron.

Importante:
- No podrá iniciar sesión hasta verificar su correo. Si lo intenta, verá un aviso que le pide revisar su bandeja de entrada.
- El enlace de verificación vence en 24 horas. Si venció, pida ayuda al administrador.

### 2.3 Olvidé mi contraseña

1. En la pantalla de "Ingresar", toque "¿Olvidaste tu contraseña?".
2. Escriba su correo y toque "Enviar enlace".
3. Revise su correo (y la carpeta de spam). Llegará un mensaje con el asunto "Restablecer contraseña — Casa del Rey".
4. Toque el enlace. Se abre la pantalla "Nueva contraseña".
5. Escriba su nueva contraseña dos veces. Debe tener **al menos 10 caracteres**.
6. Toque "Guardar contraseña". Luego inicie sesión con la contraseña nueva.

Importante:
- **El enlace sirve una sola vez.** Si ya lo usó, o si pidió otro enlace después, el anterior deja de funcionar. Pida uno nuevo si lo necesita.
- El enlace vence en **1 hora**.
- Por seguridad, el sitio siempre dice "Correo enviado", aunque el correo no esté registrado. Si no le llega nada, revise que escribió bien su correo.
- Al cambiar la contraseña se cierran las sesiones abiertas en otros aparatos.

### 2.4 Mi perfil: nombre, correo, contraseña y metas

Dónde está:
- **Líderes:** menú "Perfil" del Panel Líder.
- **Administradores:** menú "Perfil" (en la sección "Sistema") del panel de Administración.
- **Miembros:** "Mi perfil" en el menú de su nombre. Ahí solo están las metas.
- **Voluntarios:** sus metas están en su panel de voluntario (ver [sección 4](#4-voluntario)).

La pantalla se llama "Mi Perfil" y muestra su nombre, correo y rol.

**Cambiar su nombre**
1. Toque "Editar perfil".
2. Cambie el "Nombre".
3. Toque "Guardar". Verá "Perfil actualizado".

**Cambiar su correo**

El cambio de correo **no es inmediato**. Así se protege su cuenta.

1. Toque "Editar perfil".
2. Escriba el correo nuevo en "Correo" y toque "Guardar".
3. El sitio le avisa que envió un enlace al correo nuevo. El asunto es "Confirma tu nuevo correo — Casa del Rey".
4. Abra su correo **nuevo** y toque el enlace. Tiene **24 horas** para hacerlo.
5. Verá el mensaje "Correo actualizado. Inicia sesión con tu nuevo correo."
6. El sitio cierra su sesión. Vuelva a entrar usando el **correo nuevo**.

Mientras no abra el enlace, su correo anterior sigue funcionando con normalidad. Si el enlace vence, repita los pasos. Si el correo nuevo ya lo usa otra persona, el sitio no permite el cambio.

**Cambiar su contraseña**
1. Toque "Cambiar contraseña".
2. Escriba su "Contraseña actual", la "Nueva contraseña" y "Confirmar nueva contraseña". Mínimo 10 caracteres.
3. Toque "Cambiar contraseña".
4. El sitio cierra su sesión. Entre de nuevo con la contraseña nueva.

Si no recuerda su contraseña actual, use "¿Olvidaste tu contraseña?" (sección [2.3](#23-olvidé-mi-contraseña)).

**Mis metas**

Las metas son una lista personal. Solo usted las ve.
1. En "Mis metas", escriba una meta en "Nueva meta…".
2. Toque "Agregar" (en "Mi perfil" de miembro, el botón es "+").
3. Para marcarla como cumplida, toque el círculo que está a la izquierda. Tóquelo otra vez para volverla a pendiente.
4. Para borrarla, toque "Eliminar" (o la "×").

### 2.5 Cerrar sesión

- En el sitio público: toque su nombre arriba y luego "Cerrar sesión".
- En el Panel Líder y en Administración: "Cerrar sesión" está al final del menú lateral.
- En el panel de voluntario: toque "Salir", arriba a la derecha.

Si usa una computadora compartida, cierre sesión siempre al terminar.

---

## 3. Visitante (sin cuenta)

Todo lo de esta sección lo puede hacer cualquier persona, sin iniciar sesión.

### 3.1 Recorrer el sitio

El menú de arriba tiene: "Inicio", "Nosotros", "Células", "Voluntariado", "Eventos", "Blog" y "Galería". A la derecha están "Dar" (donaciones) y "Conéctate". En el teléfono, toque "Menú" para verlo.

- **Inicio:** la portada, los anuncios vigentes, las categorías de células y las novedades.
- **Nosotros:** historia, misión, visión, pastores, dirección con mapa, podcast y redes sociales.

### 3.2 Blog

1. Toque "Blog" en el menú.
2. Toque una publicación para leerla completa.
3. Algunas publicaciones llevan a una red social (por ejemplo, Facebook) en lugar de tener texto propio.

### 3.3 Eventos: inscribirse y cancelar

**Ver los eventos**
1. Toque "Eventos". Verá los próximos eventos con fecha, hora, lugar, precio ("Gratis" o "Q... por persona") y cupos disponibles.
2. Al final de la página hay una sección de "Preguntas frecuentes".

**Inscribirse a un evento gratuito**
1. En el evento, toque "Confirmar".
2. Llene "Nombre", "Correo", "Teléfono", "Asistentes" (cuántas personas van) y, si quiere, "Notas".
3. Toque "Confirmar asistencia".
4. Verá "¡Registro confirmado!" y recibirá un correo con el asunto "Tu inscripción — Casa del Rey".

**Inscribirse a un evento con pago**
1. Primero haga el depósito en el banco. Los datos de la cuenta aparecen en la ventana de inscripción y en la página de comprobantes ("Ver datos para depositar").
2. En el evento, toque "Registrarme".
3. Llene sus datos y toque "Verificar y registrar".
4. Si todavía no ha enviado su comprobante, aparece "Comprobante requerido". Ahí mismo:
   - Revise el "Monto depositado (Q)". Ya viene calculado según el precio y el número de asistentes.
   - Escriba el "Banco" y el "Número de referencia / No. de boleta".
   - Toque "Seleccionar foto o PDF" y elija la foto o el PDF de su boleta (hasta 10 MB).
   - Toque "Enviar comprobante y registrar".
5. Verá "Registro recibido. Tu comprobante está pendiente de verificación." Su lugar queda reservado mientras el equipo revisa el depósito. Le avisarán por correo cuando lo aprueben.

Si aparece "Registro no disponible aún", el equipo todavía no ha publicado la cuenta bancaria. Use el enlace de WhatsApp que aparece ahí para coordinar.

Si aparece "Comprobante guardado. No se pudo completar el registro automáticamente.", toque "Completar registro". Su comprobante ya quedó guardado.

Si el evento muestra "Cupo lleno", ya no hay lugares.

**Cancelar su inscripción**
1. En la página de "Eventos", abra el evento y toque "¿Ya te registraste? Cancelar mi registro".
2. Escriba el "Correo con el que te registraste" y toque "Enviar código".
3. Revise su correo (y spam). Llega un mensaje con el asunto "Código para cancelar tu inscripción — Casa del Rey".
4. Escriba el código en "Código enviado a tu correo". El código vence en 15 minutos.
5. Toque "Cancelar mi registro". Verá "Tu registro fue cancelado." y le llegará un correo de confirmación.

### 3.4 Donaciones ("Dar")

1. Toque "Dar" en el menú.
2. Si quiere saber a dónde va cada aporte, toque "Conocer los destinos".
3. Siga los cuatro pasos y toque "Continuar" en cada uno:
   - **Monto:** elija Q50, Q100, Q250 o Q500, o escriba otro monto. El mínimo es Q10.
   - **Destino:** elija a qué se destina su ofrenda.
   - **Pago:** elija "Transferencia bancaria" (sube su boleta) o "En persona" (coordina la entrega con el equipo). Si elige transferencia, verá los datos de la cuenta y deberá subir la foto de su boleta ("Sube la foto de tu boleta").
   - **Confirmar:** escriba su nombre. Para transferencia, el correo es obligatorio, porque ahí le llega el resultado de la revisión.
4. Toque "Enviar donación y comprobante" (transferencia) o "Registrar donación" (en persona).
5. Verá "¡Gracias por sembrar!".
   - Transferencia: el pago queda pendiente hasta que el equipo revise el comprobante. Le avisarán por correo.
   - En persona: el aporte queda anotado como pendiente hasta que el equipo confirme que lo recibió.

### 3.5 Comprobantes de pago: subir y corregir

Un comprobante es la foto o el PDF de la boleta de depósito. El archivo es **privado**: solo lo ve el equipo autorizado.

**Subir un comprobante**

Normalmente lo sube dentro del evento (sección [3.3](#33-eventos-inscribirse-y-cancelar)) o en la donación (sección [3.4](#34-donaciones-dar)). Cuando el equipo le comparta el enlace de la página "Sube tu comprobante":
1. Si necesita los datos de la cuenta, toque "Ver datos para depositar".
2. Llene "Tus datos": "Nombre completo", "Teléfono" y "Correo electrónico".
3. Si es una donación, elija el "Destino de la donación".
4. En "Datos del depósito", escriba el "Monto depositado (Q)", el "Banco" y el "Número de referencia / No. de boleta".
5. Toque "Seleccionar foto o PDF". Se aceptan JPG, PNG, WebP, GIF o PDF de hasta 10 MB.
6. Toque "Enviar comprobante". Verá "Comprobante recibido" y una "Referencia de seguimiento". Guarde ese número.

Subir el archivo **no confirma el pago**. El equipo verifica el depósito antes de aprobarlo.

**Si su comprobante fue rechazado (corregirlo o reemplazarlo)**
1. Le llegará un correo con el asunto "Tu pago — Casa del Rey". Trae el motivo del rechazo y un enlace para corregir.
2. Toque el enlace. Se abre "Corrige tu comprobante." y se muestra el "Motivo de revisión".
3. Suba el archivo correcto con "Seleccionar foto o PDF". Si hace falta, corrija el banco y el número de referencia. El monto no se puede cambiar.
4. Toque "Enviar corrección". El comprobante vuelve a la fila de revisión.

El enlace de corrección vence en 7 días y sirve una sola vez. Si vence, comuníquese con la iglesia.

### 3.6 Células: encontrar un grupo

1. Toque "Células" en el menú.
2. Responda las dos preguntas: "¿A qué grupo perteneces?" y "¿En qué zona estás?".
3. El sitio le muestra las células que le quedan cerca, con día, hora, zona, líder y "Qué esperar".
4. Para que lo contacten, elija una célula y llene "Tu nombre" y "Teléfono o WhatsApp". El correo y "Cuéntanos algo de ti" son opcionales.
5. Toque "Confirmar y Enviar". Verá "¡Solicitud enviada!". El equipo de la iglesia lo pondrá en contacto con el líder.

Si todavía no hay células publicadas, toque "Déjanos tus datos".

### 3.7 Conéctate

Es para quienes visitan la iglesia por primera vez o regresan después de un tiempo.
1. Toque "Conéctate" (arriba a la derecha).
2. Llene "Nombre", "Teléfono" y "¿Qué te trae por aquí?". El "Correo" y "¿Cómo nos conociste?" son opcionales.
3. Toque "Enviar". Verá "Ya recibimos tus datos.".

### 3.8 Voluntariado: inscribirse

1. Toque "Voluntariado".
2. Puede responder un cuestionario corto para que el sitio le recomiende un departamento. También puede recorrer los departamentos uno por uno con "Anterior" y "Siguiente".
3. En el departamento que le interese, toque "Aplicar a ..." (con el nombre del departamento). Si no sabe cuál elegir, puede escoger "Sin preferencia — que me recomienden".
4. Llene "Nombre completo", "Correo electrónico", "Teléfono / WhatsApp" y, si quiere, un "Mensaje".
5. Revise y toque "Confirmar y Enviar". Verá "¡Inscripción recibida!".

Después, un administrador lo asigna a un líder. Cuando estén listos, el líder o el administrador le crea su cuenta de voluntario y usted recibe el correo de verificación (sección [2.2](#22-verificar-su-correo-cuentas-nuevas)).

### 3.9 Galería, anuncios y preguntas frecuentes

- **Galería:** toque "Galería" para ver las fotos por álbum. Avance con "Anterior" y "Siguiente".
- **Anuncios:** los anuncios vigentes aparecen en "Inicio". Se muestran los dos más recientes.
- **Preguntas frecuentes:** están al final de la página "Eventos".

### 3.10 Peticiones de oración

La página "Oración" está en la dirección **https://casadelreyhue.vercel.app/prayer**. Hoy no hay un botón en el menú que lleve a ella; comparta esa dirección con quien quiera enviar una petición.

1. Escriba su "Nombre", el "Asunto" y la "Petición" (al menos 10 caracteres).
2. Si quiere, toque "Datos opcionales" para dejar su "Correo electrónico" y una "Categoría".
3. Toque "Enviar petición". Verá "Petición recibida.".

La petición llega en privado al equipo de la iglesia. El correo de quien pide oración solo lo ve el administrador.

### 3.11 Cómo obtener una cuenta

No hay registro libre. La página "Regístrate" explica los tres pasos:
1. Hable con su líder de célula o con el equipo de la iglesia.
2. Un líder o un administrador crea su cuenta con su correo.
3. Verifique su correo (sección [2.2](#22-verificar-su-correo-cuentas-nuevas)) e inicie sesión.

Si quiere servir, use "Quiero servir como voluntario" (sección [3.8](#38-voluntariado-inscribirse)).

---

## 4. Voluntario

Al iniciar sesión, el voluntario entra a su panel. Arriba verá su nombre y el botón "Salir".

**Su panel muestra:**
- "Bienvenido," con su nombre y el departamento donde sirve.
- **"Tu líder":** el nombre y la foto de su líder asignado, con botones de "WhatsApp" y correo para contactarlo. Si todavía no tiene líder, verá "Aún no te asignan líder. El equipo se comunicará contigo pronto."

**Enviar un reporte de servicio**
1. Toque "Nuevo Reporte".
2. Llene el formulario "Reporte de Servicio (Voluntarios)":
   - "Nombre del Voluntario", "Área de Servicio" y "Fecha del Servicio" (obligatorios).
   - "Líder de Área" (opcional).
   - "Asistencia del Equipo (Opcional)". El número no puede ser negativo.
   - "Notas o Testimonios" y una "Foto (Opcional)" con "Subir foto".
3. Toque "Enviar Reporte". Verá "¡Reporte enviado!". La ventana no se cierra sola: toque "Cerrar" para volver a su panel, o "Enviar otro".
4. Sus reportes aparecen en "Reportes de servicio" con su estado: "Pendiente", "Aprobado" o "Rechazado". Toque "Actualizar reportes" para ver cambios.

Un administrador revisa y aprueba los reportes.

**Mis metas**
1. Toque "Nueva meta".
2. Escriba "¿Cuál es tu meta?". Si quiere, agregue una descripción y una fecha.
3. Toque "Guardar".
4. Toque el círculo para marcarla como completada. Toque "Eliminar" para borrarla.

**Nombre y contraseña.** El panel de voluntario no tiene opciones para cambiar el nombre ni el correo. Para cambiar la contraseña, use "¿Olvidaste tu contraseña?" (sección [2.3](#23-olvidé-mi-contraseña)). Para cambiar el nombre o el correo, pida ayuda al administrador.

**Volver al panel.** El menú de su nombre (en el sitio público) lleva a "Mi perfil", no al panel de voluntario. Para volver al panel, cierre sesión y vuelva a entrar, o use la dirección https://casadelreyhue.vercel.app/volunteer/dashboard.

---

## 5. Líder de célula

Al iniciar sesión, el líder entra al "Panel Líder". El menú lateral tiene: "Inicio", "Conéctate", "Células", "Nuevos", "Voluntarios", "Directorio", "Eventos", "Mi célula", "Mi ficha", "Soporte" y "Perfil". Al final están "Ver sitio web" y "Cerrar sesión". En el teléfono, toque "Menú" para abrirlo.

Un número rojo junto a un menú indica cuántos pendientes tiene.

### 5.1 Inicio

Muestra el resumen de sus reportes: cantidad de reportes, asistentes, conversiones, pendientes, aprobados y boletas. También muestra "Por célula" y "Últimos reportes".

### 5.2 Reportes de célula ("Células")

**Reglas importantes**
- Usted **solo puede enviar reportes de su propia célula**. El sitio toma los datos de su célula asignada. Si intenta reportar otra célula, verá "Solo puedes reportar tu propia célula."
- Las cifras **no pueden ser negativas**. Si escribe un número negativo o exagerado, verá "Revisa las cifras: no pueden ser negativas ni desproporcionadas."
- Usted solo ve sus propios reportes.

**Enviar un reporte**
1. Toque "Células" en el menú. Se abre "Reportes de Células".
2. Toque "Nuevo reporte".
3. Llene el formulario "Reporte de Célula":
   - **Identificación:** el "Tipo y código de célula" y el "Nombre de la célula" ya vienen puestos con los de la célula que le asignaron en "Células", y no se pueden cambiar. Escriba la "Fecha de la reunión" (obligatoria). Si dice "Todavía no tienes una célula asignada", puede enviar el reporte igual y pedir al administrador que se la asigne.
   - **Responsables:** el campo "Líder" ya trae su nombre. Escriba el "Pastor asignado".
   - **Anfitrión:** "Nombre del anfitrión", "Teléfono" y "Dirección".
   - **Tema:** "Tema de la reunión".
   - **Números:** "Total asistentes", "Convertidos", "Reconciliados" y "Ofrenda (Q)". El sitio suma solo los "Nuevos total".
   - **Notas** y "Foto de la reunión" (toque "Subir foto").
4. Toque "Enviar Reporte". Verá "¡Reporte enviado!" y "Pendiente de aprobación pastoral.". El formulario no se cierra solo: toque "Cerrar", o "Enviar otro" para cargar otra reunión.

**Ver sus reportes**
- Use los filtros "Todos", "Pendientes", "Aprobados" y "Rechazados".
- Toque "Ver más" en un reporte para ver todos sus datos.
- Se muestran 20 reportes por página; al final de la lista están los números de página.
- Un administrador aprueba o rechaza cada reporte.

### 5.3 Boletas de nuevos ("Nuevos")

Aquí registra a las personas nuevas que llegan a su célula (boletas de invitados).

1. Toque "Nuevos". Se abre "Boletas de Nuevos".
2. Toque "Nueva boleta".
3. Llene:
   - "Fecha" y "Categoría": "Convertido", "Reconciliado" o "Nuevo".
   - "Quien invitó": nombre y teléfono.
   - "Invitado": nombre (obligatorio), teléfono y dirección.
   - "Notas".
4. Toque "Guardar boleta". Verá "Boleta registrada".

Use los filtros "Todas", "Convertido", "Reconciliado" y "Nuevo" para buscar. Usted solo ve las boletas que registró. Solo un administrador puede eliminar boletas.

**Crear una cuenta para un miembro nuevo**
1. En "Nuevos", toque "Crear cuenta".
2. Escriba el "Nombre completo", el "Correo de la persona" y una "Contraseña inicial" (mínimo 10 caracteres).
3. Toque "Crear cuenta".
4. La persona recibe un correo para verificar su cuenta. Compártale la contraseña por un medio seguro (en persona o por mensaje privado).

Los líderes solo pueden crear cuentas de **miembro**. Los otros roles los asigna un administrador.

### 5.4 Conéctate

Aquí aparecen las personas que llenaron "Conéctate" o pidieron una célula y que el administrador **le asignó a usted**.

1. Toque "Conéctate".
2. Revise los datos de la persona y comuníquese con ella.
3. Para avanzar en el seguimiento, toque "Marcar como contactado" y, más adelante, "Marcar como integrado".
4. Use los filtros "Todas", "Nuevo", "Contactado" e "Integrado".

### 5.5 Voluntarios

1. Toque "Voluntarios". Se abre "Voluntarios asignados", con los voluntarios que el administrador le asignó.
2. Coordine con cada uno (teléfono, área y mensaje).
3. Cuando el voluntario esté listo para tener acceso, toque "Crear usuario".
4. Escriba una "Contraseña temporal" (mínimo 10 caracteres) y toque "Crear usuario".
5. El voluntario recibe un correo para verificar su cuenta. Compártale la contraseña temporal en privado.

### 5.6 Directorio y Eventos

- **Directorio:** muestra "Tu célula asignada": la que el administrador le asignó en "Células", con su nombre, código, tipo y número de miembros. Si dice "Sin células asignadas", pida al administrador que lo elija como líder de su célula.
- **Eventos:** muestra los eventos y, al tocar uno, quién se inscribió (20 por página). Usted solo puede consultar; crear o editar eventos lo hace un administrador.

### 5.7 Mi célula

Aquí edita la información pública de su célula, la que ven los visitantes en la página "Células".
1. Toque "Mi célula".
2. Edite "Día de reunión", "Hora", "Descripción de la célula" y "¿Qué esperar en una reunión?".
3. Toque "Guardar cambios". Los cambios se publican al instante.

Si ve "Todavía no tienes una célula asignada", pida al administrador que lo asigne como líder de su célula (sección [6.5](#65-comunidad-células-usuarios-voluntarios-peticiones-y-reportes)).

### 5.8 Mi ficha

Es su ficha en el directorio de líderes. La ven los voluntarios que le asignan, en "Tu líder" de su panel; la página pública de "Células" muestra solo su nombre.
1. Toque "Mi ficha". Se abre "Mi ficha de directorio".
2. Para poner o reemplazar su foto, toque "Subir foto" o "Cambiar foto".
3. Edite "Nombre", "Área / célula", "WhatsApp (con 502)" y "Correo de contacto".
4. La "Dirección" es privada: nunca se muestra en el sitio público.
5. Toque "Guardar cambios".

Si su ficha dice "Pendiente de revisión por un admin", un administrador debe hacerla visible.

### 5.9 Peticiones de oración (correo semanal)

Cada **lunes a las 7:00 de la mañana** (hora de Guatemala), los líderes y administradores reciben un correo con el asunto "Peticiones de la semana — Casa del Rey". El correo resume las peticiones de la **semana anterior completa** (de lunes a domingo).

- El correo trae el nombre, el asunto y el mensaje de cada petición.
- **No incluye el correo ni el teléfono** de quien pidió oración. Esos datos solo los ve el administrador.
- Si el lunes no le llega el correo, revise spam y avise al administrador. Él puede enviarlo a mano (sección [6.5](#65-comunidad-células-usuarios-voluntarios-peticiones-y-reportes)).

### 5.10 Soporte y Perfil

- **Soporte:** para reportar un problema del sitio. Vea la [sección 7](#7-soporte-reportar-un-problema).
- **Perfil:** para cambiar su nombre, correo o contraseña y llevar sus metas. Vea la sección [2.4](#24-mi-perfil-nombre-correo-contraseña-y-metas).

---

## 6. Administrador

Al iniciar sesión, el administrador entra al panel de "Administración". El administrador también puede abrir el "Panel Líder" desde el menú de su nombre.

### 6.1 El menú del panel

El menú lateral está ordenado por secciones. Toque el nombre de una sección para abrirla o cerrarla. También puede escribir en "Buscar sección…" para encontrar un menú rápido. En el teléfono, toque "Menú".

| Sección | Menús |
|---------|-------|
| (arriba) | "Resumen" |
| Sitio web | "Portada", "Fotos del sitio", "Configuración" |
| Contenido | "Blog", "Eventos", "Galería", "Redes", "Preguntas frecuentes", "Anuncios" |
| Comunidad | "Células", "Categorías de células", "Líderes", "Usuarios", "Voluntarios", "Departamentos", "Conéctate", "Peticiones", "Reportes de célula", "Nuevos" |
| Finanzas | "Comprobantes", "Donaciones", "Destinos de donación" |
| Sistema | "Soporte", "Correos", "Actividad", "Perfil" |

Los números rojos indican pendientes (comprobantes por revisar, reportes, peticiones sin leer, voluntarios, tarjetas "Conéctate" y casos de soporte). Arriba a la derecha, "Ver sitio" abre el sitio público en otra pestaña. "Cerrar sesión" está al final del menú.

### 6.2 Resumen

Muestra los totales de la iglesia (usuarios, donaciones recibidas, total recibido, peticiones), la lista "Por atender" con los pendientes, accesos rápidos en "Administrar contenido" y las "Últimas donaciones recibidas". En "Más actividad y tendencia" están las cifras de células (convertidos, reconciliados, ofrenda acumulada).

### 6.3 Sitio web: portada, fotos y configuración bancaria

**Portada (hero)**

Es la imagen grande y los textos que se ven al abrir el sitio. La pantalla se llama "Hero del sitio".
1. Toque "Portada" y luego "Nuevo hero" (o "Crear el primer hero").
2. Llene los "Textos": "Label superior", "Título línea 1" (obligatorio), "Título línea 2", "Versículo", "Subtítulo" y "Horario / contexto".
3. En "Botón", escriba el "Texto" y la "URL" (la página a la que lleva).
4. En "Imagen de fondo", toque "Subir foto del hero". Puede ajustar el "Color del overlay" (oscurecido sobre la foto).
5. Revise la "Vista previa" y toque "Crear hero" (o "Guardar cambios").
6. Para que se vea en el sitio, toque "Activar". El que está publicado dice "Activo en sitio".
7. Para cambiar la foto de una portada existente, toque "Editar", suba otra foto y guarde. "Eliminar" la borra.

**Fotos del sitio**

Son los fondos de cada página pública y las fotos de las categorías de células.
1. Toque "Fotos del sitio".
2. Busque la foto que quiere reemplazar. Si dice "Usando la imagen por defecto del sitio", todavía no se ha subido una propia.
3. Toque "Cambiar foto" y elija la imagen. Verá "Foto actualizada".

Use fotos panorámicas o grupales de la congregación. Evite retratos y primeros planos.

**Configuración (incluye las cuentas para depósitos)**

1. Toque "Configuración". Arriba hay cuatro botones: "Soporte", "Información de la iglesia", "Depósitos y contacto" y "Fondos".
2. Cada campo se guarda por separado: cambie el texto y toque el botón "Guardar" de ese campo.

**Configuración bancaria (cuentas para depósitos):**
1. Toque "Depósitos y contacto".
2. Llene "Banco", "Número de cuenta", "Tipo de cuenta" y "A nombre de". Guarde cada uno.
3. Llene "WhatsApp de contacto (con 502)", por ejemplo 502 seguido de los 8 dígitos.
4. Revise el cuadro de estado:
   - "Datos bancarios completos y guardados": el sitio ya muestra la cuenta al público. Confirme con la iglesia que los datos son los oficiales.
   - "Depósitos por contacto": falta algún dato. Mientras tanto, el sitio invita a coordinar el depósito por WhatsApp, y **los eventos con pago no aceptan inscripciones** ("Registro no disponible aún").

Las otras pestañas:
- "Información de la iglesia": textos de la página "Nosotros" (misión, visión, pastores, dirección, mapa, podcast).
- "Soporte": el texto de indicaciones que ve quien abre un caso de soporte.
- "Fondos": imágenes de fondo de los paneles y páginas. Use "Subir otro fondo" y luego "Guardar".
- Los perfiles de redes sociales se editan en "Redes" (botón "Editar textos y perfiles de redes").

### 6.4 Contenido: blog, eventos, galería, redes, preguntas frecuentes y anuncios

**Blog**
1. Toque "Blog" y luego "Nuevo post".
2. Escriba el "Título" (obligatorio). El "Slug" (la parte final de la dirección) se llena solo.
3. Si quiere, agregue una imagen de "Portada" con "Subir", un "Extracto (resumen visible en la lista)" y un "Enlace a red social".
4. Escriba el "Contenido" con la barra de herramientas (negrita, cursiva, títulos, listas, enlaces, citas). Use "Insertar imagen" para poner fotos y "Preview" para ver cómo queda.
5. Marque "Publicar inmediatamente" si quiere que se vea ya. Si no lo marca, queda como "Borrador".
6. Toque "Guardar".
7. Para cambiar o borrar una publicación, use "Editar" o "Eliminar" en la lista. Al eliminar, el sitio pide confirmación y la publicación se borra para siempre.

**Eventos**
1. Toque "Eventos" y luego "Nuevo evento".
2. Llene "Título" y "Fecha" (obligatorios), "Hora", "Ubicación", "Cupo máximo" (vacío o 0 = sin límite) y "Descripción". Puede subir una "Foto de portada".
3. Si el evento cobra, marque "Este evento requiere pago" y llene:
   - "Precio (Q)" por persona.
   - "Fecha límite de pago".
   - "Reserva de cupo (horas)": cuánto tiempo se guarda el lugar mientras el pago está pendiente. Si se rechaza el pago, el lugar se libera.
4. Toque "Guardar evento".
5. Toque un evento de la lista para ver las inscripciones (20 por página): nombre, correo, teléfono, número de personas y estado del pago ("Pago pendiente · reserva temporal", "Pago verificado", "Pago rechazado · cupo liberado", "Registro confirmado").
6. Para quitar una inscripción, toque "Cancelar" junto a la persona y confirme.
7. "Editar" y "Ocultar" están en cada evento. "Ocultar" lo quita del sitio sin borrarlo ni perder sus inscripciones: queda en la lista marcado como "Oculto" y vuelve al sitio con "Mostrar".

Los eventos con pago necesitan los datos bancarios completos en "Configuración".

**Galería**
- **Varias fotos a la vez:** en "Subir fotografías a un álbum", elija o escriba el "Álbum", seleccione hasta 20 fotos y toque "Subir y publicar".
- **Una foto:** toque "Agregar foto", elija el "Álbum", toque "Subir fotografía", agregue "Título" y "Descripción", y toque "Agregar foto".
- **Reemplazar o cambiar una foto:** toque "Editar" sobre la foto, suba otra y toque "Guardar cambios".
- "Ocultar" la quita del sitio sin borrarla; "Mostrar" la vuelve a publicar; "Eliminar" la borra.

**Redes**

Se llama "Redes de la iglesia". Aquí se editan los enlaces a los perfiles (Instagram, Facebook, TikTok, X y YouTube) que aparecen en "Inicio", "Nosotros" y el pie de página.
1. En "Presentación", escriba el "Título del apartado" y el "Texto de presentación". Toque "Guardar presentación".
2. En cada red, pegue el "Enlace del perfil" y una descripción opcional. Toque "Guardar" (por ejemplo, "Guardar Instagram").
3. Deje el enlace vacío para ocultar esa red.
4. "Abrir perfil" le permite comprobar que el enlace funciona.

**Preguntas frecuentes**

Aparecen al final de la página "Eventos".
1. Toque "Preguntas frecuentes" y luego "Nueva FAQ".
2. Escriba la "Pregunta", la "Respuesta" y el "Orden de aparición". Deje marcada "Activa".
3. Toque "Agregar FAQ".
4. Use "Ocultar", "Mostrar" o "Eliminar" según necesite.

**Anuncios**

Aparecen en "Inicio" (se muestran los dos más recientes).
1. Toque "Anuncios" y luego "Nuevo anuncio".
2. Escriba el "Título" y el "Contenido".
3. En "Visible para", elija "Todos", "Miembros", "Líderes" o "Admins". Los anuncios para "Todos" y "Miembros" los ve cualquier visitante; los de "Líderes" solo los ven líderes y administradores con sesión iniciada.
4. Deje marcado "Activo" y, si corresponde, "Publicar ahora".
5. Toque "Crear anuncio".

### 6.5 Comunidad: células, usuarios, voluntarios, peticiones y reportes

**Células**
1. Toque "Células" y luego "Nueva célula".
2. Llene "Código" (por ejemplo, H1), "Nombre", "Tipo" y "Líder" (obligatorios). Solo aparecen personas con rol de líder.
3. Agregue "Zona (aproximada, sin dirección exacta)", "Día", "Hora", "Dirección exacta", "Enlace del Mapa (Google Maps / Waze)", "¿Qué esperar en una reunión?" y "Descripción".
4. Toque "Crear célula".
5. "Editar" cambia los datos. "Ocultar" la quita del sitio y "Mostrar" la vuelve a publicar.

Elegir a un líder en el campo "Líder" es lo que **asigna la célula** a ese líder. Desde ese momento, él puede editarla en "Mi célula" y enviar sus reportes. Si la persona todavía no aparece en la lista, primero cámbiele el rol a "Líder" en "Usuarios".

**Categorías de células**

Agrupan las células por edad o tipo (por ejemplo, varones o jóvenes) en "Inicio" y "Células".
1. Toque "Categorías de células" y luego "Nueva categoría" (o "Editar").
2. Llene "Nombre", "Grupo de edad", "Tipo de célula que agrupa", "Orden de aparición" y "Descripción".
3. Para poner o reemplazar la foto, toque "Subir fotografía".
4. Toque "Guardar categoría". Use "Ocultar" o "Mostrar" según necesite.

**Líderes (directorio)**

Es el directorio de líderes con foto y contacto que ve cada voluntario en "Tu líder" de su panel. No es lo mismo que las cuentas de usuario.
1. Toque "Líderes" y luego "Nuevo líder".
2. Suba la foto ("Subir foto"), escriba el nombre, "Área / célula", "WhatsApp (con 502)" y "Correo". La "Dirección (privada, nunca pública)" sirve para ubicar al líder.
3. Marque "Visible para los voluntarios".
4. Toque "Agregar líder".
5. Use "Mostrar" para publicar las fichas que los líderes editan desde "Mi ficha".

**Usuarios (crear cuentas, roles y código de célula)**
- **Crear una cuenta:**
  1. Toque "Usuarios" y luego "Crear cuenta".
  2. Escriba el "Nombre completo", el "Correo de la persona" y la "Contraseña inicial" (mínimo 10 caracteres).
  3. Elija el "Rol de la cuenta": "Miembro", "Líder", "Voluntario" o "Administrador".
  4. Toque "Crear cuenta". La persona recibe el correo de verificación. Compártale la contraseña en privado.
- **Cambiar el rol:** en la fila de la persona, elija el nuevo rol en la lista ("Admin", "Líder", "Voluntario" o "Miembro"). Se guarda solo y verá "Rol actualizado". El cambio cierra la sesión de esa persona; deberá entrar de nuevo.
- **Código de célula de un líder:** en la fila de un líder, toque el botón con su código (o "Sin código"). Elija el tipo y el código y toque "Guardar".
- **Buscar:** escriba en "Buscar usuarios" el nombre o el correo.

**Voluntarios**

La pantalla tiene dos botones: "Inscripciones" y "Reportes de servicio".
- **Inscripciones:**
  1. Revise a cada persona inscrita. Su estado puede ser "Pendiente", "Asignado", "Coordinando" o "Usuario creado".
  2. Para asignarla a un líder, elija el líder en la lista que dice "Sin asignar". Se guarda sola.
  3. Cuando esté lista, toque "Crear usuario", escriba una "Contraseña temporal" (mínimo 10 caracteres) y toque "Crear". Se crea la cuenta con rol de voluntario y se envía el correo de verificación.
- **Reportes de servicio:** revise los reportes que envían los voluntarios y toque "Aprobar reporte" o "Rechazar reporte".

**Departamentos (áreas de voluntariado)**

Son las áreas que aparecen en la página "Voluntariado".
1. Toque "Departamentos" y luego "Nuevo departamento".
2. Llene "Value (clave estable)" (sin espacios ni tildes; no la cambie si ya hay inscripciones), "Título", "Orden" y "Descripción".
3. Elija las "Recomendaciones del cuestionario" (qué respuestas llevan a este departamento).
4. Escriba "¿Por qué aquí?" y, si tiene uno real y con permiso, un "Testimonio" con su "Autor".
5. Toque "Crear departamento". Use "Ocultar", "Mostrar" o "Eliminar" según necesite.

**Conéctate**

Son las personas que llenaron "Conéctate" o pidieron una célula.
1. Toque "Conéctate".
2. Asigne cada tarjeta a un líder con la lista que dice "Sin asignar". El líder la verá en su panel.
3. Avance el seguimiento con "Marcar como contactado" y "Marcar como integrado".
4. "Eliminar" borra la tarjeta (pide confirmación).

**Peticiones de oración (incluye la lista semanal imprimible y el correo de los lunes)**
1. Toque "Peticiones". Verá las peticiones, 20 por página, con nombre, asunto, correo, mensaje y fecha. Las nuevas dicen "Nueva". Toque "Sin responder" para ver solo las que faltan, escriba en "Buscar peticiones" para encontrar una por nombre, asunto o mensaje, y use los números del final para pasar de página.
2. Cuando ya dio seguimiento a una petición, toque "Marcar como respondida".

**Lista semanal imprimible:**
1. Toque "PDF semanal".
2. Se abre una ventana nueva con una página por petición y el cuadro de impresión del navegador.
3. Elija su impresora o "Guardar como PDF".

La lista incluye las peticiones de la **semana en curso** (desde el lunes hasta hoy). Usted, como administrador, ve también el correo y el teléfono de cada persona. Si se la comparte a los intercesores, recuerde que son datos privados.

**Correo semanal de peticiones:**
- **Envío automático:** cada **lunes a las 7:00** (hora de Guatemala), el sitio envía a todos los líderes y administradores el resumen de la **semana anterior completa** (lunes a domingo). El correo trae nombre, asunto y mensaje, **sin** correo ni teléfono.
- **Envío manual:** toque "Enviar por correo" en "Peticiones". Verá a cuántos intercesores se envió y cuántas peticiones incluía. El envío manual resume la **semana en curso** (desde el lunes hasta el momento del envío).
- **Si el lunes no salió el correo:** el servidor gratuito pudo estar dormido a las 7:00. En ese caso, el envío automático de esa semana no ocurre. Entre a "Peticiones" y toque "Enviar semana anterior": envía exactamente lo mismo que el envío automático (la semana anterior completa, de lunes a domingo).

**Reportes de célula**
1. Toque "Reportes de célula". Verá todos los reportes de todas las células, con totales y un "Resumen por célula".
2. Use los filtros "Pendientes", "Aprobados" y "Rechazados". Se muestran 20 por página; al final de la lista están los números de página.
3. Toque "Ver más" en un reporte pendiente y luego "Aprobar" o "Rechazar".
4. Con "Nuevo reporte" también puede cargar un reporte usted mismo, eligiendo el tipo y código de la célula.

**Nuevos (boletas)**

Funciona igual que para el líder (sección [5.3](#53-boletas-de-nuevos-nuevos)), pero usted ve las boletas de todos los líderes y puede usar "Eliminar".

### 6.6 Finanzas: comprobantes, donaciones y destinos

**Comprobantes (verificar, rechazar y revertir)**
1. Toque "Comprobantes". Use los filtros "Todos", "Pendientes", "Verificados" y "Rechazados". Se muestran 20 por página; al final de la lista están los números de página.
2. Toque un comprobante para abrir "Verificar comprobante". Toque la imagen para verla en tamaño completo. Revise pagador, teléfono, monto, banco, referencia y propósito, y compárelos con el estado de cuenta del banco.
3. Si el depósito está bien, toque "Aprobar" y luego "Aprobar comprobante". La persona recibe un correo, y su inscripción al evento o su donación queda confirmada.
4. Si hay un problema:
   - Toque "Rechazar".
   - Escriba el motivo en "Explica qué debe corregirse…".
   - Toque "Rechazar comprobante" y confirme con "Sí, rechazar".
   - La persona recibe un correo con el motivo y un enlace para subir un comprobante corregido. El enlace vence en 7 días. El cupo del evento se libera.
5. **Revertir (si se equivocó):** abra un comprobante ya verificado o rechazado y toque "Revertir a pendiente". Escriba el "Motivo de la revisión" y toque "Sí, revertir". Vuelve a la fila de pendientes para revisarlo de nuevo.
6. "Ver historial de decisiones" muestra quién aprobó, rechazó o revirtió el comprobante.

**Donaciones**
1. Toque "Donaciones". Puede buscar por nombre o correo y filtrar por "Pendientes" o "Recibidos".
2. **Donaciones por transferencia:** se confirman solas cuando usted aprueba su comprobante en "Comprobantes".
3. **Donaciones en persona:** cuando el equipo reciba el dinero, toque "Confirmar recepción" y luego "Sí, el aporte fue recibido". Confirme solo cuando el dinero ya esté en manos del equipo.
4. Si se equivocó, toque "Volver a pendiente", escriba el "Motivo de la corrección" y toque "Confirmar cambio a pendiente".

**Destinos de donación**

Son las opciones de "¿A dónde va tu siembra?" en la página "Dar".
1. Toque "Destinos de donación" y luego "Nuevo destino".
2. Llene "Value (clave estable)" (sin espacios ni tildes; no la cambie si ya hay donaciones), "Título", "Orden" y "Descripción".
3. Toque "Crear destino".
4. Use "Ocultar", "Mostrar" o "Eliminar". Eliminar un destino no borra las donaciones ya registradas.

### 6.7 Sistema: soporte, correos y actividad

- **Soporte:** usted ve y atiende los casos de todo el equipo. Vea la [sección 7](#7-soporte-reportar-un-problema).
- **Correos:** muestra si el servicio de correo está listo y el "Historial de correos" con el estado de cada envío ("En cola", "Enviando", "Aceptado por Brevo", "Falló", etc.). Si un envío falló, a veces puede tocar "Reintentar". Si el mensaje indica que el responsable técnico debe revisarlo, comuníquese con él.
- **Actividad:** el "Historial de Actividad" registra quién hizo cada cambio importante y cuándo. Puede filtrar por "Acción" y "Recurso".
- **Perfil:** vea la sección [2.4](#24-mi-perfil-nombre-correo-contraseña-y-metas).

---

## 7. Soporte: reportar un problema

Disponible para líderes (menú "Soporte" del Panel Líder) y administradores (menú "Soporte" en "Sistema"). La pantalla se llama "Centro de soporte".

**Abrir un caso**
1. Toque "Nuevo caso".
2. Escriba el "Asunto", elija el "Módulo afectado" y explique en "Descripción del problema" qué intentaba hacer, qué pasó y qué esperaba. No escriba contraseñas ni datos bancarios.
3. Si quiere, agregue "Capturas del problema": hasta 3 imágenes PNG o JPG de 5 MB por vez, y hasta 12 por caso.
4. Toque "Enviar caso".

**Seguir un caso**
1. Toque el caso en la lista. Puede buscar por asunto o filtrar por estado: "Abierto", "En revisión", "Esperando respuesta" o "Resuelto".
2. Lea la conversación y escriba en "Tu respuesta". Toque "Enviar respuesta".
3. Puede agregar más capturas con "Guardar capturas".
4. Si el caso está resuelto pero el problema sigue, toque "Reabrir caso".

Las capturas solo las ven quien reportó y los administradores.

**Solo administradores:** en "Seguimiento", cambie el "Estado del caso". Para "Esperando respuesta" o "Resuelto", escriba qué información necesita o qué solución aplicó.

---

## 8. Preguntas frecuentes

**¿Puedo crear mi propia cuenta?**
No. Las cuentas las crea un líder o un administrador. Vea la sección [3.11](#311-cómo-obtener-una-cuenta).

**¿Importa si escribo mi correo con mayúsculas?**
No. "Pastor@gmail.com" y "pastor@gmail.com" son lo mismo.

**Cambié mi correo, pero sigo entrando con el anterior. ¿Es normal?**
Sí. El cambio solo se aplica cuando abre el enlace que llegó al correo nuevo (vence en 24 horas). Hasta entonces, su correo anterior sigue funcionando. Después de abrirlo, entre con el correo nuevo.

**¿Por qué el enlace para cambiar la contraseña no funciona una segunda vez?**
Por seguridad, cada enlace sirve una sola vez y vence en 1 hora. Pida uno nuevo con "¿Olvidaste tu contraseña?".

**¿Cuánto tiempo tengo para verificar mi correo?**
24 horas desde que crearon su cuenta.

**Soy líder y no puedo enviar el reporte de otra célula.**
Es correcto: cada líder solo reporta su propia célula. Si necesita cargar el reporte de otra célula, pídaselo a un administrador.

**¿Puedo poner números negativos en un reporte?**
No. Asistentes, convertidos, reconciliados y ofrenda deben ser 0 o más.

**Soy líder. ¿Por qué el correo de peticiones no trae el teléfono de las personas?**
Por privacidad, solo el administrador ve el correo y el teléfono de quien pidió oración.

**¿Cuándo llega el correo semanal de peticiones?**
Los lunes a las 7:00 (hora de Guatemala), con las peticiones de la semana anterior. Si no llega, el administrador puede enviarlo con "Enviar semana anterior" en "Peticiones".

**¿Subir el comprobante ya confirma mi pago?**
No. El equipo revisa el depósito y le avisa por correo cuando lo aprueba.

**¿Cómo reemplazo una foto?**
Depende de dónde está:
- Fondo de una página: "Fotos del sitio" > "Cambiar foto".
- Portada principal: "Portada" > "Editar" > "Subir foto del hero" > "Guardar cambios".
- Foto de una categoría de células: "Categorías de células" > "Editar" > "Subir fotografía" > "Guardar categoría".
- Foto de la galería: "Galería" > "Editar" > subir otra > "Guardar cambios".
- Foto de un líder: "Líderes" > "Editar" > "Cambiar foto" (o el líder desde "Mi ficha").
- Fondos de los paneles: "Configuración" > "Fondos" > "Subir otro fondo" > "Guardar".

---

## 9. Solución de problemas

| Problema | Qué puede estar pasando | Qué hacer |
|----------|-------------------------|-----------|
| **La página tarda mucho en cargar** (sobre todo la primera vez del día) | El servidor gratuito se duerme tras un rato sin uso y tarda en despertar. | Espere hasta un minuto sin cerrar la página. Si aparece un error, recargue la página. Después de la primera carga, todo va rápido. |
| **No me llega un correo** (verificación, contraseña, código, comprobante) | Llegó a spam, el correo está mal escrito o el envío está en cola. | Revise "Spam" o "Correo no deseado". Espere unos minutos. Verifique que escribió bien su correo. El administrador puede revisar el envío en "Correos". |
| **"El enlace no es válido o caducó"** o **"Token inválido o expirado"** | El enlace venció o ya se usó. | Contraseña: pida otro enlace (vence en 1 hora). Cambio de correo: repita el cambio en "Editar perfil" (vence en 24 horas). Verificación de cuenta: pida ayuda al administrador. Corrección de comprobante: comuníquese con la iglesia. |
| **Olvidé mi contraseña** | | Use "¿Olvidaste tu contraseña?" en la pantalla de "Ingresar" (sección [2.3](#23-olvidé-mi-contraseña)). |
| **"Credenciales inválidas"** | Correo o contraseña incorrectos. | Revise que no haya espacios de más. Las mayúsculas del correo no importan, pero las de la contraseña sí. Si no la recuerda, restablézcala. |
| **"Debes verificar tu correo antes de iniciar sesión"** | La cuenta es nueva y no se ha verificado. | Busque el correo "Verifica tu correo — Casa del Rey" y toque el enlace. |
| **"Demasiadas peticiones"** o **"Espera unos segundos antes de realizar otro envío"** | Se hicieron muchos intentos seguidos. | Espere unos minutos y vuelva a intentar. |
| **No veo un menú que otro compañero sí ve** | Su rol no tiene permiso para esa función. | Revise la tabla de roles (sección [1.3](#13-los-roles-quién-puede-hacer-qué)). Si cree que su rol está mal, pida al administrador que lo revise en "Usuarios". Luego cierre sesión y vuelva a entrar. |
| **Me sacó del sistema de repente** | Cambió su contraseña, su correo o su rol, o la sesión venció. | Inicie sesión de nuevo. |
| **Mi comprobante fue rechazado** | El depósito no coincide o la imagen no se ve bien. | Lea el motivo en el correo "Tu pago — Casa del Rey" y use el enlace para enviar la corrección (sección [3.5](#35-comprobantes-de-pago-subir-y-corregir)). |
| **"Selecciona una imagen o PDF de hasta 10 MB"** | El archivo es muy pesado o de un tipo no permitido. | Tome otra foto con menos resolución o use un PDF. Formatos válidos: JPG, PNG, WebP, GIF o PDF. |
| **"Registro no disponible aún"** en un evento con pago | Faltan los datos bancarios en "Configuración". | Administrador: complete "Depósitos y contacto". Visitante: escriba por WhatsApp a la iglesia. |
| **"Cupo lleno"** | El evento alcanzó su cupo máximo. | Comuníquese con la iglesia. El administrador puede ampliar el "Cupo máximo". |
| **Líder: "Solo puedes reportar tu propia célula."** | Intentó reportar una célula que no es la suya. | Reporte solo su célula. Si no tiene célula asignada, pida al administrador que lo elija como "Líder" en "Células". |
| **Líder: "Revisa las cifras: no pueden ser negativas ni desproporcionadas."** | Hay un número negativo o demasiado grande. | Corrija los números y envíe de nuevo. |
| **Líder: "Todavía no tienes una célula asignada"** en "Mi célula" | Ninguna célula lo tiene como líder. | Pida al administrador que lo asigne en "Células". |
| **El correo semanal de peticiones no llegó el lunes** | El servidor gratuito estaba dormido a las 7:00, o el correo está en spam. | Revise spam. El administrador puede enviarlo con "Enviar semana anterior" en "Peticiones". |
| **Subí una foto pero no la veo en el sitio** | El navegador muestra una copia guardada o falta publicarla. | Espere un momento y recargue la página. Revise que el elemento esté en "Mostrar" o "Activo" (en la portada, que esté "Activo en sitio"). |
| **Algo más no funciona** | | Líderes y administradores: abra un caso en "Soporte" (sección [7](#7-soporte-reportar-un-problema)). Los demás: comuníquese con su líder o con la iglesia. |

---

Iglesia Casa del Rey — Huehuetenango, Guatemala. Manual de usuario, diciembre de 2026.
