package email

import (
	"fmt"
	"html"
	"net/url"
	"strings"
	"time"

	"casadelrey/backend/config"
)

// Los correos llevan la identidad del sitio público (frontend/src/styles/
// sitio.css): DM Sans liviana, página blanca con tinta y un solo azul, que
// vive en el enlace y en el filete de la nota. Nunca en un cajón relleno.
//
// La escena es la misma de siempre: la fotografía que administra el equipo
// (email_fondo) arriba, sin nada encima de las caras, y debajo el titular,
// el texto y una sola acción. El contenido va directo sobre la página: no
// hay lienzo gris ni ficha con borde.
//
// Son claros por defecto y pasan a la versión de noche del sitio cuando el
// dispositivo está en modo oscuro. Los colores claros van en línea, porque
// así los lee cualquier cliente; los oscuros viven en una sola regla
// prefers-color-scheme, que aplican Apple Mail y los clientes que la
// respetan. Gmail no la respeta: muestra la versión clara o la invierte él.
//
// DM Sans se pide al sitio con @font-face. La cargan Apple Mail y los
// clientes que aceptan letras remotas; el resto cae en la letra del sistema
// con los mismos pesos (400 y 500). No hay negrita 700 en ningún bloque.
//
// Todas las plantillas se arman con los mismos bloques (mailLead, mailText,
// mailDetails, mailButton, mailLink, mailNote, mailCode). Un correo nuevo
// los reutiliza; no escribe estilos propios.
const (
	mailPage  = "#FFFFFF" // --pagina
	mailInk   = "#171A22" // --tinta: titulares, datos y el botón
	mailBody  = "#4E535E" // --callada: texto de lectura
	mailQuiet = "#666A75" // --apagada: texto secundario, 5.4:1 sobre blanco
	mailLine  = "#ECEDF0" // --linea: filo fino entre bloques
	mailSoft  = "#F6F7F9" // --suave: fondo del código
	mailBlue  = "#295F9D" // --azul: enlaces y el filete de la nota
	mailOnInk = "#FFFFFF" // texto del botón

	darkPage  = "#0D0F14"
	darkInk   = "#ECEEF2"
	darkBody  = "#B4B8C2"
	darkQuiet = "#9FA4AF"
	darkLine  = "#23262E"
	darkSoft  = "#14171D"
	darkLink  = "#8DBDEB" // --enlace de noche

	mailFont = "'DM Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
)

func baseURL() string {
	if config.AppConfig != nil && config.AppConfig.ClientURL != "" {
		return strings.TrimRight(config.AppConfig.ClientURL, "/")
	}
	return "https://casadelreyhue.vercel.app"
}

// Cada clase m-* marca un color que cambia en modo oscuro. El bloque lleva
// su color claro en línea y la clase; la regla de abajo lo sustituye. El
// filete azul de la nota no lleva clase: es el mismo de día y de noche.
const darkRules = `.m-page{background:` + darkPage + `!important}.m-line{border-color:` + darkLine + `!important}.m-ink{color:` + darkInk + `!important}.m-body{color:` + darkBody + `!important}.m-quiet{color:` + darkQuiet + `!important}.m-link{color:` + darkLink + `!important}.m-btn{background:` + darkInk + `!important}.m-btn-text{color:` + darkPage + `!important}.m-code{background:` + darkSoft + `!important;color:` + darkInk + `!important}`

// La letra va dentro de @media screen: el Outlook de escritorio no la
// entiende y, sin ese cerco, cambia todo el correo a Times New Roman.
const fontRules = `@media screen{@font-face{font-family:'DM Sans';font-style:normal;font-weight:400;src:url('{{SITE}}/fonts/DMSans-400.woff2') format('woff2')}@font-face{font-family:'DM Sans';font-style:normal;font-weight:500;src:url('{{SITE}}/fonts/DMSans-500.woff2') format('woff2')}}`

