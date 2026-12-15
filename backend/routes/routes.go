package routes

import (
	"context"
	"log"
	"net/http"
	"net/url"
	"path"
	"strings"
	"time"

	"casadelrey/backend/auth"
	"casadelrey/backend/config"
	"casadelrey/backend/handlers"
	"casadelrey/backend/middleware"
	"casadelrey/backend/storage"

	"github.com/labstack/echo/v4"
	echomw "github.com/labstack/echo/v4/middleware"
	"gorm.io/gorm"
)

func Register(e *echo.Echo, db *gorm.DB, cfg *config.Config, store storage.Store) {
	middleware.ConfigureClientIP(e)

	// ── Handlers ─────────────────────────────────────────────────────────────────
	authHandler := auth.NewHandler(db)
	blogHandler := handlers.NewBlogHandler(db)
	petitionHandler := handlers.NewPetitionHandler(db)
	donationHandler := handlers.NewDonationHandler(db, store)
	eventHandler := handlers.NewEventHandler(db)
	cellCategoryHandler := handlers.NewCellCategoryHandler(db)
	cellReportHandler := handlers.NewCellReportHandler(db)
	socialHandler := handlers.NewSocialHandler(db)
	adminHandler := handlers.NewAdminHandler(db)
	profileHandler := handlers.NewProfileHandler(db)
	volunteerHandler := handlers.NewVolunteerHandler(db)
	volunteerAreaHandler := handlers.NewVolunteerAreaHandler(db)
	donationPurposeHandler := handlers.NewDonationPurposeHandler(db)
	boletaHandler := handlers.NewBoletaHandler(db)
	uploadHandler := handlers.NewUploadHandler(store, db)
	receiptHandler := handlers.NewPaymentReceiptHandler(db, store)
	supportHandler := handlers.NewSupportHandler(db, store)
	mailHandler := &handlers.EmailHandler{DB: db, Config: cfg}
	heroHandler := handlers.NewHeroHandler(db)
	sitePhotoHandler := handlers.NewSitePhotoHandler(db)
	siteSettingHandler := handlers.NewSiteSettingHandler(db)
	announcementHandler := handlers.NewAnnouncementHandler(db)
	notificationHandler := handlers.NewNotificationHandler(db)
	galleryHandler := handlers.NewGalleryHandler(db)
	faqHandler := handlers.NewFAQHandler(db)
	leaderDirHandler := handlers.NewLeaderDirectoryHandler(db)
	rsvpHandler := handlers.NewRSVPHandler(db, store)
	leaderDashHandler := handlers.NewLeaderDashboardHandler(db)
	activityLogHandler := handlers.NewActivityLogHandler(db)
	connectCardHandler := handlers.NewConnectCardHandler(db)

	// ── Middlewares ───────────────────────────────────────────────────────────────
	authMW := middleware.NewDatabaseAuthMiddleware(cfg.JWTSecret, db)
	adminMW := middleware.AdminMiddleware()
	adminOrLeaderMW := middleware.AdminOrLeaderMiddleware()
	globalRateLimit := middleware.GlobalRateLimit()
	authRateLimit := middleware.AuthRateLimit()
	// Cache-Control por tipo de contenido: lo que cambia poco (categorías de
	// células) cachea más tiempo que lo que el admin edita seguido (hero, feed)
	responseCache := middleware.NewPublicResponseCache()
	e.Use(responseCache.InvalidateAfterWrite)
	cacheShort := []echo.MiddlewareFunc{middleware.PublicCache(20), responseCache.Middleware(5 * time.Second)}
	cacheMed := []echo.MiddlewareFunc{middleware.PublicCache(60), responseCache.Middleware(10 * time.Second)}
	cacheLong := []echo.MiddlewareFunc{middleware.PublicCache(300), responseCache.Middleware(20 * time.Second)}

	// Aplicar Rate Limiter Global a todo el servidor
	e.Use(globalRateLimit)

	// ── Health check ──────────────────────────────────────────────────────────────
	e.GET("/health", func(c echo.Context) error {
		return c.JSON(http.StatusOK, map[string]string{
			"status":  "ok",
			"service": "CasaDelRey Backend",
			"version": "3.0.0",
		})
	})

	e.GET("/ready", func(c echo.Context) error {
		c.Response().Header().Set("Cache-Control", "no-store")
		ctx, cancel := context.WithTimeout(c.Request().Context(), 2*time.Second)
		defer cancel()
		sqlDB, err := db.DB()
		if err != nil || sqlDB.PingContext(ctx) != nil {
			return c.JSON(http.StatusServiceUnavailable, map[string]string{"status": "unavailable"})
		}
		return c.JSON(http.StatusOK, map[string]string{"status": "ready"})
	})

	// Historical local receipts must not remain accessible through the public
	// static directory. New receipts live outside this directory entirely.
	e.Group("/uploads", func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			raw, err := url.PathUnescape(strings.TrimPrefix(c.Request().URL.Path, "/uploads"))
			if err != nil {
				return c.NoContent(http.StatusNotFound)
			}
			name := path.Clean("/" + strings.ReplaceAll(raw, "\\", "/"))
			if name == "/comprobantes" || strings.HasPrefix(name, "/comprobantes/") {
				c.Response().Header().Set("Cache-Control", "private, no-store")
				return c.NoContent(http.StatusNotFound)
			}
			return next(c)
		}
	}).Static("", "./uploads")

	// ── API v1 ────────────────────────────────────────────────────────────────────
	api := e.Group("/api/v1", middleware.ValidateNumericID, echomw.BodyLimit("11M"))

	// Comprobantes bancarios — público: enviar el registro + subir la foto.
	// La subida es pública a propósito (un donante/asistente anónimo no
	// tiene cuenta) pero con carpeta FIJA "comprobantes" y rate-limit; el
	// /upload general sigue exigiendo login. Antes ambos formularios
	// públicos subían a /upload (auth) → un anónimo recibía 401 y NO podía
	// donar por transferencia ni subir su boleta.
	api.POST("/receipts", receiptHandler.Submit, middleware.AuthRateLimit())
	api.POST("/receipts/:id/replacement", receiptHandler.ReplacementInfo, middleware.AuthRateLimit())
	api.PUT("/receipts/:id/resubmit", receiptHandler.Resubmit, middleware.AuthRateLimit())
	api.POST("/receipts/upload", uploadHandler.UploadReceipt, middleware.AuthRateLimit())

	// Hero del home — público: obtener el activo
	api.GET("/hero/active", heroHandler.GetActive, cacheShort...)

	// Fotos del sitio — público: solo los slots con foto subida
	api.GET("/site-photos", sitePhotoHandler.GetSitePhotos, cacheLong...)

	// Configuración pública (datos bancarios, contacto) — administrable
	api.GET("/settings", siteSettingHandler.GetPublic, cacheShort...)

	// Voluntariado
	api.POST("/volunteer/register", volunteerHandler.Register, authRateLimit)
	api.GET("/volunteer/departments", volunteerHandler.GetDepartments)
	api.GET("/volunteer/me", volunteerHandler.GetMyInfo, authMW)
	api.GET("/volunteer-areas", volunteerAreaHandler.GetPublicVolunteerAreas, cacheLong...)
	api.GET("/donation-purposes", donationPurposeHandler.GetPublicDonationPurposes, cacheLong...)

	// Auth
	authGroup := api.Group("/auth", authRateLimit)
	authGroup.POST("/register", authHandler.RegisterDisabled)
	authGroup.POST("/login", authHandler.Login)
	authGroup.POST("/refresh", authHandler.Refresh)
	authGroup.POST("/logout", authHandler.Logout)
	authGroup.GET("/verify-email", authHandler.VerifyEmail)
	authGroup.POST("/forgot-password", authHandler.ForgotPassword)
	authGroup.POST("/reset-password", authHandler.ResetPassword)

	// Blog (público: lectura)
	blogGroup := api.Group("/blog")
	blogGroup.GET("/", blogHandler.GetPublishedPosts, cacheMed...)
	blogGroup.GET("/:slug", blogHandler.GetPostBySlug, cacheMed...)

	// Peticiones de oración
	contactGroup := api.Group("/contact")
	contactGroup.POST("/petition", petitionHandler.CreatePetition, authRateLimit)

	// Tarjeta de conexión — visitante nuevo se registra él mismo
	api.POST("/connect-cards", connectCardHandler.Create, authRateLimit)

	// Donaciones (registro local). PayPal fue removido (may-2026): sus
	// rutas se quitaron para no ocupar el router ni el rate-limit; los
	// handlers 410 Gone quedan solo por si un cliente viejo los llama.
	donationsGroup := api.Group("/donations")
	donationsGroup.POST("/register", donationHandler.RegisterDonation, middleware.SubmissionRateLimit())

	// Eventos (público: lectura + RSVP) — con y sin slash final:
	// Echo no redirige entre ambos y el frontend histórico usa /events
	eventsGroup := api.Group("/events")
	eventsGroup.GET("", eventHandler.GetEvents, cacheShort...)
	eventsGroup.GET("/", eventHandler.GetEvents, cacheShort...)
	eventsGroup.POST("/:id/rsvp", rsvpHandler.RegisterRSVP, middleware.SubmissionRateLimit())
	eventsGroup.DELETE("/:id/rsvp", rsvpHandler.CancelMyRSVP, authRateLimit)

	eventsGroup.POST("/:id/rsvp/cancellation", rsvpHandler.RequestCancellation, authRateLimit)

	// Células (público: lectura de categorías + listado seguro de células)
	cellsGroup := api.Group("/cell-categories")
	cellsGroup.GET("", cellCategoryHandler.GetCellCategories, cacheLong...)
	cellsGroup.GET("/", cellCategoryHandler.GetCellCategories, cacheLong...)
	api.GET("/cells", cellCategoryHandler.GetPublicCells, cacheLong...)

	// Feed social
	api.GET("/social/feed", socialHandler.GetSocialFeed, cacheShort...)

	// Anonymous visitors keep the public feed. A supplied session must be checked
	// against the database, and its role-specific response must never enter a CDN.
	announcementMiddleware := append([]echo.MiddlewareFunc{}, cacheShort...)
	announcementMiddleware = append(announcementMiddleware, func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			if c.Request().Header.Get("Authorization") == "" {
				return next(c)
			}
			c.Response().Header().Set("Cache-Control", "private, no-store")
			c.Response().Header().Add("Vary", "Authorization")
			return authMW(next)(c)
		}
	})
	api.GET("/announcements", announcementHandler.GetAnnouncements, announcementMiddleware...)

	// Galería pública
	galleryGroup := api.Group("/gallery")
	galleryGroup.GET("/", galleryHandler.GetPhotos, cacheMed...)

	// FAQs públicas
	faqGroup := api.Group("/faqs")
	faqGroup.GET("/", faqHandler.GetFAQs, cacheLong...)

	// Directorio de líderes (foto + contacto) — público solo activos
	api.GET("/leaders", leaderDirHandler.GetPublic, cacheShort...)

	// Perfil y metas (usuario autenticado)
	profileGroup := api.Group("/profile", authMW)
	profileGroup.PUT("", profileHandler.UpdateProfile)
	profileGroup.PUT("/password", profileHandler.ChangePassword)
	profileGroup.GET("/goals", profileHandler.GetGoals)
	profileGroup.POST("/goals", profileHandler.CreateGoal)
	profileGroup.PUT("/goals/:id", profileHandler.UpdateGoal)
	profileGroup.DELETE("/goals/:id", profileHandler.DeleteGoal)

	// Upload (admin o líder -- lideres lo usan para la foto de reporte de
	// célula, CellReportForm.jsx. Antes solo exigia authMW: cualquier
	// member/volunteer autenticado podia subir archivos a carpetas como
	// hero/blog/lideres sin necesitarlo para nada real -- sin riesgo de
	// defacement (nombre unico, hace falta el endpoint de asignacion
	// aparte para que se vea en el sitio) pero si podia llenar el bucket
	// de basura. adminOrLeaderMW cierra eso sin romper el flujo real.
	uploadGroup := api.Group("/upload", authMW, adminOrLeaderMW)
	uploadGroup.POST("", uploadHandler.UploadFile)

	// Private support uses the same session/role checks for every endpoint.
	supportGroup := api.Group("/support", authMW, adminOrLeaderMW, func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			c.Response().Header().Set("Cache-Control", "private, no-store")
			return next(c)
		}
	})
	supportGroup.GET("/options", supportHandler.Options)
	supportGroup.GET("/tickets", supportHandler.List)
	supportGroup.POST("/tickets", supportHandler.Create, middleware.SubmissionRateLimit())
	supportGroup.GET("/tickets/:id", supportHandler.Detail)
	supportGroup.POST("/tickets/:id/messages", supportHandler.Reply, middleware.SubmissionRateLimit())
	supportGroup.PATCH("/tickets/:id/status", supportHandler.ChangeStatus, middleware.SubmissionRateLimit())
	supportGroup.POST("/tickets/:id/attachments", supportHandler.Upload, middleware.SubmissionRateLimit())
	supportGroup.GET("/tickets/:id/attachments/:attachment/file", supportHandler.File)

	// ── Admin (requiere auth + rol admin) ─────────────────────────────────────────
	adminGroup := api.Group("/admin", authMW, adminMW)
	adminGroup.GET("/events", eventHandler.GetAdminEvents)

	// Dashboard y KPIs
	adminGroup.GET("/kpis", adminHandler.GetKPIs)
	adminGroup.GET("/kpis/trend", adminHandler.GetKPIsTrend)
	adminGroup.GET("/donations", adminHandler.GetDonations)
	adminGroup.PUT("/donations/:id/cash", donationHandler.ConfirmCash)
	adminGroup.GET("/users", adminHandler.GetUsers)
	adminGroup.PUT("/users/:id/role", adminHandler.UpdateUserRole)
	adminGroup.PUT("/users/:id/cell", adminHandler.UpdateUserCell)
	adminGroup.GET("/leaders", adminHandler.GetLeaders)
	adminGroup.PUT("/volunteers/:id/assign", volunteerHandler.Assign)

	// Notificaciones
	adminGroup.GET("/notifications/counts", notificationHandler.GetCounts)

	// Directorio de células
	adminGroup.GET("/cell-directory", leaderDashHandler.GetCellDirectory)

	// Historial de actividad
	adminGroup.GET("/activity-log", activityLogHandler.GetActivityLog)

	// Comprobantes bancarios — admin
	adminGroup.GET("/email/status", mailHandler.Status)
	adminGroup.GET("/email/messages", mailHandler.List)
	adminGroup.POST("/email/messages/:id/retry", mailHandler.Retry)
	adminGroup.GET("/receipts", receiptHandler.GetAll)
	adminGroup.GET("/receipts/:id/file", receiptHandler.File)
	adminGroup.PUT("/receipts/:id/verify", receiptHandler.Verify)
	adminGroup.PUT("/receipts/:id/revert", receiptHandler.Revert)
	adminGroup.GET("/receipts/count", receiptHandler.GetPendingCount)

	// Hero CMS — admin
	adminGroup.GET("/hero", heroHandler.GetAll)
	adminGroup.POST("/hero", heroHandler.Create)
	adminGroup.PUT("/hero/:id", heroHandler.Update)
	adminGroup.PUT("/hero/:id/activate", heroHandler.Activate)
	adminGroup.DELETE("/hero/:id", heroHandler.Delete)

	// Fotos del sitio (fondos ambiente de secciones fijas) — admin
	adminGroup.GET("/site-photos", sitePhotoHandler.GetAllSitePhotos)
	adminGroup.PUT("/site-photos/:key", sitePhotoHandler.UpdateSitePhoto)

	// Configuración de texto (datos bancarios) — admin
	adminGroup.GET("/settings", siteSettingHandler.GetAll)
	adminGroup.PUT("/settings/:key", siteSettingHandler.UpdateSetting)

	// Categorías de células — CRUD completo (nombre/edad/descripción/foto/
	// type_key/orden/activo), no solo la foto
	adminGroup.GET("/cell-categories", cellCategoryHandler.GetAllCellCategoriesAdmin)
	adminGroup.POST("/cell-categories", cellCategoryHandler.CreateCellCategory)
	adminGroup.PUT("/cell-categories/:id", cellCategoryHandler.UpdateCellCategory)
	adminGroup.DELETE("/cell-categories/:id", cellCategoryHandler.DeleteCellCategory)

	// Células individuales — admin (antes solo existían hardcodeadas en el frontend)
	adminGroup.GET("/cells", cellCategoryHandler.GetAllCellsAdmin)
	adminGroup.POST("/cells", cellCategoryHandler.CreateCell)
	adminGroup.PUT("/cells/:id", cellCategoryHandler.UpdateCell)
	adminGroup.DELETE("/cells/:id", cellCategoryHandler.DeleteCell)

	// Departamentos de voluntariado — admin (antes hardcodeados en volunteerAreas.js)
	adminGroup.GET("/volunteer-areas", volunteerAreaHandler.GetAllVolunteerAreasAdmin)
	adminGroup.POST("/volunteer-areas", volunteerAreaHandler.CreateVolunteerArea)
	adminGroup.PUT("/volunteer-areas/:id", volunteerAreaHandler.UpdateVolunteerArea)
	adminGroup.DELETE("/volunteer-areas/:id", volunteerAreaHandler.DeleteVolunteerArea)

	// Destinos de donación — admin (antes hardcodeados en 2 arreglos del frontend)
	adminGroup.GET("/donation-purposes", donationPurposeHandler.GetAllDonationPurposesAdmin)
	adminGroup.POST("/donation-purposes", donationPurposeHandler.CreateDonationPurpose)
	adminGroup.PUT("/donation-purposes/:id", donationPurposeHandler.UpdateDonationPurpose)
	adminGroup.DELETE("/donation-purposes/:id", donationPurposeHandler.DeleteDonationPurpose)

	// Aprobación de reportes de células (solo admin)
	adminGroup.PUT("/cell-reports/:id/approve", cellReportHandler.ApproveReport)

	// Blog admin
	adminBlog := adminGroup.Group("/blog")
	adminBlog.GET("/", blogHandler.GetAllPosts)
	adminBlog.POST("/", blogHandler.CreatePost)
	adminBlog.PUT("/:id", blogHandler.UpdatePost)
	adminBlog.DELETE("/:id", blogHandler.DeletePost)

	// Directorio de líderes (foto + contacto) — CRUD admin. Ruta DISTINTA
	// de GET /admin/leaders (arriba), que devuelve los USUARIOS con rol
	// líder para los selects de asignación de voluntarios/connect-cards.
	// Antes ambos usaban /admin/leaders: Echo dejaba ganar al último y
	// rompía silenciosamente esos selects.
	adminGroup.GET("/leader-directory", leaderDirHandler.GetAll)
	adminGroup.POST("/leader-directory", leaderDirHandler.Create)
	adminGroup.PUT("/leader-directory/:id", leaderDirHandler.Update)
	adminGroup.DELETE("/leader-directory/:id", leaderDirHandler.Delete)

	// Peticiones admin
	adminGroup.GET("/petitions", petitionHandler.GetAllPetitions)
	adminGroup.PUT("/petitions/:id/read", petitionHandler.MarkAsRead)
	adminGroup.DELETE("/petitions/:id", petitionHandler.DeletePetition)

	// Eventos admin
	adminEvents := adminGroup.Group("/events")
	adminEvents.POST("/", eventHandler.CreateEvent)
	adminEvents.PUT("/:id", eventHandler.UpdateEvent)
	adminEvents.DELETE("/:id", eventHandler.DeleteEvent)
	adminEvents.GET("/:id/rsvps", rsvpHandler.GetEventRSVPs)

	// RSVP admin
	adminGroup.DELETE("/rsvps/:id", rsvpHandler.DeleteRSVP)

	// Social admin
	adminSocial := adminGroup.Group("/social")
	adminSocial.GET("/", socialHandler.GetAllSocialPosts)
	adminSocial.POST("/", socialHandler.CreateSocialPost)
	adminSocial.PUT("/:id", socialHandler.UpdateSocialPost)
	adminSocial.DELETE("/:id", socialHandler.DeleteSocialPost)

	// Anuncios admin
	adminAnnouncements := adminGroup.Group("/announcements")
	adminAnnouncements.GET("/", announcementHandler.GetAllAnnouncements)
	adminAnnouncements.POST("/", announcementHandler.CreateAnnouncement)
	adminAnnouncements.PUT("/:id", announcementHandler.UpdateAnnouncement)
	adminAnnouncements.DELETE("/:id", announcementHandler.DeleteAnnouncement)

	// Galería admin
	adminGallery := adminGroup.Group("/gallery")
	adminGallery.GET("/", galleryHandler.GetAllPhotos)
	adminGallery.GET("/albums", galleryHandler.GetAlbums)
	adminGallery.POST("/", galleryHandler.CreatePhoto)
	adminGallery.PUT("/:id", galleryHandler.UpdatePhoto)
	adminGallery.DELETE("/:id", galleryHandler.DeletePhoto)

	// FAQs admin
	adminFAQs := adminGroup.Group("/faqs")
	adminFAQs.GET("/", faqHandler.GetAllFAQs)
	adminFAQs.POST("/", faqHandler.CreateFAQ)
	adminFAQs.PUT("/:id", faqHandler.UpdateFAQ)
	adminFAQs.DELETE("/:id", faqHandler.DeleteFAQ)

	// Boletas (admin: eliminar)
	adminGroup.DELETE("/boletas/:id", boletaHandler.DeleteBoleta)

	// Tarjetas de conexión — admin elimina
	adminGroup.DELETE("/connect-cards/:id", connectCardHandler.Delete)

	// ── Admin o Líder ─────────────────────────────────────────────────────────────
	adminOrLeader := api.Group("/admin", authMW, adminOrLeaderMW)

	// PDF semanal de peticiones (admin Y líder lo usan para distribuir a intercessores)
	adminOrLeader.GET("/petitions/weekly", petitionHandler.GetWeeklyPetitions)
	// Envío manual del correo semanal (además del disparo automático de main.go)
	// Limitado: cada disparo escribe a todos los admins y lideres.
	adminOrLeader.POST("/petitions/weekly/send", petitionHandler.SendWeeklyDigestNow, middleware.SubmissionRateLimit())

	// Usuarios
	adminOrLeader.POST("/users", adminHandler.CreateUser)

	// Voluntarios
	adminOrLeader.GET("/volunteers", volunteerHandler.GetAll)
	adminOrLeader.POST("/volunteers/:id/create-user", volunteerHandler.CreateUserFromVolunteer)

	// Reportes de células
	adminOrLeader.POST("/cell-reports", cellReportHandler.CreateCellReport)
	adminOrLeader.GET("/cell-reports", cellReportHandler.GetAllCellReports)
	adminOrLeader.GET("/cell-reports/stats", cellReportHandler.GetCellStats)

	volunteerReportHandler := handlers.NewVolunteerReportHandler(db)
	volunteerSelf := api.Group("/volunteer", authMW, middleware.VolunteerMiddleware())
	volunteerSelf.POST("/reports", volunteerReportHandler.CreateVolunteerReport)
	volunteerSelf.GET("/reports", volunteerReportHandler.GetAllVolunteerReports)
	volunteerSelf.POST("/reports/upload", uploadHandler.UploadVolunteerPhoto, middleware.AuthRateLimit())
	adminOrLeader.POST("/volunteer-reports", volunteerReportHandler.CreateVolunteerReport)
	adminOrLeader.GET("/volunteer-reports", volunteerReportHandler.GetAllVolunteerReports)
	adminGroup.PUT("/volunteer-reports/:id/approve", volunteerReportHandler.ApproveReport)

	// Tarjetas de conexión — admin y líder ven la lista y dan seguimiento
	adminOrLeader.GET("/connect-cards", connectCardHandler.GetAll)
	adminOrLeader.PUT("/connect-cards/:id", connectCardHandler.Update)

	// Boletas de nuevos miembros
	adminOrLeader.POST("/boletas", boletaHandler.CreateBoleta)
	adminOrLeader.GET("/boletas", boletaHandler.GetBoletas)
	adminOrLeader.PUT("/boletas/:id", boletaHandler.UpdateBoleta)

	// ── Panel Líder ───────────────────────────────────────────────────────────────
	// adminOrLeaderMW: sin él, cualquier usuario autenticado (incluido un
	// voluntario o miembro) podía leer /leader/kpis y /leader/cell-directory
	// (roster de líderes + conteos). Ahora exige rol líder o admin.
	leaderGroup := api.Group("/leader", authMW, adminOrLeaderMW)

	leaderGroup.GET("/kpis", leaderDashHandler.GetLeaderKPIs)
	leaderGroup.GET("/cell-directory", leaderDashHandler.GetCellDirectory)
	// Su propia celula: el lider edita dia/hora/descripcion/que esperar.
	// El handler busca POR leader_id, no por un :id del body, asi que no
	// puede tocar la de otro ni mandando el ID a mano.
	leaderGroup.GET("/my-cell", cellCategoryHandler.GetMyCell)
	leaderGroup.PUT("/my-cell", cellCategoryHandler.UpdateMyCell)

	// Ficha propia del lider en el directorio publico -- antes solo un
	// admin podia tocar foto/telefono/area de un lider desde /admin/leaders.
	leaderGroup.GET("/my-directory-entry", leaderDirHandler.GetMine)
	leaderGroup.PUT("/my-directory-entry", leaderDirHandler.UpdateMine)

	// RSVPs de un evento, solo lectura -- un lider que ayuda a coordinar un
	// evento (retiro de su celula, etc.) antes no tenia forma de ver quien
	// se registro. Mismo handler que /admin/events/:id/rsvps, ruta propia
	// (no la misma que la admin-only) para no chocar con esa registracion.
	leaderGroup.GET("/events/:id/rsvps", rsvpHandler.GetEventRSVPs)
	leaderGroup.GET("/notifications/counts", notificationHandler.GetCounts)

	// Envío automático semanal del correo de peticiones a los intercesores.
	// Solo es confiable si el proceso sigue vivo el lunes a las 7:00: en el
	// plan gratis de Render el servicio se duerme tras 15 minutos sin
	// tráfico y la goroutine se pierde. Ver DEPLOY.md, "Resumen semanal de
	// peticiones", para las alternativas (cron externo o plan pagado). El
	// envío manual desde el panel (POST /admin/petitions/weekly/send) sigue
	// disponible en cualquier caso.
	go scheduleWeeklyPetitionsDigest(petitionHandler)
}

