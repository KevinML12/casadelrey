package email

import (
	"fmt"
	"html"
	"net/url"
	"strings"
	"time"

	"casadelrey/backend/config"
)

// Los correos comparten una sola escena: la fotografía a color arriba, sin
// nada encima de las caras, y debajo el contenido con un titular, el texto y
// una sola acción.
//
// Son claros por defecto, como el panel de administración (lienzo bg-paper,
// ficha blanca, tinta navy, botón navy), y pasan a la versión oscura del
// sitio cuando el dispositivo está en modo oscuro: lienzo navy, el ahumado
// del cristal sin desenfoque (--glass-dark-flat en index.css), texto blanco
// y botón blanco. Los colores claros van en línea, porque así los lee
// cualquier cliente; los oscuros viven en una sola regla
// prefers-color-scheme, que aplican Apple Mail y los clientes que la
// respetan. Gmail no la respeta y muestra la versión clara.
//
// Todas las plantillas se arman con los mismos bloques (mailLead, mailText,
// mailDetails, mailButton, mailLink, mailNote, mailCode). Un correo nuevo
// los reutiliza; no escribe estilos propios.
const (
	mailCanvas = "#F2F5FA" // bg-paper: el lienzo del panel
	mailPanel  = "#FFFFFF" // la ficha
	mailLine   = "#DFE5EE" // filo fino entre bloques
	mailInk    = "#0A1526" // --bg: titulares, datos y el botón
	mailBody   = "#27344A" // texto de lectura
	mailQuiet  = "#5A667B" // texto secundario: 5.9:1 sobre blanco
	mailOnInk  = "#FFFFFF" // texto del botón

	darkCanvas = "#0A1526" // --bg: el lienzo del sitio
	darkPanel  = "#0F192B" // --glass-dark-flat: cristal ahumado sin desenfoque
	darkLine   = "#27334A"
	darkInk    = "#FFFFFF"
	darkBody   = "#DDE2EA"
	darkQuiet  = "#A9B1C0" // 8:1 sobre el panel oscuro

	mailFont = "Arimo,Arial,Helvetica,sans-serif"
)

func baseURL() string {
	if config.AppConfig != nil && config.AppConfig.ClientURL != "" {
		return strings.TrimRight(config.AppConfig.ClientURL, "/")
	}
	return "https://casadelreyhue.vercel.app"
}

// Cada clase m-* marca un color que cambia en modo oscuro. El bloque lleva
// su color claro en línea y la clase; la regla de abajo lo sustituye.
const darkRules = `.m-canvas{background:` + darkCanvas + `!important}.m-panel{background:` + darkPanel + `!important;border-color:` + darkLine + `!important}.m-line{border-color:` + darkLine + `!important}.m-ink{color:` + darkInk + `!important}.m-body{color:` + darkBody + `!important}.m-quiet{color:` + darkQuiet + `!important}.m-btn{background:` + darkInk + `!important}.m-btn-text{color:` + darkCanvas + `!important}.m-code{background:` + darkCanvas + `!important;border-color:` + darkLine + `!important;color:` + darkInk + `!important}`

const shellMarkup = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>{{TITLE}} — Casa del Rey</title>
<style>:root{color-scheme:light dark;supported-color-schemes:light dark}@media(max-width:600px){.mail-outside{padding:14px 10px!important}.mail-scene{height:188px!important;padding:16px 18px!important}.mail-title{font-size:24px!important}.mail-body{padding:22px 20px 26px!important}.mail-foot{padding:18px 20px 4px!important}.mail-action{display:block!important;text-align:center!important}}@media(prefers-color-scheme:dark){` + darkRules + `}</style></head>
<body class="m-canvas m-body" style="margin:0;padding:0;background:{{CANVAS}};font-family:{{FONT}};color:{{BODY}}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">{{PREHEADER}}</div>
<table role="presentation" class="m-canvas" width="100%" cellpadding="0" cellspacing="0" bgcolor="{{CANVAS}}" style="background:{{CANVAS}}"><tr><td class="mail-outside" align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td class="mail-scene m-line" height="240" valign="top" background="__CDR_EMAIL_BG__" bgcolor="#17243A" style="height:240px;padding:20px 26px;background-color:#17243A;background-image:linear-gradient(to bottom,rgba(10,21,38,.42) 0%,rgba(10,21,38,0) 44%),url('__CDR_EMAIL_BG__');background-position:center 40%;background-size:cover;background-repeat:no-repeat;border:1px solid {{LINE}};border-bottom:0;border-radius:20px 20px 0 0"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#0A1526;border-radius:12px;padding:7px"><img src="{{SITE}}/logo.png" width="32" height="32" alt="" style="display:block"></td><td style="padding-left:11px;font-family:{{FONT}};font-size:15px;font-weight:700;color:#FFFFFF;text-shadow:0 1px 3px rgba(10,21,38,.7)">Casa del Rey</td></tr></table></td></tr>
<tr><td class="mail-body m-panel m-body" bgcolor="{{PANEL}}" style="background-color:{{PANEL}};border:1px solid {{LINE}};border-top:0;border-radius:0 0 20px 20px;padding:26px 28px 30px;font-family:{{FONT}};font-size:16px;line-height:1.6;color:{{BODY}};overflow-wrap:anywhere;word-break:break-word"><h1 class="mail-title m-ink" style="margin:0 0 16px;font-family:{{FONT}};font-size:27px;line-height:1.18;font-weight:700;letter-spacing:-0.01em;color:{{INK}}">{{TITLE}}</h1>{{CONTENT}}</td></tr>
<tr><td class="mail-foot m-quiet" style="padding:20px 28px 4px;font-family:{{FONT}};font-size:12px;line-height:1.7;color:{{QUIET}}">Casa del Rey · Huehuetenango<br>Recibes este mensaje por una solicitud o por tu cuenta en el sitio.<br><a class="m-ink" href="{{SITE}}" style="color:{{INK}};text-decoration:underline">Visitar Casa del Rey</a></td></tr>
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
		"{{CANVAS}}", mailCanvas, "{{PANEL}}", mailPanel, "{{LINE}}", mailLine,
		"{{INK}}", mailInk, "{{BODY}}", mailBody, "{{QUIET}}", mailQuiet, "{{FONT}}", mailFont,
	).Replace(shellMarkup)
}

