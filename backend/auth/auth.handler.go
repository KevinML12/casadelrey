// Package auth maneja el registro, login y recuperación de contraseña.
package auth

import (
	"casadelrey/backend/email"
	"log"
	"net/http"
	"time"

	"github.com/google/uuid"
	"github.com/labstack/echo/v4"
	"gorm.io/gorm"
)

// Handler agrupa las dependencias necesarias para los endpoints de autenticación.
type Handler struct {
	DB *gorm.DB
}

// NewHandler crea una nueva instancia del handler de autenticación.
func NewHandler(db *gorm.DB) *Handler {
	return &Handler{DB: db}
}

// RegisterDisabled responde 403: el registro público está desactivado.
// Solo admin y líderes pueden crear usuarios desde sus paneles.
func (h *Handler) RegisterDisabled(c echo.Context) error {
	return c.JSON(http.StatusForbidden, map[string]string{
		"error": "El registro público está desactivado. Contacta a un líder o administrador para obtener tu cuenta.",
	})
}

// Register godoc
// POST /api/v1/auth/register
// Registra un nuevo usuario con nombre, email y contraseña hasheada (bcrypt).
func (h *Handler) Register(c echo.Context) error {
	type RegisterRequest struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Password string `json:"password"`
	}

	req := new(RegisterRequest)
	if err := c.Bind(req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Datos de entrada inválidos.",
		})
	}

	req.Email = NormalizeEmail(req.Email)
	// Validación básica de campos requeridos
	if req.Name == "" || req.Email == "" || !ValidNewPassword(req.Password) {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Nombre y email son requeridos. La contraseña debe tener entre 10 caracteres y 72 bytes.",
		})
	}

	// Verificar unicidad del email antes de crear el usuario
	var existing User
	if result := h.DB.Where("LOWER(email) = ?", req.Email).First(&existing); result.Error == nil {
		return c.JSON(http.StatusConflict, map[string]string{
			"error": "Este email ya está registrado.",
		})
	}

	// Hashear la contraseña con bcrypt (costo por defecto)
	hashedPassword, err := HashPassword(req.Password)
	if err != nil {
		log.Printf("[Auth] Error al hashear contraseña: %v", err)
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "Error interno al procesar la contraseña.",
		})
	}

	verificationToken := uuid.New().String()
	verificationExpiry := time.Now().Add(24 * time.Hour)

	user := User{
		Name:                    req.Name,
		Email:                   req.Email,
		Password:                hashedPassword,
		Role:                    "member", // Rol por defecto; solo admins pueden promover a otros
		VerificationToken:       ptr(HashToken(verificationToken)),
		VerificationTokenExpiry: &verificationExpiry,
	}

	// La cuenta y su correo de verificación (en lugar de bienvenida hasta que
	// verifique) se guardan juntos: el token en claro solo viaja en ese correo y
	// no hay reenvío, así que sin correo encolado la cuenta no podría activarse.
	if err := h.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&user).Error; err != nil {
			return err
		}
		return email.Enqueue(tx, email.Message{Key: "verify:" + HashToken(verificationToken), Kind: "verification", To: user.Email, Subject: "Verifica tu correo — Casa del Rey", HTML: email.GetVerificationEmailTemplate(user.Name, verificationToken), ExpiresAt: verificationExpiry})
	}); err != nil {
		log.Printf("[Auth] Error al crear usuario: %v", err)
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "No se pudo crear el usuario y preparar su correo.",
		})
	}

	return c.JSON(http.StatusCreated, map[string]interface{}{
		"message": "Usuario registrado. Revisa tu correo para verificar tu cuenta antes de iniciar sesión.",
		"user": map[string]interface{}{
			"id":    user.ID,
			"name":  user.Name,
			"email": user.Email,
			"role":  user.Role,
		},
	})
}

