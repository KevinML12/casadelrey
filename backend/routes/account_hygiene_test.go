package routes_test

import (
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net/http/httptest"
	"net/url"
	"regexp"
	"strings"
	"testing"
	"time"

	"casadelrey/backend/auth"
	"casadelrey/backend/models"

	"github.com/stretchr/testify/require"
)

// outboxHTML descifra el correo encolado con la misma derivacion de clave que
// email.cryptPayload, para leer el enlace que recibiria la persona.
func outboxHTML(t *testing.T, f *securityFixture, kind string) string {
	t.Helper()
	var row models.EmailMessage
	require.NoError(t, f.db.Where("kind = ?", kind).Order("id desc").First(&row).Error)
	sealed, err := base64.StdEncoding.DecodeString(row.Payload)
	require.NoError(t, err)
	key := sha256.Sum256([]byte("casadelrey/email-outbox/v1/regression-secret-only"))
	block, err := aes.NewCipher(key[:])
	require.NoError(t, err)
	gcm, err := cipher.NewGCM(block)
	require.NoError(t, err)
	plain, err := gcm.Open(nil, sealed[:gcm.NonceSize()], sealed[gcm.NonceSize():], nil)
	require.NoError(t, err)
	var body struct {
		HTML string `json:"html"`
	}
	require.NoError(t, json.Unmarshal(plain, &body))
	if body.HTML == "" {
		return string(plain)
	}
	return body.HTML
}

func tokenFrom(t *testing.T, html, pattern string) string {
	t.Helper()
	m := regexp.MustCompile(pattern).FindStringSubmatch(html)
	require.Len(t, m, 2, "el correo no trae el enlace esperado")
	token, err := url.PathUnescape(m[1])
	require.NoError(t, err)
	return token
}

func TestAccountEmailsAreNormalized(t *testing.T) {
	f := newSecurityFixture(t)

	// El admin crea una cuenta con espacios y mayusculas: se guarda canonica.
	create := map[string]string{"name": "  Persona Nueva ", "email": "  Persona.Nueva@Example.INVALID ", "password": "ValidPassword123!", "role": "member"}
	assertStatus(t, f.req(t, "POST", "/api/v1/admin/users", "admin", create), 201)
	var created models.User
	require.NoError(t, f.db.Where("name = ?", "Persona Nueva").First(&created).Error)
	require.Equal(t, "persona.nueva@example.invalid", created.Email)

	// El mismo correo con otra capitalizacion es un duplicado.
	create["email"] = "PERSONA.NUEVA@example.invalid"
	assertStatus(t, f.req(t, "POST", "/api/v1/admin/users", "admin", create), 409)

	// Cuentas antiguas guardadas con mayusculas siguen entrando, y el login
	// tolera espacios y mayusculas.
	legacy := f.users["member"]
	require.NoError(t, f.db.Model(&legacy).Update("email", "Member.Legacy@Example.Invalid").Error)
	login := map[string]string{"email": "  MEMBER.LEGACY@example.invalid ", "password": "InitialPassword123!"}
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/login", "", login), 200)

	// Olvide mi contrasena encuentra la cuenta sin importar mayusculas.
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/forgot-password", "", map[string]string{"email": " member.LEGACY@EXAMPLE.invalid"}), 200)
	require.NoError(t, f.db.First(&legacy, legacy.ID).Error)
	require.NotNil(t, legacy.ResetToken, "debio generarse un token de reseteo")

	// Voluntario -> usuario: el correo del formulario publico se normaliza.
	v := models.Volunteer{Name: "Voluntaria", Email: " Voluntaria@Example.INVALID", Status: "pendiente"}
	require.NoError(t, f.db.Create(&v).Error)
	assertStatus(t, f.req(t, "POST", fmt.Sprintf("/api/v1/admin/volunteers/%d/create-user", v.ID), "admin", map[string]string{"password": "ValidPassword123!"}), 201)
	var volunteerUser models.User
	require.NoError(t, f.db.Where("role = ? AND name = ?", "volunteer", "Voluntaria").First(&volunteerUser).Error)
	require.Equal(t, "voluntaria@example.invalid", volunteerUser.Email)
	v2 := models.Volunteer{Name: "Duplicada", Email: "VOLUNTARIA@example.invalid", Status: "pendiente"}
	require.NoError(t, f.db.Create(&v2).Error)
	assertStatus(t, f.req(t, "POST", fmt.Sprintf("/api/v1/admin/volunteers/%d/create-user", v2.ID), "admin", map[string]string{"password": "ValidPassword123!"}), 409)
}

