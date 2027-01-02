# Frontend Casa del Rey — dirección vigente

Actualizado el 22 de diciembre de 2026 con las indicaciones del usuario. Esta dirección sustituye las exploraciones anteriores con inclinación, perspectiva, ventanas apiladas o reflejos al cursor.

## Identidad

El acabado final mantiene una apertura de Inicio con una sola acción principal, foto fija y navegación manual por disolución. No desplazar la fotografía lateralmente ni rotar el contenido mientras alguien lee. La ficha lateral de escritorio sólo aparece con un próximo evento real y enlaza a ese evento concreto; no repetir «Conéctate» dentro de otra tarjeta vacía.

Conéctate es una sola ficha clara sobre la fotografía administrada `hero_conectate`, sin un hero separado, bloque promocional, pasos ilustrados ni tarjetas de clasificación. Nombre, teléfono y motivo se completan directamente; correo y procedencia quedan en un desplegable opcional. Conservar el envío a solicitudes, sus valores de categoría, errores con borrador y seguimiento del equipo.

Oración comparte esa composición con su foto `hero_oracion`: una ficha blanca, nombre, asunto y petición; correo y categoría en datos opcionales. Una sola explicación de privacidad, sin etiquetas promocionales ni segunda portada. Conservar validación, borrador al fallar, confirmación y lectura de la petición por los roles autorizados.

El Blog abre sobre la fotografía del mensaje elegido. La cabecera «Blog» es discreta y el filtro deriva de categorías publicadas; el título del mensaje tiene la mayor jerarquía. En la lectura, la portada completa vive dentro del artículo y también como fondo. Conservar la ruta compartible, el contenido sanitizado, los enlaces administrados y la lectura en voz alta. Sólo mostrar fecha y categoría cuando existan. El audio se detiene al salir; una respuesta tardía no debe reproducirse después de cerrar la lectura.

- Inicio es la referencia para las páginas principales: fotografía real administrada, tipografía Arimo, fondo navy y cristal blanco/oscuro.
- Composición objetivo: la fotografía vive en el fondo navy de la sección y el contenido en tarjetas de vidrio superpuestas. Las fichas de vista previa permanecen sobre el fondo. Al abrir un panel, desplegable o galería, sí mostrar fotos dentro: amplias y nítidas, junto a los detalles, conservando también el fondo visible. Siempre mantener una fotografía real en el fondo de la sección. Priorizar tomas amplias, grupos, congregación e infraestructura; evitar primeros planos o composiciones dominadas por un solo rostro. Mientras no haya fotos subidas, elegir respaldos reales del repositorio con ese criterio. Depurar los módulos existentes uno por uno, conservando contenido, fuentes y edición del administrador.
- Cero emojis y cero iconos decorativos, incluidos los de carga. El único símbolo de marca es el logo existente de la iglesia. Los controles llevan texto.
- Cero renderizados 3D, canvas, globos, perspectiva, rotaciones de tarjetas y ampliación por proximidad. En pastores, voluntariado y Visítanos/Podcast se permiten transiciones sutiles de superposición 2D según el puntero fino y el scroll, de hasta unos 6 px y con movimiento reducido respetado. No volver a introducir Tilt, Dock, Splash ni WebGL.
- El sitio abre directamente. El logo permanece en la navegación; no hay cortina con un video animado.
- Movimiento breve: pulsación de 120 ms, entradas/ventanas de 180 ms y titulares de hasta 220 ms. Desplazamiento de entrada de 6 px; curvas sin rebote. Con movimiento reducido, contenido inmediato.
- Vidrio plano: borde asimétrico fino, reflejos localizados en un filo de 0.5 px y sombras exteriores suaves. Sin bisel inflado, doble contorno intenso, sombras interiores voluminosas ni franja diagonal pintada. Conservar el relleno original de ambos materiales. Los navegadores sin máscara conservan borde y sombras como fallback.
- El cristal no sigue al cursor ni cambia de reflejo al hacer hover. Se permite confirmar una pulsación con una escala 2D discreta.

## Material y tipografía