const shellMarkup = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>{{TITLE}} — Casa del Rey</title>
<style>:root{color-scheme:light dark;supported-color-schemes:light dark}` + fontRules + `@media(max-width:600px){.mail-outside{padding:12px 14px 22px!important}.mail-scene{height:196px!important;padding:16px 16px!important}.mail-title{font-size:25px!important}.mail-body{padding:24px 4px 28px!important}.mail-foot{padding:18px 4px 4px!important}.mail-action{display:block!important;text-align:center!important}}@media(prefers-color-scheme:dark){` + darkRules + `}</style>
<!--[if mso]><style>body,table,td,p,a,h1,span,strong{font-family:Arial,Helvetica,sans-serif!important}</style><![endif]--></head>
<body class="m-page m-body" style="margin:0;padding:0;background:{{PAGE}};font-family:{{FONT}};color:{{BODY}}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">{{PREHEADER}}</div>
<table role="presentation" class="m-page" width="100%" cellpadding="0" cellspacing="0" bgcolor="{{PAGE}}" style="background:{{PAGE}}"><tr><td class="mail-outside" align="center" style="padding:28px 20px 34px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td class="mail-scene" height="232" valign="top" background="__CDR_EMAIL_BG__" bgcolor="#1B1E26" style="height:232px;padding:18px 20px;background-color:#1B1E26;background-image:linear-gradient(to bottom,rgba(6,8,14,.5) 0%,rgba(6,8,14,0) 46%),url('__CDR_EMAIL_BG__');background-position:center 40%;background-size:cover;background-repeat:no-repeat;border-radius:18px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td><img src="{{SITE}}/logo.png" width="30" height="30" alt="" style="display:block"></td><td style="padding-left:10px;font-family:{{FONT}};font-size:15px;font-weight:500;letter-spacing:-.1px;color:#FFFFFF;text-shadow:0 1px 3px rgba(6,8,14,.6)">Casa del Rey</td></tr></table></td></tr>
<tr><td class="mail-body m-body" style="padding:30px 6px 32px;font-family:{{FONT}};font-size:16px;line-height:1.65;color:{{BODY}};overflow-wrap:anywhere;word-break:break-word"><h1 class="mail-title m-ink" style="margin:0 0 16px;font-family:{{FONT}};font-size:28px;line-height:1.15;font-weight:500;letter-spacing:-.6px;color:{{INK}}">{{TITLE}}</h1>{{CONTENT}}</td></tr>
<tr><td class="mail-foot m-quiet m-line" style="padding:20px 6px 4px;border-top:1px solid {{LINE}};font-family:{{FONT}};font-size:13px;line-height:1.7;color:{{QUIET}}">Casa del Rey · Huehuetenango<br>Recibes este mensaje por una solicitud o por tu cuenta en el sitio.<br><a class="m-link" href="{{SITE}}" style="color:{{BLUE}};text-decoration:underline">Visitar Casa del Rey</a></td></tr>
</table></td></tr></table></body></html>`

// emailShell arma el correo completo: la escena con la fotografía que
// administra el equipo (email_fondo) y, debajo, el titular y el contenido.
// title y preheader llegan como texto; content, como HTML ya armado con los
// bloques de este archivo.
func emailShell(title, preheader, content string) string {
	return strings.NewReplacer(
		"{{TITLE}}", html.EscapeString(title),
		"{{PREHEADER}}", html.EscapeString(preheader),
		"{{CONTENT}}", content,
		"{{SITE}}", html.EscapeString(baseURL()),
		"{{PAGE}}", mailPage, "{{LINE}}", mailLine, "{{BLUE}}", mailBlue,
		"{{INK}}", mailInk, "{{BODY}}", mailBody, "{{QUIET}}", mailQuiet, "{{FONT}}", mailFont,
	).Replace(shellMarkup)
}

// ── Bloques ──────────────────────────────────────────────────────────────
// Reciben texto y lo escapan, salvo mailText, que recibe HTML para poder
// resaltar un dato: quien lo llama escapa lo que venga de fuera.

// mailLead es el saludo. Sin nombre no se escribe.
func mailLead(name string) string {
	if strings.TrimSpace(name) == "" {
		return ""
	}
	return fmt.Sprintf(`<p class="m-ink" style="margin:0 0 10px;font-size:16px;font-weight:500;color:%s">Hola, %s</p>`, mailInk, html.EscapeString(strings.TrimSpace(name)))
}

func mailText(markup string) string {
	return fmt.Sprintf(`<p class="m-body" style="margin:0 0 14px;color:%s">%s</p>`, mailBody, markup)
}

// mailStrong resalta un dato con la tinta y el peso 500, no con negrita.
func mailStrong(text string) string {
	return fmt.Sprintf(`<strong class="m-ink" style="font-weight:500;color:%s">%s</strong>`, mailInk, html.EscapeString(text))
}

func mailQuietText(text string) string {
	return fmt.Sprintf(`<span class="m-quiet" style="color:%s">%s</span>`, mailQuiet, html.EscapeString(text))
}

// mailDetails lista datos (evento, fecha, monto) con un filo fino entre
// filas. Una fila sin valor no se escribe.
func mailDetails(rows ...[2]string) string {
	var out strings.Builder
	for _, row := range rows {
		if strings.TrimSpace(row[1]) == "" {
			continue
		}
		fmt.Fprintf(&out, `<tr><td class="m-quiet m-line" width="34%%" valign="top" style="padding:12px 12px 12px 0;border-top:1px solid %s;font-size:13px;line-height:1.5;color:%s">%s</td><td class="m-ink m-line" valign="top" style="padding:12px 0;border-top:1px solid %s;font-size:15px;line-height:1.5;font-weight:500;color:%s">%s</td></tr>`,
			mailLine, mailQuiet, html.EscapeString(row[0]), mailLine, mailInk, html.EscapeString(row[1]))
	}
	if out.Len() == 0 {
		return ""
	}
	return fmt.Sprintf(`<table role="presentation" class="m-line" width="100%%" cellpadding="0" cellspacing="0" style="margin:20px 0;border-bottom:1px solid %s;font-family:%s">%s</table>`, mailLine, mailFont, out.String())
}

// mailButton es la única acción del correo: la cápsula en tinta del sitio,
// que de noche se vuelve clara. El azul no rellena botones.
func mailButton(label, link string) string {
	return fmt.Sprintf(`<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 6px"><tr><td class="m-btn" align="center" bgcolor="%s" style="background-color:%s;border-radius:999px"><a class="mail-action m-btn-text" href="%s" style="display:inline-block;padding:13px 26px;font-family:%s;font-size:15px;font-weight:500;color:%s;text-decoration:none">%s</a></td></tr></table>`,
		mailInk, mailInk, html.EscapeString(link), mailFont, mailOnInk, html.EscapeString(label))
}