func TestResetTokenIsHashedAtRestAndSingleUse(t *testing.T) {
	f := newSecurityFixture(t)
	u := f.users["member"]
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/forgot-password", "", map[string]string{"email": u.Email}), 200)

	token := tokenFrom(t, outboxHTML(t, f, "password_reset"), `/reset-password/([^"'<\s]+)`)
	require.NoError(t, f.db.First(&u, u.ID).Error)
	require.NotNil(t, u.ResetToken)
	require.Equal(t, auth.HashToken(token), *u.ResetToken, "la base debe guardar solo el hash")
	require.NotContains(t, *u.ResetToken, token)

	// El hash leido de la base no sirve como token.
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/reset-password", "", map[string]string{"token": *u.ResetToken, "newPassword": "OtherPassword123!"}), 400)

	reset := map[string]string{"token": token, "newPassword": "NewPassword123!"}
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/reset-password", "", reset), 200)
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/reset-password", "", reset), 400)
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/login", "", map[string]string{"email": u.Email, "password": "NewPassword123!"}), 200)
}

func TestLegacyPlaintextResetTokenStillWorksOnce(t *testing.T) {
	f := newSecurityFixture(t)
	u := f.users["member"]
	expiry := time.Now().Add(time.Hour)
	require.NoError(t, f.db.Model(&u).Updates(map[string]interface{}{"reset_token": "11111111-2222-4333-8444-555555555555", "reset_token_expiry": expiry}).Error)
	reset := map[string]string{"token": "11111111-2222-4333-8444-555555555555", "newPassword": "NewPassword123!"}
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/reset-password", "", reset), 200)
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/reset-password", "", reset), 400)
}

func TestVerificationTokenIsHashedAtRest(t *testing.T) {
	f := newSecurityFixture(t)
	create := map[string]string{"name": "Por verificar", "email": "verificar@example.invalid", "password": "ValidPassword123!", "role": "member"}
	assertStatus(t, f.req(t, "POST", "/api/v1/admin/users", "admin", create), 201)
	token := tokenFrom(t, outboxHTML(t, f, "verification"), `verify-email\?token=([^"'<\s&]+)`)
	token, err := url.QueryUnescape(token)
	require.NoError(t, err)

	var u models.User
	require.NoError(t, f.db.Where("email = ?", "verificar@example.invalid").First(&u).Error)
	require.NotNil(t, u.VerificationToken)
	require.Equal(t, auth.HashToken(token), *u.VerificationToken)

	// Antes de verificar no puede entrar.
	login := map[string]string{"email": "verificar@example.invalid", "password": "ValidPassword123!"}
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/login", "", login), 403)
	assertStatus(t, f.req(t, "GET", "/api/v1/auth/verify-email?token="+url.QueryEscape(*u.VerificationToken), "", nil), 400)
	assertStatus(t, f.req(t, "GET", "/api/v1/auth/verify-email?token="+url.QueryEscape(token), "", nil), 200)
	assertStatus(t, f.req(t, "GET", "/api/v1/auth/verify-email?token="+url.QueryEscape(token), "", nil), 400)
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/login", "", login), 200)
	require.False(t, strings.Contains(token, " "))
}