| Elemento | Dirección |
| --- | --- |
| Canvas | Navy `#0A1526` |
| Tinta pública | Blanco; estados de formulario conservan su color semántico |
| Tipo | Arimo 400–700, fuente local |
| Titulares | `text-d1`, `text-d2`, `text-d3`; una sola etiqueta h1 por página |
| Card / panel / botón | 12–16 px para contenido; 16–20 px para vistas fotográficas pendientes de migración; cápsulas para acciones principales |
| `.liquid-glass` y `.glass` | Gradiente blanco al 5%, 1.4%, 0.8%; blur 8 px y borde/bisel estático |
| `.liquid-glass--photo` | Ficha sobre fotografía: mismo relleno; el filtro desenfoca 14 px, satura 140% y oscurece al 48% lo que hay detrás |
| `.glass-light` | Conservar gradiente blanco 62%, 42%, 28%; blur 22 px, tinta navy |
| Navegación | Cristal claro, radio de 16 px y mismo tono existente; más cobertura al desplazarse para mantener legibilidad |

No convertir el cristal oscuro en una caja opaca ni modificar el blanco para simular una nueva estética. La preferencia del sistema para reducir transparencia tiene su propio fallback accesible. Reducir movimiento no obliga a cambiar la transparencia.

En formularios breves y mensajes editoriales, usar títulos contenidos de 30–44 px, peso 600 y un interlineado menos comprimido (alrededor de 1.12). Mantener Arimo local y los materiales actuales; la identidad también depende de la composición, la fotografía y el ritmo de lectura. No forzar un titular de portada grande en cada módulo.

La fotografía guía el material: blanco escarchado sobre fondos predominantemente azules; transparente sobre fotos muy oscuras o de otros colores. Es un criterio visual, sujeto a luminosidad, textura y contraste real del texto; no una regla automática basada sólo en el color. La transparencia por sí sola no produce el efecto plástico: evitar brillo continuo, exceso de relieve y curvas exageradas. La primera captura aportada por el usuario el 27 de octubre (formulario de Oración sobre la página de Voluntariado) es la referencia de panel continuo; no copiar el banner y el recuadro anidado de la segunda.

Las fotos y textos siguen llegando de la API del administrador. No sustituir URLs guardadas por archivos locales al cambiar la composición. Los archivos incluidos en el proyecto son respaldos; una segunda foto administrada se conserva como vista alternativa del fondo. No borrar ni reescribir registros para conseguir un cambio de estilo.

## Distribución y navegación progresiva

Menos elementos simultáneos. En Voluntariado se muestra un departamento a la vez, tanto en móvil como en escritorio. Todos los departamentos publicados por el administrador participan en el recorrido, incluidos los nuevos. Anterior/Siguiente indica el nombre del vecino y un contador discreto permite ubicarse. No hay reproducción automática ni un grid completo de tarjetas.

Al cambiar de departamento cambia la fotografía del fondo mediante una disolución de 220 ms. La superficie de cristal permanece en su sitio; el contenido aparece con opacidad en 180 ms, sin movimiento lateral, zoom ni sensación de desplazamiento entre páginas. Se espera a que la fotografía esté cargada y se conserva la última escena válida. Si falla una foto administrada, se usa el respaldo del departamento. Con movimiento reducido los cambios son inmediatos.

Cada departamento abre el mismo panel de cristal y permite seguir al anterior o siguiente, conservando su tamaño y el foco de navegación. Galería es el primer apartado; Fotos permite recorrer la fotografía completa dentro del panel y como fondo; Información reúne descripción, motivo, testimonio real y aplicación. Las pestañas funcionan con teclado y conservan el foco al cambiar de apartado. El quiz entra directamente a Información del departamento recomendado. La imagen interior es contenido real: darle espacio útil y object-contain, sin recortarla como un banner. Los detalles quedan a un lado en escritorio y debajo en móvil.

## Aplicación a los módulos

Galería, Células, Nosotros, Blog y Eventos reutilizan escenas con una sola superficie visible. La vista previa de Galería de Inicio sigue el mismo criterio. Las clasificaciones y los elementos salen de la API, sin listas de ejemplo cuando la respuesta está vacía. Galería recorre todas las páginas publicadas, agrupa los álbumes por el título administrado y usa controles compactos para las fotos; no crea un botón por cada una cuando hay muchas.

