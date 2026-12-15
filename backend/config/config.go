// Package config gestiona la carga y validación de variables de entorno.
// Expone AppConfig como singleton global para compatibilidad con paquetes
// que lo referencian directamente (ej: auth.service.go).
package config

import (
	"log"
	"os"
)

// Config agrupa toda la configuración de la aplicación, cargada
// desde variables de entorno o desde un archivo .env en desarrollo.
type Config struct {
	DatabaseURL   string // Requerida: URL de conexión a PostgreSQL
	JWTSecret     string // Requerida: clave secreta para firmar tokens JWT
	ClientURL     string // URL del frontend (para CORS dinámico)
	BrevoKey      string // Clave API de Brevo (envío de emails transaccionales)
	MailFromEmail string
	MailFromName  string
	MailReplyTo   string
	SupabaseURL   string // URL de Supabase (si se usa como proveedor de auth)
	SupabaseKey   string // Clave de Supabase
	Port          string // Puerto HTTP del servidor (default: 8080)
	BaseURL       string // URL pública del backend (para URLs locales de uploads)

	// Cloudflare R2 — Storage de archivos (fotos, comprobantes, galería)
	// Si no están configuradas, el sistema usa almacenamiento local como fallback.
	// Para usar tu cuenta en dev: pon tus vars en .env
	// Para producción: configurar el entorno del servicio de Render.
	R2AccountID string // CF_R2_ACCOUNT_ID
	R2AccessKey string // CF_R2_ACCESS_KEY
	R2SecretKey string // CF_R2_SECRET_KEY
	R2Bucket    string // CF_R2_BUCKET       — ej. casadelreyhue-media
	R2PublicURL string // CF_R2_PUBLIC_URL   — ej. https://cdn.casadelreyhue.org
}

// AppConfig es la instancia global de configuración.
// Se inicializa llamando a Load() en main.go.
var AppConfig *Config

// Load carga las variables de entorno y retorna la configuración validada.
// Termina la aplicación (log.Fatal) si alguna variable crítica está ausente.
// También asigna la instancia a AppConfig para acceso global.
func Load() *Config {
	cfg := &Config{
		DatabaseURL:   os.Getenv("DATABASE_URL"),
		JWTSecret:     os.Getenv("JWT_SECRET"),
		ClientURL:     os.Getenv("CLIENT_URL"),
		BrevoKey:      os.Getenv("BREVO_API_KEY"),
		MailFromEmail: os.Getenv("MAIL_FROM_EMAIL"),
		MailFromName:  getEnvOrDefault("MAIL_FROM_NAME", "Casa del Rey"),
		MailReplyTo:   os.Getenv("MAIL_REPLY_TO"),
		SupabaseURL:   os.Getenv("SUPABASE_URL"),
		SupabaseKey:   os.Getenv("SUPABASE_KEY"),
		Port:          getEnvOrDefault("PORT", "8080"),
		BaseURL:       getEnvOrDefault("BASE_URL", "http://localhost:8080"),
		// Cloudflare R2
		R2AccountID: os.Getenv("CF_R2_ACCOUNT_ID"),
		R2AccessKey: os.Getenv("CF_R2_ACCESS_KEY"),
		R2SecretKey: os.Getenv("CF_R2_SECRET_KEY"),
		R2Bucket:    os.Getenv("CF_R2_BUCKET"),
		R2PublicURL: os.Getenv("CF_R2_PUBLIC_URL"),
	}

	// Variables críticas sin las cuales la aplicación no puede funcionar.
	if cfg.DatabaseURL == "" {
		log.Fatal("FATAL: DATABASE_URL no está configurada. Es requerida.")
	}
	if cfg.JWTSecret == "" {
		log.Fatal("FATAL: JWT_SECRET no está configurada. Es requerida.")
	}
	// No se detiene el arranque para no tumbar un despliegue existente, pero
	// un secreto corto permite adivinar la firma de los tokens.
	if len(cfg.JWTSecret) < 32 {
		log.Println("ADVERTENCIA: JWT_SECRET tiene menos de 32 caracteres. Genera uno con: openssl rand -hex 32")
	}

	// Asignar singleton global para retrocompatibilidad con otros paquetes.
	AppConfig = cfg

	log.Println("[Config] Variables de entorno cargadas correctamente.")
	return cfg
}

// getEnvOrDefault retorna el valor de una variable de entorno
// o el valor por defecto si la variable no está definida.
func getEnvOrDefault(key, defaultValue string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return defaultValue
}