// mailLink repite el enlace del botón como texto, para copiarlo. Va en el
// azul de los enlaces.
func mailLink(link string) string {
	return fmt.Sprintf(`<p class="m-quiet" style="margin:14px 0 0;font-size:13px;line-height:1.55;color:%s">Si el botón no abre, copia este enlace:<br><span class="m-link" style="color:%s;word-break:break-all">%s</span></p>`, mailQuiet, mailBlue, html.EscapeString(link))
}

// mailNote es el aviso secundario (vencimiento, qué hacer si no fuiste tú).
// Lleva el filete azul del sitio a la izquierda, como sus citas.
func mailNote(text string) string {
	return fmt.Sprintf(`<p class="m-quiet" style="margin:24px 0 0;padding:1px 0 1px 14px;border-left:2px solid %s;font-size:14px;line-height:1.55;color:%s">%s</p>`, mailBlue, mailQuiet, html.EscapeString(text))
}

// mailCode muestra un código para copiar a mano.
func mailCode(code string) string {
	return fmt.Sprintf(`<p class="m-code" style="margin:18px 0;padding:15px 18px;background-color:%s;border-radius:12px;font-family:Menlo,Consolas,monospace;font-size:16px;line-height:1.5;color:%s;word-break:break-all">%s</p>`, mailSoft, mailInk, html.EscapeString(code))
}

// ── Cuenta ───────────────────────────────────────────────────────────────

// GetVerificationEmailTemplate confirma el correo de una cuenta nueva.
func GetVerificationEmailTemplate(name, token string) string {
	link := fmt.Sprintf("%s/verify-email?token=%s", baseURL(), url.QueryEscape(token))
	return emailShell("Confirma tu correo", "Un paso para activar tu cuenta en Casa del Rey.",
		mailLead(name)+
			mailText("Para activar tu cuenta en Casa del Rey, confirma que este correo es tuyo.")+
			mailButton("Confirmar mi correo", link)+
			mailLink(link)+
			mailNote("El enlace vence en 24 horas. Si no creaste esta cuenta, ignora este mensaje."))
}