Nosotros lee su contenido institucional desde Configuración (`about_*`), incluyendo presentación, fundadores, pastores, misión, visión, dirección y podcast. Los valores originales se conservan como valores iniciales editables del backend; los valores vacíos guardados se respetan; vaciar los campos de un bloque permite retirarlo. Las cifras fijas de voluntarios, líderes o tipos se retiraron. La dirección, fundadores y podcast del pie de página usan la misma configuración. Los departamentos nuevos reciben automáticamente sus dos espacios de fotografías en Fotos del sitio; Galería permite editar registros existentes.

## Componentes compartidos

- `PageHero`: foto administrable con fallback local, scrim y espaciado común. La primera imagen se carga con prioridad.
- `GlassCard`: superficie plana; no instala listeners de posición del mouse/scroll.
- `PhotoImage`: sirve WebP responsive para fotos locales conocidas. Respeta las URLs externas y las imágenes del CMS.
- `SceneCarousel`: escena fija por identidad de registro, navegación cíclica con teclado, nombres vecinos y fotografía de fondo precargada. También cambia el contenido si dos registros comparten la misma fotografía. Las escenas cortas ajustan la foto a toda la sección; no recortan una ventana de 100svh dentro de un bloque más pequeño.
- `SceneCollection` y `PhotoTabs`: panel de detalle con Galería/Fotos/Información, sin desmontar las pestañas al cambiar de apartado.
- Se retiraron `PhotoHeaderCard` y `PhotoBentoTile`, que ya no tienen consumidores tras migrar Nosotros.
- `CrossfadePhoto`: mantiene la última foto válida mientras carga la siguiente y cancela respuestas tardías; sólo anima opacidad.
- `SectionBg`: escena fotográfica de la sección. Vive dentro de su propia sección, sin cubrir el encabezado anterior. En secciones largas, `viewport` mantiene el encuadre ligado a la altura visible, con ancestros `overflow-clip`; evita ampliar una panorámica hasta convertirla en un retrato.
- `WindowStack`: muestra un solo detalle plano. Voluntariado usa `photoBackdrop`: foto administrada detrás del panel, con una fotografía interior amplia y el mismo fondo visible, sin recuadros de cristal anidados. Anterior/Siguiente cambia el contenido; Foto anterior/siguiente cambia la imagen interior y el fondo; Escape vuelve un nivel. Foco y scroll quedan controlados. Las tarjetas de departamentos y los resultados del quiz de Voluntariado ya no incluyen fotos. Galería, Células y los resúmenes de Nosotros usan también fotografía exterior, animación por opacidad y nombres vecinos.
- `ModalWrapper`: formularios claros, con cierre y navegación por teclado.
- `CollectionStatus`: carga, error y reintento de listas. No ocultar el hero esperando al backend ni presentar un fallo como una lista vacía.

Conservar los datos reales del administrador. No inventar eventos, teléfonos, cuentas bancarias ni testimonios para llenar espacios. Los datos sintéticos sólo corresponden al entorno de pruebas identificado.

## Fotografías y validación

Las fotos originales quedan intactas por compatibilidad con enlaces guardados en el CMS. Los derivados están en `frontend/public/images/optimized/`. Regenerar con `python3 scripts/optimize-photos.py` desde frontend, usando Pillow; el hosting sólo necesita los archivos ya generados. La foto local conocida recibe srcset y dimensiones. No intentar convertir archivos privados ni comprobantes con este componente.

Los dos respaldos generales de Voluntariado provienen de `fotos/DOMINGOS 2026/MIEMBROS/DSC09599.JPG` y de la toma grupal `7A871FBF-B494-476A-88D0-C7CB76C267CB_1_201_a.jpeg` de Wild Youth / Real Night / Un amor de película. Sólo se corrigió orientación y se exportaron versiones WebP de 640/1600 px; no se alteraron colores ni contenido. Se regeneran con `frontend/scripts/curate-backgrounds.py` desde las carpetas originales. El optimizador general conserva sus entradas WebP. Se añadieron diez escenas para los departamentos existentes, tomadas de las carpetas Alabanza, Danza, Miembros, Niños, Pastores, Masiva y Camps. El script registra la procedencia exacta de cada exportación. Las fotos `voluntariado_<value>` y las segundas fotos subidas por el administrador tienen prioridad; los departamentos nuevos usan `voluntariado_seccion` como fondo general si no tienen una foto propia. La selección panorámica/grupal también aparece indicada en el panel de fotos.

