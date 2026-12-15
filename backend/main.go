// Punto de entrada del servidor backend de Casa del Rey.
// Usa el framework Echo v4 con middlewares de Logger, Recover y CORS.
package main

import (
	"casadelrey/backend/email"
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"casadelrey/backend/config"
	"casadelrey/backend/database"
	"casadelrey/backend/handlers"
	appmw "casadelrey/backend/middleware"
	"casadelrey/backend/routes"
	"casadelrey/backend/storage"

	"github.com/joho/godotenv"
	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"

	"github.com/getsentry/sentry-go"
)

func main() {
	// 0. Inicializar Sentry (solo si hay DSN configurado)
	sentryDsn := os.Getenv("SENTRY_DSN")
	if sentryDsn != "" {
		if err := sentry.Init(sentry.ClientOptions{
			Dsn:              sentryDsn,
			EnableTracing:    true,
			TracesSampleRate: 1.0,
		}); err != nil {
			log.Printf("Sentry initialization failed: %v", err)
		} else {
			defer sentry.Flush(2 * time.Second)
		}
	}

	// 1. Cargar .env solo en desarrollo.
	//    En producción (Dokploy/Docker), las vars se inyectan directamente.
	if os.Getenv("ENV") != "production" {
		if err := godotenv.Load(); err != nil {
			log.Println("[Config] Archivo .env no encontrado — usando variables del sistema.")
		}
	}

	// 2. Cargar y validar la configuración desde variables de entorno.
	//    Termina con log.Fatal si DATABASE_URL o JWT_SECRET están ausentes.
	cfg := config.Load()

	// 3. Conectar a PostgreSQL (singleton GORM) y ejecutar AutoMigrate.
	//    Solo se abre UNA conexión durante todo el ciclo de vida del servidor.
	db, err := database.Connect(cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("[DB] Error fatal al conectar: %v", err)
	}

	mailContext, stopMail := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stopMail()
	mailService := email.NewService(db, cfg)
	email.SetDefault(mailService)
	go mailService.Run(mailContext)

	// 4. Crear la instancia de Echo.
	e := echo.New()
	e.HideBanner = true // Silenciar el banner ASCII en producción
	e.Server.ReadHeaderTimeout = 10 * time.Second
	e.Server.ReadTimeout = 45 * time.Second
	e.Server.WriteTimeout = 90 * time.Second
	e.Server.IdleTimeout = 60 * time.Second

	// 5. ─── Middlewares Globales ────────────────────────────────────────────

	// Logger: registra cada petición HTTP con método, ruta, status y latencia.
	e.Use(middleware.LoggerWithConfig(middleware.LoggerConfig{
		Format: "${time_rfc3339} | ${status} | ${latency_human} | ${remote_ip} | ${method} ${path}\n",
	}))

	// Recover: captura panics inesperados y responde 500 en lugar de crashear.
	e.Use(middleware.Recover())
	// nosniff, X-Frame-Options y HSTS (Echo solo envia HSTS cuando la
	// peticion llego por HTTPS, incluido X-Forwarded-Proto de Render).
	e.Use(middleware.SecureWithConfig(middleware.SecureConfig{
		XSSProtection:      "0",
		ContentTypeNosniff: "nosniff",
		XFrameOptions:      "DENY",
		HSTSMaxAge:         31536000,
		ReferrerPolicy:     "strict-origin-when-cross-origin",
	}))

	// Sentry Middleware (atrapa panics y traces)
	if os.Getenv("SENTRY_DSN") != "" {
		e.Use(func(next echo.HandlerFunc) echo.HandlerFunc {
			return func(c echo.Context) error {
				defer func() {
					if r := recover(); r != nil {
						sentry.CurrentHub().Recover(r)
						sentry.Flush(2 * time.Second)
						c.Error(fmt.Errorf("panic: %v", r))
					}
				}()
				return next(c)
			}
		})
	}

	// CORS: permite peticiones desde el frontend (local y producción).
	//       AllowOrigins acepta la URL del frontend configurada en CLIENT_URL.
	allowedOrigins := corsOrigins(os.Getenv("ENV"), cfg.ClientURL)
	e.Use(middleware.CORSWithConfig(middleware.CORSConfig{
		AllowOrigins: allowedOrigins,
		AllowMethods: []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders: []string{"Origin", "Content-Type", "Accept", "Authorization", "Idempotency-Key"},
	}))

	// 5b. Inicializar storage (R2 si hay vars configuradas, local como fallback).
	//     Cambia de cuenta tuya ↔ cliente solo cambiando las vars CF_R2_*.
	store := storage.New()
	log.Printf("[Storage] Backend activo: %s", store.ActiveBackend())

	// 6. Registrar todas las rutas (públicas y protegidas).
	routes.Register(e, db, cfg, store)
	go handlers.RunReceiptCleanup(mailContext, db, store)

	// 6b. TTS — registrado aquí explícitamente para asegurar que esté en el
	// deploy. Rate-limit propio: es público (lector del blog) pero manda
	// texto largo a un proveedor de pago; sin él se puede abusar la cuota.
	tts := handlers.NewTTSHandler()
	// Fuera del grupo /api/v1, asi que necesita su propio limite de cuerpo
	// (el texto se recorta a 12,000 caracteres despues de leerlo).
	e.POST("/api/v1/tts", tts.Synthesize, middleware.BodyLimit("64K"), appmw.TTSRateLimit())
	e.GET("/api/v1/tts/health", tts.Health)

	// 7. Iniciar el servidor en el puerto configurado.
	port := cfg.Port
	fmt.Printf("\n✓ CasaDelRey Backend iniciado → http://0.0.0.0:%s\n\n", port)
	go func() {
		<-mailContext.Done()
		ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
		defer cancel()
		_ = e.Shutdown(ctx)
	}()
	if err := e.Start(fmt.Sprintf(":%s", port)); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
}

// corsOrigins devuelve los origenes permitidos. Los de localhost solo se
// aceptan fuera de produccion.
func corsOrigins(env, clientURL string) []string {
	origins := []string{"https://casadelreyhue.org"}
	if env != "production" {
		origins = append(origins, "http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000")
	}
	if clientURL != "" {
		origins = append(origins, clientURL)
	}
	return origins
}