// ── Bloques ──────────────────────────────────────────────────────────────
// Reciben texto y lo escapan, salvo mailText, que recibe HTML para poder
// llevar un dato en negrita: quien lo llama escapa lo que venga de fuera.

// mailLead es el saludo. Sin nombre no se escribe.
func mailLead(name string) string {
	if strings.TrimSpace(name) == "" {
		return ""
	}
	return fmt.Sprintf(`<p class="m-ink" style="margin:0 0 12px;font-size:16px;font-weight:700;color:%s">Hola, %s</p>`, mailInk, html.EscapeString(strings.TrimSpace(name)))
}

func mailText(markup string) string {
	return fmt.Sprintf(`<p class="m-body" style="margin:0 0 14px;color:%s">%s</p>`, mailBody, markup)
}

func mailStrong(text string) string {
	return fmt.Sprintf(`<strong class="m-ink" style="color:%s">%s</strong>`, mailInk, html.EscapeString(text))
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
		fmt.Fprintf(&out, `<tr><td class="m-quiet m-line" width="34%%" valign="top" style="padding:11px 12px 11px 0;border-top:1px solid %s;font-size:13px;line-height:1.5;color:%s">%s</td><td class="m-ink m-line" valign="top" style="padding:11px 0;border-top:1px solid %s;font-size:15px;line-height:1.5;font-weight:700;color:%s">%s</td></tr>`,
			mailLine, mailQuiet, html.EscapeString(row[0]), mailLine, mailInk, html.EscapeString(row[1]))
	}
	if out.Len() == 0 {
		return ""
	}
	return fmt.Sprintf(`<table role="presentation" class="m-line" width="100%%" cellpadding="0" cellspacing="0" style="margin:18px 0;border-bottom:1px solid %s;font-family:%s">%s</table>`, mailLine, mailFont, out.String())
}

// mailButton es la única acción del correo: navy sobre la ficha clara,
// como el botón principal del panel; blanca en modo oscuro, como en el sitio.
func mailButton(label, link string) string {
	return fmt.Sprintf(`<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 6px"><tr><td class="m-btn" align="center" bgcolor="%s" style="background-color:%s;border-radius:999px"><a class="mail-action m-btn-text" href="%s" style="display:inline-block;padding:14px 30px;font-family:%s;font-size:15px;font-weight:700;color:%s;text-decoration:none">%s</a></td></tr></table>`,
		mailInk, mailInk, html.EscapeString(link), mailFont, mailOnInk, html.EscapeString(label))
}

// mailLink repite el enlace del botón como texto, para copiarlo.
func mailLink(link string) string {
	return fmt.Sprintf(`<p class="m-quiet" style="margin:14px 0 0;font-size:13px;line-height:1.55;color:%s">Si el botón no abre, copia este enlace:<br><span class="m-ink" style="color:%s;word-break:break-all">%s</span></p>`, mailQuiet, mailInk, html.EscapeString(link))
}

// mailNote es el aviso secundario (vencimiento, qué hacer si no fuiste tú).
func mailNote(text string) string {
	return fmt.Sprintf(`<p class="m-quiet m-line" style="margin:20px 0 0;padding-top:16px;border-top:1px solid %s;font-size:14px;line-height:1.55;color:%s">%s</p>`, mailLine, mailQuiet, html.EscapeString(text))
}

// mailCode muestra un código para copiar a mano.
func mailCode(code string) string {
	return fmt.Sprintf(`<p class="m-code" style="margin:18px 0;padding:15px 18px;background-color:%s;border:1px solid %s;border-radius:12px;font-family:Menlo,Consolas,monospace;font-size:16px;line-height:1.5;color:%s;word-break:break-all">%s</p>`, mailCanvas, mailLine, mailInk, html.EscapeString(code))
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
		fmt.Fprintf(&rows, `<tr><td class="m-line" style="padding:14px 0;border-top:1px solid %s"><p class="m-ink" style="margin:0 0 4px;font-size:15px;font-weight:700;color:%s">%s <span class="m-quiet" style="font-weight:400;color:%s">· %s</span></p><p class="m-body" style="margin:0;color:%s">%s</p></td></tr>`,
			mailLine, mailInk, html.EscapeString(p.Name), mailQuiet, html.EscapeString(p.Subject), mailBody, html.EscapeString(p.Message))
	}
	return emailShell("Peticiones de la semana", "Para orar e interceder esta semana.",
		period+
			mailText("Para orar e interceder esta semana:")+
			fmt.Sprintf(`<table role="presentation" class="m-line" width="100%%" cellpadding="0" cellspacing="0" style="margin:4px 0 0;border-bottom:1px solid %s;font-family:%s">%s</table>`, mailLine, mailFont, rows.String()))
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