// GetEmailChangeTemplate confirma el correo nuevo de una cuenta que ya
// existe. Llega a la dirección nueva; la cuenta no cambia hasta confirmar.
func GetEmailChangeTemplate(name, token string) string {
	link := fmt.Sprintf("%s/verify-email?token=%s", baseURL(), url.QueryEscape(token))
	return emailShell("Confirma tu nuevo correo", "Confirma el cambio de correo de tu cuenta.",
		mailLead(name)+
			mailText("Pediste usar esta dirección en tu cuenta de Casa del Rey. Confirma el cambio para empezar a entrar con ella.")+
			mailButton("Confirmar el cambio", link)+
			mailLink(link)+
			mailNote("El enlace vence en 24 horas. Si no pediste este cambio, ignora este mensaje: la cuenta sigue con su correo anterior."))
}

// GetPasswordResetTemplate lleva a crear una contraseña nueva.
func GetPasswordResetTemplate(token string) string {
	link := fmt.Sprintf("%s/reset-password/%s", baseURL(), url.PathEscape(token))
	return emailShell("Restablece tu contraseña", "Enlace para crear una contraseña nueva.",
		mailText("Recibimos una solicitud para cambiar la contraseña de tu cuenta.")+
			mailButton("Crear una contraseña nueva", link)+
			mailLink(link)+
			mailNote("El enlace vence en 1 hora. Si no fuiste tú, ignora este mensaje: tu contraseña no cambia."))
}

// ── Pagos y donaciones ───────────────────────────────────────────────────

// Cada estado tiene su titular y su explicación. Las explicaciones dicen
// solo lo que el sistema sabe: un pago pendiente no está confirmado.
var paymentStates = map[string][2]string{
	"pendiente":            {"Recibimos tu comprobante", "El pago está pendiente de revisión por el equipo."},
	"verificado":           {"Tu pago quedó verificado", "El equipo verificó tu pago correctamente."},
	"rechazado":            {"Tu comprobante necesita una corrección", "No pudimos verificar el comprobante. Puedes corregirlo desde el enlace seguro."},
	"revertido":            {"Tu pago volvió a revisión", "El equipo volvió a poner tu pago en revisión. Todavía no está confirmado."},
	"presencial_recibida":  {"Recibimos tu aporte", "El equipo registró la recepción de tu aporte en persona. Gracias por tu generosidad."},
	"presencial_revertida": {"Tu aporte volvió a pendiente", "El equipo devolvió tu aporte en persona al estado pendiente. Su recepción no está confirmada."},
	"presencial":           {"Registramos tu intención de donar", "Registramos tu intención de donar en persona. El importe todavía no se considera recibido."},
}

// GetPaymentUpdateTemplate avisa de un cambio en un pago o una donación.
// No adjunta comprobantes ni muestra referencias de almacenamiento.
func GetPaymentUpdateTemplate(name, contextLabel, state string, amount float64, reason, actionURL string) string {
	text, known := paymentStates[state]
	if !known {
		text = [2]string{"Actualización de tu pago", "Hubo un cambio en el estado de tu pago."}
	}
	content := mailLead(name) + mailText(text[1]) + mailDetails(
		[2]string{"Concepto", contextLabel},
		[2]string{"Monto", fmt.Sprintf("Q%.2f", amount)},
		[2]string{"Motivo", reason},
	)
	if actionURL != "" {
		label := "Revisar y continuar"
		if state == "rechazado" {
			label = "Corregir el comprobante"
		}
		content += mailButton(label, actionURL)
	}
	return emailShell(text[0], text[1], content)
}

// ── Eventos ──────────────────────────────────────────────────────────────

var spanishMonths = []string{"enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"}

// SpanishDate escribe una fecha como «8 de noviembre», con «de 2026» si se
// pide el año. Los formatos de time llevan los meses en inglés.
func SpanishDate(t time.Time, withYear bool) string {
	text := fmt.Sprintf("%d de %s", t.Day(), spanishMonths[int(t.Month())-1])
	if withYear {
		text += fmt.Sprintf(" de %d", t.Year())
	}
	return text
}