// Login godoc
// POST /api/v1/auth/login
// Autentica al usuario verificando email + contraseña y devuelve un JWT de 24h.
func (h *Handler) Login(c echo.Context) error {
	type LoginRequest struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}

	req := new(LoginRequest)
	if err := c.Bind(req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Datos de entrada inválidos.",
		})
	}

	var user User
	if result := h.DB.Where("LOWER(email) = ?", NormalizeEmail(req.Email)).First(&user); result.Error != nil {
		// Respuesta genérica: no revelar si el email existe o no
		return c.JSON(http.StatusUnauthorized, map[string]string{
			"error": "Credenciales inválidas.",
		})
	}

	// Comparar la contraseña del request con el hash almacenado
	if err := ComparePassword(user.Password, req.Password); err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{
			"error": "Credenciales inválidas.",
		})
	}

	// Bloquear login si el correo no está verificado
	if !user.EmailVerified {
		return c.JSON(http.StatusForbidden, map[string]string{
			"error": "Debes verificar tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.",
		})
	}

	// Generar el token JWT (Access Token válido por ej. 24h o 15m)
	token, err := GenerateJWT(user.ID, user.Name, user.Email, user.Role, user.SessionVersion)
	if err != nil {
		log.Printf("[Auth] Error al generar JWT: %v", err)
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "Error interno al generar el token de sesión.",
		})
	}

	// Generar Refresh Token (cadena aleatoria o UUID)
	refreshToken, err := GenerateSecureToken(32)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al generar refresh token."})
	}

	expiry := time.Now().Add(7 * 24 * time.Hour)
	result := h.DB.Model(&User{}).Where("id = ? AND session_version = ? AND role = ?", user.ID, user.SessionVersion, user.Role).Updates(map[string]interface{}{
		"refresh_token": HashToken(refreshToken), "refresh_token_expiry": expiry,
	})
	if result.Error != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "No se pudo guardar la sesión."})
	}
	if result.RowsAffected != 1 {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": "La cuenta cambió. Vuelve a iniciar sesión."})
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"token":         token,
		"refresh_token": refreshToken,
		"user": map[string]interface{}{
			"id":    user.ID,
			"name":  user.Name,
			"email": user.Email,
			"role":  user.Role,
		},
	})
}

// Refresh godoc
// POST /api/v1/auth/refresh
// Usa un refresh_token válido para emitir un nuevo JWT.
func (h *Handler) Refresh(c echo.Context) error {
	type RefreshRequest struct {
		RefreshToken string `json:"refresh_token"`
	}
	req := new(RefreshRequest)
	if err := c.Bind(req); err != nil || req.RefreshToken == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Refresh token requerido."})
	}

	var user User
	if result := h.DB.Where("refresh_token = ? OR (length(refresh_token) <> 64 AND refresh_token = ?)", HashToken(req.RefreshToken), req.RefreshToken).First(&user); result.Error != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": "Refresh token inválido."})
	}

	if user.RefreshTokenExpiry == nil || time.Now().After(*user.RefreshTokenExpiry) {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": "Refresh token expirado."})
	}

	// Generar nuevo JWT
	token, err := GenerateJWT(user.ID, user.Name, user.Email, user.Role, user.SessionVersion)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error interno al generar nuevo token."})
	}

	newRefreshToken, err := GenerateSecureToken(32)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "No se pudo renovar la sesión."})
	}
	expiry := time.Now().Add(7 * 24 * time.Hour)
	result := h.DB.Model(&User{}).Where("id = ? AND refresh_token = ? AND session_version = ? AND refresh_token_expiry > ?", user.ID, *user.RefreshToken, user.SessionVersion, time.Now()).Updates(map[string]interface{}{
		"refresh_token": HashToken(newRefreshToken), "refresh_token_expiry": expiry,
	})
	if result.Error != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "No se pudo renovar la sesión."})
	}
	if result.RowsAffected != 1 {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": "Refresh token inválido."})
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"token":         token,
		"refresh_token": newRefreshToken,
		"user": map[string]interface{}{
			"id":    user.ID,
			"name":  user.Name,
			"email": user.Email,
			"role":  user.Role,
		},
	})
}