Validar móvil desde 320 px, tablet y escritorio: sin desbordamientos, foco visible, menú cerrado fuera del orden de tabulación, Escape/cierre con foco restaurado y formularios accesibles. Las pruebas de frontend interceptan la API para evitar escrituras a producción.

El panel Admin/Líder/Voluntario conserva su variante clara del material y sus controles de texto; comparte fotografías optimizadas y ausencia de gráficos decorativos/3D.

## Vistas previas fotográficas (27 de octubre)

Las vistas previas de eventos, mensajes y colecciones deben dejar una parte amplia de la fotografía visible, sin desenfoque. El cristal sólo sostiene la ficha breve: título, dato principal y acción. Aplicar el contraste con un degradado localizado hacia la ficha, sin apagar toda la foto. La ficha usa la variante `.liquid-glass--photo` (ver «Sin aspecto de plantilla»), con el filo estático fino y los radios de 16 px. Inspiración editorial de Pinterest: fotografía protagonista y jerarquía sobria, sin mosaicos recargados en la vista previa. La fotografía interior amplia se reserva para el detalle abierto y los retratos de pastores. Recorrer por disolución, abrir los detalles completos en el mismo lenguaje de ventanas y conservar los flujos existentes.

## Identificación e interacción de controles

Mostrar el identificador «Colección · Anterior / Siguiente» y la posición sólo cuando exista un recorrido con varios registros. Las superficies estáticas no llevan ese identificador. Los controles del recorrido tienen borde, fondo tenue y foco visible; las ventanas usan el mismo tratamiento. Respuesta de pulsación con una capa de tinta de 160 ms, cambios de estado de 120 ms y contenido por opacidad de 180 ms. Sin rebotes, luz que siga el cursor ni desplazamientos laterales. Respetar movimiento reducido. `CollectionNavigation` concentra el identificador y las reglas compartidas de `index.css` dan respuesta consistente a los botones públicos y de paneles.

## Aclaración de fotografías y superposición — 29 de octubre

La prohibición anterior de imágenes interiores se limita a las fichas principales de vista previa. `WindowStack` abre una ventana amplia con una fotografía completa de alta calidad y detalles a un lado; conserva el fondo fotográfico. Galería y Fotos mantienen la imagen elegida al cambiar de pestaña. El visor usa los originales R2 y los derivados locales responsive, sin ampliar miniaturas. El retrato de fundadores tiene su propio slot `about_fundadores`; `about_pastores` conserva la foto administrada del equipo pastoral. Ambos usan sus fotografías locales anteriores sólo como respaldo.

`LayeredPanel` aplica una superposición sutil de primer plano según puntero fino y posición de scroll; no mueve el reflejo ni la cámara. Se desactiva con movimiento reducido y no depende del hover para mostrar información. Voluntariado permite ir directamente a cualquier departamento publicado desde un selector compacto. `VisitExperience` comparte dirección, mapa, podcast y horario administrables entre Inicio y Nosotros; permite copiar información y sólo ofrece reproducción si existe un enlace HTTP(S) configurado. Los nuevos slots de visita/podcast y el enlace opcional aparecen en los recursos existentes de administración.

## Sin aspecto de plantilla — 22 de diciembre

Tres decisiones del dueño tras revisar el sitio publicado. Las tres se vigilan con pruebas (`scene-modules.spec.js` y `bank-configuration.spec.js`).

- **Ficha sobre fotografía.** La ficha de las escenas (Inicio, Células, Eventos, Blog y Voluntariado) usa `.liquid-glass--photo`: conserva el relleno del cristal y es el filtro el que desenfoca (14 px), satura (140%) y oscurece (48%) lo que tiene detrás, de modo que cada ficha toma el color de su foto. No volver a un tinte navy uniforme: convertía todas las fichas en la misma caja azul. El velo de la sección queda en 90% / 30% / 5% para que la foto conserve su color. Contraste medido del texto de descripción en el peor caso (Voluntariado): 4.5:1. Los valores viven en `index.css`; ningún componente redefine `--glass-dark-*` en línea.
- **Mensajes en Inicio.** Una sola escena con la foto del mensaje a todo el ancho, en móvil y en escritorio. Sin grilla de tarjetas con foto, título, resumen y botón.
- **WhatsApp.** Es un enlace con su nombre: bajo el formulario de Conéctate y como un canal más en el pie, junto a las redes. Sin botón flotante sobre las fotos: fuera de la navegación, nada queda fijo sobre el contenido. El número se publica siempre con código de país; uno de 8 dígitos se completa con 502.