// scheduleWeeklyPetitionsDigest duerme hasta el próximo lunes 07:00 (hora de
// Guatemala, aunque el servidor corra en UTC), envía el resumen de la semana
// anterior y repite semana tras semana. También se
// puede disparar de inmediato desde el panel (POST /admin/petitions/weekly/send).
func scheduleWeeklyPetitionsDigest(h *handlers.PetitionHandler) {
	for {
		next := nextWeekdayAt(time.Now(), handlers.ChurchLocation, time.Monday, 7, 0)
		time.Sleep(time.Until(next))
		if _, _, err := h.SendScheduledDigest(time.Now()); err != nil {
			log.Printf("[Petition] Error en el envío automático semanal: %v", err)
		}
	}
}

// nextWeekdayAt calcula la próxima ocurrencia futura de un día+hora dados en
// la zona loc (no en la del servidor).
func nextWeekdayAt(now time.Time, loc *time.Location, day time.Weekday, hour, min int) time.Time {
	now = now.In(loc)
	daysUntil := (int(day) - int(now.Weekday()) + 7) % 7
	candidate := time.Date(now.Year(), now.Month(), now.Day()+daysUntil, hour, min, 0, 0, loc)
	if !candidate.After(now) {
		candidate = candidate.AddDate(0, 0, 7)
	}
	return candidate
}