// Logout revokes the opaque renewal credential and all access tokens issued
// for that session version. Missing/already revoked credentials are idempotent.
func (h *Handler) Logout(c echo.Context) error {
	var req struct {
		RefreshToken string `json:"refresh_token"`
	}
	if c.Bind(&req) != nil || len(req.RefreshToken) > 256 {
		return c.NoContent(http.StatusBadRequest)
	}
	if req.RefreshToken != "" {
		result := h.DB.Model(&User{}).Where("refresh_token = ? OR (length(refresh_token) <> 64 AND refresh_token = ?)", HashToken(req.RefreshToken), req.RefreshToken).Updates(map[string]interface{}{
			"refresh_token": nil, "refresh_token_expiry": nil, "session_version": gorm.Expr("session_version + 1"),
		})
		if result.Error != nil {
			return c.JSON(503, map[string]string{"error": "No se pudo cerrar la sesión en el servidor."})
		}
	}
	return c.NoContent(http.StatusNoContent)
}

// ForgotPassword godoc
// POST /api/v1/auth/forgot-password
// Genera un token de reseteo (UUID) y envía un email con el enlace.
// Siempre responde con el mismo mensaje para no revelar qué emails existen.
func (h *Handler) ForgotPassword(c echo.Context) error {
	type Request struct {
		Email string `json:"email"`
	}

	req := new(Request)
	if err := c.Bind(req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Datos de entrada inválidos.",
		})
	}

	// Respuesta genérica (security best practice: no revelar si el email existe)
	genericResponse := map[string]string{
		"message": "Si el email está registrado, recibirás instrucciones para restablecer tu contraseña.",
	}

	var user User
	if result := h.DB.Where("LOWER(email) = ?", NormalizeEmail(req.Email)).First(&user); result.Error != nil {
		return c.JSON(http.StatusOK, genericResponse)
	}

	// Crear token único (UUID v4) con expiración de 1 hora
	// En la base solo queda el hash: quien lea la tabla users no puede usarlo.
	resetToken := uuid.New().String()
	expiry := time.Now().Add(1 * time.Hour)

	if err := h.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&user).Updates(map[string]interface{}{"reset_token": HashToken(resetToken), "reset_token_expiry": expiry}).Error; err != nil {
			return err
		}
		return email.Enqueue(tx, email.Message{Key: "reset:" + HashToken(resetToken), Kind: "password_reset", To: user.Email, Subject: "Restablecer contraseña — Casa del Rey", HTML: email.GetPasswordResetTemplate(resetToken), ExpiresAt: expiry})
	}); err != nil {
		return c.JSON(500, map[string]string{"error": "No se pudo procesar la solicitud."})
	}

	return c.JSON(http.StatusOK, genericResponse)
}

// ResetPassword godoc
// POST /api/v1/auth/reset-password
// Valida el token de reseteo y actualiza la contraseña del usuario.
func (h *Handler) ResetPassword(c echo.Context) error {
	type Request struct {
		Token       string `json:"token"`
		NewPassword string `json:"newPassword"`
	}

	req := new(Request)
	if err := c.Bind(req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Datos de entrada inválidos.",
		})
	}

	if req.Token == "" || !ValidNewPassword(req.NewPassword) {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Token y nueva contraseña (entre 10 caracteres y 72 bytes) son requeridos.",
		})
	}

	var user User
	if result := h.DB.Where(TokenMatch("reset_token"), HashToken(req.Token), req.Token).First(&user); result.Error != nil || user.ResetToken == nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Token inválido o expirado.",
		})
	}

	// Verificar que el token no haya vencido
	if user.ResetTokenExpiry == nil || time.Now().After(*user.ResetTokenExpiry) {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Token inválido o expirado.",
		})
	}

	hashedPassword, err := HashPassword(req.NewPassword)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "Error interno al procesar la contraseña.",
		})
	}

	// Consume the reset token atomically and invalidate every previous session.
	result := h.DB.Model(&User{}).Where("id = ? AND reset_token = ? AND reset_token_expiry > ?", user.ID, *user.ResetToken, time.Now()).Updates(map[string]interface{}{
		"password": hashedPassword, "reset_token": nil, "reset_token_expiry": nil,
		"refresh_token": nil, "refresh_token_expiry": nil,
		"session_version": gorm.Expr("session_version + 1"),
	})
	if result.Error != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error interno al actualizar la contraseña."})
	}
	if result.RowsAffected != 1 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Token inválido o expirado."})
	}

	return c.JSON(http.StatusOK, map[string]string{
		"message": "Contraseña actualizada exitosamente. Ya puedes iniciar sesión.",
	})
}