## Ahumado primero, sin plástico — 24 de diciembre

Decisiones del dueño al ver el sitio publicado en Safari. Se vigilan en `scene-modules.spec.js`.

- **El ahumado manda sobre las fotos.** La ficha de una escena sigue siendo `.liquid-glass--photo`, pero breve y apoyada abajo a la izquierda, en el eje del titular y de la navegación. Antes era una losa de 576 × 264 px en medio de la escena: tapaba las caras del grupo y la mitad quedaba vacía. Ahora mide lo que pide su texto (mínimo 196 px, ancho máximo 512 px) y la escena tiene alto propio (72svh) para que la foto respire encima. Los controles «Anterior / Siguiente» de la escena usan ese mismo ahumado, no un recuadro con borde: ficha y controles se leen como una sola pieza. Al cambiar de registro los controles no se mueven; la ficha solo crece hacia arriba si el texto lo pide.
- **Botones sobre azul: mates.** Un botón o enlace sobre el lienzo azul (pie, secciones sin foto) lleva `.liquid-glass--button` junto a `.liquid-glass`: relleno parejo y borde fino del mismo tono, sin filo brillante, reflejo de esquina, degradado ni sombra. Sobre un color plano el cristal no tiene nada que refractar y esos brillos se leían como plástico laminado. Un botón nuevo sobre azul usa esta variante; el cristal completo queda para las fichas.
- **Formularios sin controles del sistema.** Cuando las opciones caben a la vista se muestran en texto con `ChoiceLight` (radios nativos, una pastilla por opción), no con `<select>`: Safari pinta el `<select>` con su propio control (bajo, blanco, con flechas) y no acepta el estilo de los demás campos. Lo usan Conéctate (motivo y procedencia), Oración (categoría) y el comprobante de donación (destino). Los desplegables públicos («Más información (opcional)», «Datos opcionales», «Ver datos para depositar», «Conocer los destinos») dicen «Mostrar» / «Ocultar» en texto en vez del triángulo del navegador.

## Correos y páginas de cuenta — 27 de diciembre

Decisión del dueño: los correos y las páginas de cuenta son una sola pieza, clara por defecto como el panel y oscura cuando el dispositivo está en modo oscuro. Lo vigilan `backend/email/email_service_test.go` y `scene-modules.spec.js`.

- **Una sola composición.** La fotografía a color arriba, sin nada encima de las caras, y debajo una ficha breve con un titular, el texto y una sola acción. Antes la ficha blanca del correo y la ficha centrada de «Iniciar sesión» tapaban al grupo.
- **Clara por defecto, oscura con el dispositivo.** Clara: lienzo `bg-paper`, ficha blanca, tinta navy, botón navy. Oscura: lienzo navy, el ahumado del cristal, texto blanco, botón blanco. En los correos los colores claros van en línea y los oscuros en una regla `prefers-color-scheme`; Gmail no la respeta y muestra la versión clara. En las páginas, `AuthCard` lee el modo del dispositivo y elige cristal claro con los campos del panel o cristal ahumado con los campos de cristal.
- **Correos: los mismos bloques.** Todas las plantillas se arman con `mailLead`, `mailText`, `mailDetails`, `mailButton`, `mailLink`, `mailNote` y `mailCode` (`backend/email/email.templates.go`). Sin franja azul en las notas ni estilos propios por plantilla. Cada estado de un pago tiene su titular; el cambio de correo tiene su propio texto; las fechas van en español.
- **Páginas de cuenta: las mismas piezas.** Iniciar sesión, recuperar y restablecer contraseña, verificar correo, 404 y «Donación registrada» usan `AuthHeading`, `AuthText`, `AuthField`, `AuthButton`, `AuthLink` y `AuthFooter` (`AuthCard.jsx`). La ficha va abajo a la izquierda, en el eje de la navegación. Ninguna pantalla escribe colores propios.
- **La misma foto.** Las páginas de cuenta usan `hero_auth` si existe y, si no, la foto de los correos (`email_fondo`, `about_comunidad`). El respaldo local anterior era una foto en blanco y negro.
- **Contraste medido en la ficha clara:** 7.3:1 el texto, 6:1 el texto secundario. La ficha lleva una capa blanca bajo el cristal porque se apoya en la parte baja de la foto, que suele ser oscura.