// GetEventRegistrationTemplate confirma una inscripción, o avisa de que su
// pago sigue en revisión.
func GetEventRegistrationTemplate(name, title, date, eventTime, location, status string, count int) string {
	headline, state := "Tu inscripción está confirmada", "Tu lugar en el evento quedó confirmado."
	if status == "pendiente" {
		headline, state = "Recibimos tu inscripción", "El pago está pendiente de revisión; todavía no está confirmado."
	}
	when := date
	if parsed, err := time.Parse("2006-01-02", date); err == nil {
		when = SpanishDate(parsed, true)
	}
	return emailShell(headline, state,
		mailLead(name)+mailText(state)+mailDetails(
			[2]string{"Evento", title},
			[2]string{"Fecha", when},
			[2]string{"Hora", eventTime},
			[2]string{"Lugar", location},
			[2]string{"Asistentes", fmt.Sprint(count)},
		)+mailButton("Ver eventos", baseURL()+"/events"))
}

// GetCancellationTemplate entrega el código para cancelar una inscripción.
func GetCancellationTemplate(token string) string {
	return emailShell("Código para cancelar", "Código de un solo uso para cancelar tu inscripción.",
		mailText("Copia este código en el formulario del evento. Vence en 15 minutos y solo sirve una vez.")+
			mailCode(token)+
			mailNote("Si no lo pediste, ignora este mensaje. Cancelar una inscripción no procesa una devolución bancaria."))
}

// GetEventCancelledTemplate confirma que la inscripción quedó cancelada.
func GetEventCancelledTemplate(title string) string {
	return emailShell("Inscripción cancelada", "Tu inscripción quedó cancelada.",
		mailText("Se canceló tu inscripción a "+mailStrong(title)+".")+
			mailNote("Si hiciste un depósito, coordina con el equipo cualquier devolución. Esta cancelación no mueve dinero."))
}

// ── Oración ──────────────────────────────────────────────────────────────

// GetWeeklyPetitionsDigestTemplate arma el correo semanal para los
// intercesores (líderes y administradores) con las peticiones de la semana.
func GetWeeklyPetitionsDigestTemplate(weekStart, weekEnd string, petitions []struct {
	Name    string
	Subject string
	Message string
}) string {
	period := mailText(mailQuietText(weekStart + " — " + weekEnd))
	if len(petitions) == 0 {
		return emailShell("Peticiones de la semana", "No hubo peticiones esta semana.",
			period+mailText("No hubo peticiones esta semana."))
	}
	var rows strings.Builder
	for _, p := range petitions {
		fmt.Fprintf(&rows, `<tr><td class="m-line" style="padding:14px 0;border-top:1px solid %s"><p class="m-ink" style="margin:0 0 4px;font-size:15px;font-weight:500;color:%s">%s <span class="m-quiet" style="font-weight:400;color:%s">· %s</span></p><p class="m-body" style="margin:0;color:%s">%s</p></td></tr>`,
			mailLine, mailInk, html.EscapeString(p.Name), mailQuiet, html.EscapeString(p.Subject), mailBody, html.EscapeString(p.Message))
	}
	return emailShell("Peticiones de la semana", "Para orar e interceder esta semana.",
		period+
			mailText("Para orar e interceder esta semana:")+
			fmt.Sprintf(`<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:4px 0 0;font-family:%s">%s</table>`, mailFont, rows.String()))
}

// ── Servicio ─────────────────────────────────────────────────────────────

// GetServiceCheckTemplate es una comprobación de entrega. Nunca afirma que
// exista un pago o una inscripción.
func GetServiceCheckTemplate() string {
	return emailShell("Comprobación del correo", "Prueba del servicio de notificaciones.",
		mailText("Esta es una comprobación del servicio de notificaciones de Casa del Rey.")+
			mailText("No registra donaciones, pagos ni inscripciones. Sirve para revisar cómo se ve y cómo llega el mensaje a este buzón.")+
			mailButton("Visitar Casa del Rey", baseURL()))
}