// La cuenta de un voluntario y su correo de verificacion se guardan juntos: el
// token en claro solo viaja en ese correo y no hay reenvio, asi que una cuenta
// sin correo encolado no podria activarse nunca.
func TestVolunteerAccountIsCreatedTogetherWithItsVerificationMail(t *testing.T) {
	f := newSecurityFixture(t)
	v := models.Volunteer{Name: "Servidora", Email: "Servidora@Example.INVALID", Status: "pendiente"}
	require.NoError(t, f.db.Create(&v).Error)
	path := fmt.Sprintf("/api/v1/admin/volunteers/%d/create-user", v.ID)
	body := map[string]string{"password": "ValidPassword123!"}

	// Si el correo no puede encolarse no queda cuenta ni cambia la solicitud,
	// y el mismo intento puede repetirse despues.
	require.NoError(t, f.db.Exec(`CREATE TRIGGER fail_mail BEFORE INSERT ON email_messages BEGIN SELECT RAISE(FAIL, 'simulated outbox failure'); END`).Error)
	assertStatus(t, f.req(t, "POST", path, "admin", body), 500)
	var n int64
	require.NoError(t, f.db.Model(&models.User{}).Where("email = ?", "servidora@example.invalid").Count(&n).Error)
	require.Zero(t, n)
	require.NoError(t, f.db.First(&v, v.ID).Error)
	require.Equal(t, "pendiente", v.Status)
	require.NoError(t, f.db.Exec(`DROP TRIGGER fail_mail`).Error)

	assertStatus(t, f.req(t, "POST", path, "admin", body), 201)
	var u models.User
	require.NoError(t, f.db.Where("email = ?", "servidora@example.invalid").First(&u).Error)
	require.Equal(t, "volunteer", u.Role)
	require.NoError(t, f.db.First(&v, v.ID).Error)
	require.Equal(t, "usuario_creado", v.Status)

	// Un solo correo, de tipo verificacion (carril prioritario de la bandeja)
	// y que vence junto con el token, no a los siete dias por defecto.
	var rows []models.EmailMessage
	require.NoError(t, f.db.Where("recipient = ?", "servidora@example.invalid").Find(&rows).Error)
	require.Len(t, rows, 1)
	require.Equal(t, "verification", rows[0].Kind)
	require.NotNil(t, u.VerificationTokenExpiry)
	require.WithinDuration(t, *u.VerificationTokenExpiry, rows[0].ExpiresAt, time.Second)

	// El enlace del correo activa la cuenta; el hash guardado en la base no.
	token := tokenFrom(t, outboxHTML(t, f, "verification"), `verify-email\?token=([^"'<\s&]+)`)
	token, err := url.QueryUnescape(token)
	require.NoError(t, err)
	require.NotNil(t, u.VerificationToken)
	require.Equal(t, auth.HashToken(token), *u.VerificationToken)
	login := map[string]string{"email": "servidora@example.invalid", "password": "ValidPassword123!"}
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/login", "", login), 403)
	assertStatus(t, f.req(t, "GET", "/api/v1/auth/verify-email?token="+url.QueryEscape(*u.VerificationToken), "", nil), 400)
	assertStatus(t, f.req(t, "GET", "/api/v1/auth/verify-email?token="+url.QueryEscape(token), "", nil), 200)
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/login", "", login), 200)
}