Equipos de gama baja (`html.low-tier`: 2 GB de memoria o menos, o 4 GB con 4 núcleos o menos): se apaga todo desenfoque y cada material cae al mismo aspecto que con «reducir transparencia». Los núcleos por sí solos no clasifican, porque Safari los reporta recortados en todo iPhone.

## Identidad fusionada: Inicio y barra — 30 de diciembre

Decisiones del dueño tras siete rondas de maquetas. Empezaron por el **Inicio** y la **barra superior**; desde el 31 de diciembre rigen en todo el sitio público (ver la sección siguiente). Todo vive en `frontend/src/styles/sitio.css` (clases `s-…`, dentro de `.sitio`).

- **Identidad.** DM Sans liviana (400 y 500), una sola escala 13 · 15 · 18 · 22 · 28 · 40 · 56, página blanca con tinta y su versión de noche (sigue al sistema). El azul (`#295F9D`, muestreado de las luces del escenario) vive solo en enlaces y en un filete: **nunca en un cajón relleno**. Sin «Luz para las Naciones»; las frases salen de sus redes y están en `lib/identidad.js` con su fuente.
- **Cristal.** Ahumado, como el de Apple, y solo donde hay foto detrás: la barra delgada de lado a lado, el humo que nace del borde inferior de una foto y las cápsulas. Sin cajas, sin borde, sin bisel.
- **El humo no usa `backdrop-filter`.** Medido en los dos motores: el desenfoque de fondo con máscara no se pinta en WebKit (Safari) y en Chromium pierde la máscara dentro de una esquina redonda. Es una segunda copia de la misma foto, desenfocada y fundida con una máscara normal (`Humo` en `ui/Foto.jsx`). La barra y las cápsulas sí usan `backdrop-filter`, sin máscara.
- **Distribución en collage.** Ninguna sección repite la forma de la anterior: foto grande a un lado y luego al otro, mosaico con columnas desfasadas (el título es una pieza más), fotos chicas montadas sobre la esquina de una grande, el retrato de los pastores cruzando sobre la visión y escenas que se salen del margen hasta el borde. Las fotos sueltas salen de «Fotos del sitio» y se barajan con la fecha: cada día la mezcla es otra.
- **Movimiento.** Todo con resorte (`RESORTE` y `RESORTE_VIVO` en `lib/motion.js`, componentes en `ui/Brote.jsx`): las piezas llegan al aparecer, lo que se toca se levanta, y cada foto del collage flota a su propio ritmo con el scroll. Con «reducir movimiento» nada se desplaza.
- **Pendiente conocido.** Las fotos de las categorías de células y las portadas de álbum apuntan a originales de la galería (hasta 13 MB cada uno): cargan lento. Conviene generar miniaturas en la subida.

## La identidad en todo el sitio — 31 de diciembre

Pedido del dueño: llevar la identidad fusionada «a todos los otros módulos y componentes» y mejorar los formularios «con la nueva filosofía». Ya no hay lista de páginas con identidad: `App.jsx` la aplica a toda ruta pública y `<html>` lleva `con-identidad` (de ahí toman sus colores las ventanas, que se pintan en un portal).