// VerifyEmail godoc
// GET /api/v1/auth/verify-email?token=xxx
// Valida el token de verificación y marca el correo como verificado.
func (h *Handler) VerifyEmail(c echo.Context) error {
	token := c.QueryParam("token")
	if token == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Token de verificación requerido.",
		})
	}

	var user User
	if result := h.DB.Where(TokenMatch("verification_token"), HashToken(token), token).First(&user); result.Error != nil || user.VerificationToken == nil {
		// El mismo enlace /verify-email confirma tambien un cambio de correo.
		if h.DB.Where("pending_email_token = ?", HashToken(token)).First(&user).Error == nil {
			return h.confirmEmailChange(c, user)
		}
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Token inválido o expirado.",
		})
	}

	if user.VerificationTokenExpiry == nil || time.Now().After(*user.VerificationTokenExpiry) {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Token inválido o expirado.",
		})
	}

	// Consumo atomico: dos clics simultaneos no verifican dos veces.
	result := h.DB.Model(&User{}).Where("id = ? AND verification_token = ?", user.ID, *user.VerificationToken).Updates(map[string]interface{}{"email_verified": true, "verification_token": nil, "verification_token_expiry": nil})
	if result.Error != nil {
		log.Printf("[Auth] Error al verificar correo: %v", result.Error)
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "Error interno al verificar el correo.",
		})
	}
	if result.RowsAffected != 1 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Token inválido o expirado."})
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"message": "Correo verificado exitosamente. Ya puedes iniciar sesión.",
	})
}

func ptr(value string) *string { return &value }

// confirmEmailChange aplica el correo pendiente cuando su dueno abre el enlace.
// Cierra las sesiones abiertas: el JWT lleva el correo en sus claims.
func (h *Handler) confirmEmailChange(c echo.Context, user User) error {
	invalid := func() error {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Token inválido o expirado."})
	}
	if user.PendingEmail == nil || user.PendingEmailToken == nil || user.PendingEmailTokenExpiry == nil || time.Now().After(*user.PendingEmailTokenExpiry) {
		return invalid()
	}
	newEmail := NormalizeEmail(*user.PendingEmail)
	var taken User
	if h.DB.Where("LOWER(email) = ? AND id <> ?", newEmail, user.ID).First(&taken).Error == nil {
		return c.JSON(http.StatusConflict, map[string]string{"error": "Ese correo ya está en uso por otra cuenta."})
	}
	result := h.DB.Model(&User{}).Where("id = ? AND pending_email_token = ?", user.ID, *user.PendingEmailToken).Updates(map[string]interface{}{
		"email": newEmail, "email_verified": true,
		"pending_email": nil, "pending_email_token": nil, "pending_email_token_expiry": nil,
		"refresh_token": nil, "refresh_token_expiry": nil, "session_version": gorm.Expr("session_version + 1"),
	})
	if result.Error != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "No se pudo confirmar el correo."})
	}
	if result.RowsAffected != 1 {
		return invalid()
	}
	return c.JSON(http.StatusOK, map[string]string{"message": "Correo actualizado. Inicia sesión con tu nuevo correo."})
}