// El registro propio esta desactivado (la ruta responde 403), pero el handler
// se conserva: si vuelve a habilitarse debe crear la cuenta junto con su correo
// de verificacion, igual que las cuentas que crean el admin y el lider.
func TestRegisterHandlerCreatesAccountTogetherWithItsVerificationMail(t *testing.T) {
	f := newSecurityFixture(t)
	body := map[string]string{"name": "Persona", "email": " Persona@Example.INVALID ", "password": "ValidPassword123!"}
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/register", "", body), 403)

	register := func() *httptest.ResponseRecorder {
		data, err := json.Marshal(body)
		require.NoError(t, err)
		req := httptest.NewRequest("POST", "/", bytes.NewReader(data))
		req.Header.Set("Content-Type", "application/json")
		rec := httptest.NewRecorder()
		require.NoError(t, auth.NewHandler(f.db).Register(f.e.NewContext(req, rec)))
		return rec
	}

	// Si el correo no puede encolarse no queda cuenta y el intento puede repetirse.
	require.NoError(t, f.db.Exec(`CREATE TRIGGER fail_mail BEFORE INSERT ON email_messages BEGIN SELECT RAISE(FAIL, 'simulated outbox failure'); END`).Error)
	assertStatus(t, register(), 500)
	var n int64
	require.NoError(t, f.db.Model(&models.User{}).Where("email = ?", "persona@example.invalid").Count(&n).Error)
	require.Zero(t, n)
	require.NoError(t, f.db.Exec(`DROP TRIGGER fail_mail`).Error)

	assertStatus(t, register(), 201)
	var u models.User
	require.NoError(t, f.db.Where("email = ?", "persona@example.invalid").First(&u).Error)
	require.Equal(t, "member", u.Role)

	var rows []models.EmailMessage
	require.NoError(t, f.db.Where("recipient = ?", "persona@example.invalid").Find(&rows).Error)
	require.Len(t, rows, 1)
	require.Equal(t, "verification", rows[0].Kind)
	require.NotNil(t, u.VerificationTokenExpiry)
	require.WithinDuration(t, *u.VerificationTokenExpiry, rows[0].ExpiresAt, time.Second)

	token := tokenFrom(t, outboxHTML(t, f, "verification"), `verify-email\?token=([^"'<\s&]+)`)
	token, err := url.QueryUnescape(token)
	require.NoError(t, err)
	require.NotNil(t, u.VerificationToken)
	require.Equal(t, auth.HashToken(token), *u.VerificationToken)
	login := map[string]string{"email": "persona@example.invalid", "password": "ValidPassword123!"}
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/login", "", login), 403)
	assertStatus(t, f.req(t, "GET", "/api/v1/auth/verify-email?token="+url.QueryEscape(*u.VerificationToken), "", nil), 400)
	assertStatus(t, f.req(t, "GET", "/api/v1/auth/verify-email?token="+url.QueryEscape(token), "", nil), 200)
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/login", "", login), 200)
}

func TestEmailChangeRequiresConfirmationFromNewAddress(t *testing.T) {
	f := newSecurityFixture(t)
	// Una solicitud de voluntariado de otra persona, enlazada por correo.
	victim := models.Volunteer{Name: "Otra persona", Email: "victima@example.invalid", Phone: "PRIVATE_PHONE", Status: "pendiente"}
	require.NoError(t, f.db.Create(&victim).Error)

	// Un miembro escribe el correo de la victima en su perfil.
	res := f.req(t, "PUT", "/api/v1/profile", "member", map[string]string{"name": "Fixture member", "email": "VICTIMA@example.invalid"})
	assertStatus(t, res, 200)
	require.Contains(t, res.Body.String(), "pending_email")

	// El correo de la cuenta no cambio y no puede ver los datos ajenos.
	var u models.User
	require.NoError(t, f.db.First(&u, f.users["member"].ID).Error)
	require.Equal(t, "member@example.invalid", u.Email)
	me := f.req(t, "GET", "/api/v1/volunteer/me", "member", nil)
	require.NotContains(t, me.Body.String(), "PRIVATE_PHONE")

	// Solo quien abre el enlace enviado al correo nuevo aplica el cambio.
	token := tokenFrom(t, outboxHTML(t, f, "email_change"), `verify-email\?token=([^"'<\s&]+)`)
	token, err := url.QueryUnescape(token)
	require.NoError(t, err)
	require.NotNil(t, u.PendingEmailToken)
	require.Equal(t, auth.HashToken(token), *u.PendingEmailToken)
	assertStatus(t, f.req(t, "GET", "/api/v1/auth/verify-email?token="+url.QueryEscape(token), "", nil), 200)
	require.NoError(t, f.db.First(&u, u.ID).Error)
	require.Equal(t, "victima@example.invalid", u.Email)
	require.Nil(t, u.PendingEmail)
	// Las sesiones anteriores quedan cerradas (el JWT llevaba el correo viejo).
	assertStatus(t, f.req(t, "GET", "/api/v1/profile/goals", "member", nil), 401)
	assertStatus(t, f.req(t, "GET", "/api/v1/auth/verify-email?token="+url.QueryEscape(token), "", nil), 400)
}

func TestEmailChangeToTakenAddressIsRejected(t *testing.T) {
	f := newSecurityFixture(t)
	res := f.req(t, "PUT", "/api/v1/profile", "member", map[string]string{"email": "Admin@Example.Invalid"})
	assertStatus(t, res, 409)
}