- **Toda página abre con una foto** bajo la barra (`ui/Apertura.jsx`): el título sobre el humo, la foto que llega ampliada y retrocede, y un paralaje corto al bajar. Formas: normal, `baja` (páginas de formulario), `entera` (avisos de una sola acción: 404, verificar correo, donación registrada). `PageHero` se retiró: las páginas usan `Apertura` directamente.
- **Los formularios viven en la página, sin tarjeta** (`ui/Campo.jsx`, estilos en `styles/sitio-piezas.css`): campos suaves de 50 px con filete, 16 px de letra (Safari no hace zoom), opciones como cápsulas a la vista en lugar de `<select>`, lo opcional plegado, y los avisos como una línea con filete. Dar va en pasos como renglones (`.s-pasos`); los datos bancarios, en filas (`.s-datos`).
- **Cada página tiene su forma.** Conéctate y Oración: el formulario a un lado y dos fotos al otro (`.s-junto`, en espejo en Oración). Dar y Comprobante: la operación a la izquierda y una foto que sube sobre la apertura. Nosotros: dos retratos que no se alinean, la misión que se enciende al leerla, mosaico de departamentos, una escena para las células y otra para llegar. Blog: el mensaje más reciente en una foto grande y los demás en dos columnas desfasadas. Galería: mosaico de álbumes (`ui/Mosaico.jsx`, el mismo del Inicio). Voluntariado: cada departamento con sus dos fotos, alternando de lado. Células y Eventos tienen su hoja propia (`styles/sitio-celulas.css`, `styles/sitio-eventos.css`).
- **Ventanas.** `WindowStack` es una hoja del color de la página sobre un velo oscuro quieto (`.s-ventana`), sin desenfoque de fondo.
- **Fotos: todo sale del panel.** Regla que vigila `e2e/fotos-editables.spec.js`: con todo lleno en el panel, el sitio no pinta ningún archivo fijo del proyecto salvo el logo; y cada espacio de «Fotos del sitio» tiene un lugar visible sin abrir ventanas (excepciones: `email_fondo`, que es de los correos, y `home_celulas`, que respalda a la categoría sin foto). Las fotos sueltas que acompañan al texto salen de la baraja diaria (`lib/vida.js`). Los «fondos» por página de Configuración (`public_bg_*`) dejaron de usarse y ya no se ofrecen en el panel.
- **Primer pintado.** `index.html` fija el color de la página (claro u oscuro) desde el primer cuadro; antes se veía un destello marino.
- **Aparecer al entrar en pantalla.** Lo lleva el estado de React (`useInView` + `animate`, en `ui/Brote.jsx`), no el `whileInView` de la librería: ese recuerda por su cuenta que la pieza ya entró y, si React la desmonta y la vuelve a montar (el doble montaje de desarrollo, una espera de carga), la pieza se queda en opacidad 0. Se veía en Safari con el servidor de desarrollo: 8 de 12 cargas con fotos o textos invisibles; con el cambio, 0 de 27. No usar `whileInView` en el sitio público.
- **Piezas retiradas.** Al terminar la conversión quedaron sin uso y se borraron: `PageHero`, `ChurchStory`, `VisitExperience`, `SceneCarousel`, `SceneCollection`, `CollectionNavigation`, `SectionBg`, `ParallaxImg`, `GlassCard`, `LayeredPanel`, `Reveal` y `ui/Glass.jsx`. Las secciones anteriores de este documento que las nombran (carrusel de escenas, identificador «Colección · Anterior / Siguiente», superposición que sigue al puntero) quedan como historia: el sitio público ya no tiene carruseles ni nada que siga al cursor. Nosotros conserva «Copiar dirección» como cápsula de cristal junto a «Cómo llegar».
- **Pruebas.** Las pruebas que describían el diseño anterior (una ficha de cristal por escena, `select` de categoría, controles de colección, tarjeta de cuenta) se reescribieron para describir este: piezas a la vista, cápsulas con `aria-pressed`, ventana compartida, formulario sin tarjeta, y cristal solo sobre foto. La prueba de pasos de Dar simula la API para no depender de los destinos publicados en cada base.
- **Nombres.** El sitio no usa a la vista ningún nombre, letra, ícono ni imagen de otra marca. El cristal ahumado es una técnica propia (una copia desenfocada de la foto), no un componente ajeno.

## Fotos: una vez por página y en un marco de su forma — 1 de enero

Se midieron las 255 fotos que pintan las 18 páginas públicas con el contenido publicado (escritorio y teléfono): ninguna rota y todas del panel, pero la misma foto salía hasta cuatro veces en una página y casi cuatro de cada diez caían en un marco de pie que les cortaba los lados. El dueño aprobó tres arreglos.

