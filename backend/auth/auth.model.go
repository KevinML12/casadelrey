package auth

import (
	"time"

	"gorm.io/gorm"
)

// User modelo de usuario
type User struct {
	gorm.Model
	Name                    string     `json:"name" gorm:"not null"`
	Email                   string     `json:"email" gorm:"unique;not null"`
	Password                string     `json:"-" gorm:"not null"` // "-" omite el campo en JSON
	SessionVersion          uint       `json:"-" gorm:"not null;default:0"`
	Role                    string     `json:"role" gorm:"default:member"`
	ResetToken              *string    `json:"-" gorm:"index"` // Token para reseteo de contraseña
	ResetTokenExpiry        *time.Time `json:"-"`              // Expiración del token de reseteo
	EmailVerified           bool       `json:"email_verified" gorm:"default:false"`
	VerificationToken       *string    `json:"-" gorm:"index"`
	VerificationTokenExpiry *time.Time `json:"-"`
	RefreshToken            *string    `json:"-" gorm:"index"`
	RefreshTokenExpiry      *time.Time `json:"-"`
	// Cambio de correo pendiente: el correo nuevo solo se aplica cuando su
	// dueno abre el enlace enviado a esa direccion (token guardado como hash).
	PendingEmail            *string    `json:"-" gorm:"size:254"`
	PendingEmailToken       *string    `json:"-" gorm:"index"`
	PendingEmailTokenExpiry *time.Time `json:"-"`
}