- **Una foto, una vez por página.** El equipo tiene la misma foto en varios espacios del panel y usa fotos de la galería como portada de mensajes, eventos y tipos de célula. Ahora: la baraja (`useVida(salto, ocupadas)` en `lib/vida.js`) nunca reparte una foto que la página ya pinta en un lugar propio, y compara la foto, no el nombre del espacio; Nosotros y Voluntariado reparten todas sus fotos con `repartir` (quien pide primero se la queda; el siguiente recibe su segunda foto o, si no tiene, otra de la iglesia; la segunda foto de un departamento se omite si ya salió); la tira de álbumes del Inicio muestra los que traen una foto que aún no salió; y el mensaje abre con la foto del blog, con su portada una sola vez, entera, dentro del texto. Excepción a propósito: la portada del Inicio anuncia el próximo evento con su misma portada.
- **Las fotos locales van al final.** La baraja reparte primero todas las del panel y solo después las del proyecto; antes se mezclaban cuando el panel tenía menos de once.
- **El marco sigue a la foto.** Cada lugar declara dos proporciones en su hoja de estilos, `--ancha` y `--alta`, y `.s-foto` toma una u otra según `data-forma`. La forma la anota `useMarco` (`lib/formas.js`) cuando la foto carga y se recuerda en el navegador (`cdr:formas`), porque la API no dice cuánto mide cada foto; mientras no se sabe se supone ancha, que es lo que son nueve de cada diez. Un marco alto se acuesta con una foto horizontal (4/5 pasa a 5/4); los marcos con rótulo grande y las piezas chicas montadas sobre otra quedan cuadrados. En los collages la proporción va en la propiedad `forma` de `<Foto>`, y el mosaico reparte formas del lado de cada foto (en teléfono, de cuadrada a un poco alta, porque el rótulo ocupa casi todo un marco apaisado de 170 px).
- **Lo que no cambió.** Las aperturas y las escenas con texto encima siguen con su alto propio: ahí el recorte es arriba y abajo, no a los lados. Una foto vertical en un marco ancho (la fila de un evento) tampoco cambia.
- **Nombres del panel.** `knownSlots` dice dónde sale cada foto hoy («Foto que abre la página», «Misión y visión, foto grande», «segunda foto (opcional)») en vez de «fondo del encabezado» o «foto extra para el carrusel», y va en el orden del menú del sitio. Las claves no cambian: no hay nada que migrar.
- **Pruebas.** En `e2e/scene-modules.spec.js` (corre en CI): una foto sale una sola vez por página aunque el panel la tenga en varios espacios, y el marco es ancho para una horizontal y alto para una vertical.
- **Pendiente conocido.** Cada foto baja a tamaño completo aunque se pinte como miniatura (recorrer el Inicio en teléfono baja unos 5 MB). Falta generar versiones livianas al subir y regenerar las ya subidas.

## Correos y panel con la identidad del sitio — 1 de enero

El sitio público ya tenía su identidad; los correos y el panel seguían con
el navy y la letra del diseño anterior. Ahora comparten lo mismo.

### Correos (`backend/email/email.templates.go`)

- Página blanca, sin lienzo gris ni ficha con borde: el contenido va directo
  sobre la página. La foto (`email_fondo`) sigue arriba, limpia, con las
  cuatro esquinas de 18 px del sitio y solo el nombre encima.
- DM Sans con pesos 400 y 500, pedida al sitio con `@font-face` (la cargan
  Apple Mail y los clientes que aceptan letras remotas; el resto usa la del
  sistema). No hay negrita 700.
- Colores de `styles/sitio.css`: tinta `#171A22`, texto `#4E535E`, apagado
  `#666A75`, línea `#ECEDF0`. De noche, los de la versión oscura del sitio.
- El botón es la cápsula en tinta (`.s-cap`); de noche, clara.
- El azul `#295F9D` solo es el enlace y el filete a la izquierda de la nota.
  Nunca rellena un cajón; `TestEveryTemplateSharesTheSiteDesign` lo vigila,
  junto con que no vuelva el navy, el lienzo gris, Arimo ni la negrita.
- El texto de cada correo no cambió.

### Panel (`index.css`, `tailwind.config.js`, `layout/PanelShell.jsx`)

El panel conserva su lenguaje (blanco, DM Sans, líneas finas, sin cajas).
Solo cambia el color:

- La tinta es la del sitio. El color `bg` de Tailwind va por la variable
  `--bg-rgb`: vale el navy de siempre en todo el proyecto y `23 26 34`
  dentro de `.admin-shell` (y en `body:has(.admin-shell)`, por las ventanas).
- El azul del sitio aparece donde allá: el filete de la pestaña abierta, el
  enlace «Ver sitio» (`.panel-enlace`) y el foco del teclado y de los campos.
  Los botones siguen en tinta.
- Al cambiar `tailwind.config.js` hay que reiniciar el servidor de
  desarrollo: no vuelve a leer la configuración solo.
