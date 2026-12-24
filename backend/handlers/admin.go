package handlers

import (
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"casadelrey/backend/auth"
	"casadelrey/backend/email"
	"casadelrey/backend/models"

	"github.com/google/uuid"
	"github.com/labstack/echo/v4"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// AdminHandler centraliza los endpoints del panel de administración.
type AdminHandler struct {
	DB *gorm.DB
}

// NewAdminHandler crea una nueva instancia del handler admin.
func NewAdminHandler(db *gorm.DB) *AdminHandler {
	return &AdminHandler{DB: db}
}

// GetKPIs godoc
// GET /api/v1/admin/kpis  [Requiere auth + rol admin]
// Devuelve métricas clave del dashboard: totales de usuarios, donaciones, peticiones
// y el total monetario recaudado.
func (h *AdminHandler) GetKPIs(c echo.Context) error {
	var (
		totalUsers     int64
		totalDonations int64
		totalPetitions int64
		totalRevenue   float64
	)

	if err := h.DB.Model(&models.User{}).Count(&totalUsers).Error; err != nil {
		log.Printf("[Admin] Error al contar usuarios: %v", err)
	}
	if err := h.DB.Model(&models.Donation{}).Where("is_successful = ?", true).Count(&totalDonations).Error; err != nil {
		log.Printf("[Admin] Error al contar donaciones: %v", err)
	}
	if err := h.DB.Model(&models.Petition{}).Count(&totalPetitions).Error; err != nil {
		log.Printf("[Admin] Error al contar peticiones: %v", err)
	}
	if err := h.DB.Model(&models.Donation{}).
		Where("is_successful = ?", true).
		Select("COALESCE(SUM(amount), 0)").
		Scan(&totalRevenue).Error; err != nil {
		log.Printf("[Admin] Error al calcular ingresos: %v", err)
	}

	var totalBlogViews int64
	if err := h.DB.Model(&models.Post{}).Select("COALESCE(SUM(view_count), 0)").Scan(&totalBlogViews).Error; err != nil {
		log.Printf("[Admin] Error al contar vistas blog: %v", err)
	}

	var totalCellReports int64
	if err := h.DB.Model(&models.CellReport{}).Count(&totalCellReports).Error; err != nil {
		log.Printf("[Admin] Error al contar reportes células: %v", err)
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"total_users":        totalUsers,
		"total_donations":    totalDonations,
		"total_petitions":    totalPetitions,
		"total_revenue":      totalRevenue,
		"total_blog_views":   totalBlogViews,
		"total_cell_reports": totalCellReports,
	})
}

// trendPoint es un dia de la serie del trend chart del dashboard.
type trendPoint struct {
	Date            string  `json:"date"`
	DonationsAmount float64 `json:"donations_amount"`
	DonationsCount  int64   `json:"donations_count"`
	NewUsers        int64   `json:"new_users"`
}

// GetKPIsTrend godoc
// GET /api/v1/admin/kpis/trend?days=N  [Requiere auth + rol admin]
// Serie diaria (donaciones + usuarios nuevos) de los ultimos N dias
// (default 30, tope 365), con dias sin actividad en cero para que el
// grafico no tenga huecos.
func (h *AdminHandler) GetKPIsTrend(c echo.Context) error {
	days, err := strconv.Atoi(c.QueryParam("days"))
	if err != nil || days <= 0 {
		days = 30
	}
	if days > 365 {
		days = 365
	}

	since := time.Now().AddDate(0, 0, -(days - 1))
	sinceDay := since.Format("2006-01-02")

	type dailyDonation struct {
		Day    string
		Amount float64
		Count  int64
	}
	var donationRows []dailyDonation
	if err := h.DB.Model(&models.Donation{}).
		Where("is_successful = ? AND created_at >= ?", true, sinceDay).
		Select("TO_CHAR(created_at, 'YYYY-MM-DD') as day, COALESCE(SUM(amount),0) as amount, COUNT(*) as count").
		Group("day").
		Scan(&donationRows).Error; err != nil {
		log.Printf("[Admin] Error al calcular tendencia de donaciones: %v", err)
	}

	type dailyUsers struct {
		Day   string
		Count int64
	}
	var userRows []dailyUsers
	if err := h.DB.Model(&models.User{}).
		Where("created_at >= ?", sinceDay).
		Select("TO_CHAR(created_at, 'YYYY-MM-DD') as day, COUNT(*) as count").
		Group("day").
		Scan(&userRows).Error; err != nil {
		log.Printf("[Admin] Error al calcular tendencia de usuarios: %v", err)
	}

	donationByDay := make(map[string]dailyDonation, len(donationRows))
	for _, r := range donationRows {
		donationByDay[r.Day] = r
	}
	usersByDay := make(map[string]int64, len(userRows))
	for _, r := range userRows {
		usersByDay[r.Day] = r.Count
	}

	series := make([]trendPoint, 0, days)
	for i := 0; i < days; i++ {
		day := since.AddDate(0, 0, i).Format("2006-01-02")
		don := donationByDay[day]
		series = append(series, trendPoint{
			Date:            day,
			DonationsAmount: don.Amount,
			DonationsCount:  don.Count,
			NewUsers:        usersByDay[day],
		})
	}

	return c.JSON(http.StatusOK, series)
}

// GetDonations godoc
// GET /api/v1/admin/donations  [Requiere auth + rol admin]
// Lista intenciones y aportes recibidos con búsqueda y paginación.
func (h *AdminHandler) GetDonations(c echo.Context) error {
	page, limit := parsePage(c)

	q := h.DB.Model(&models.Donation{})
	if status := c.QueryParam("status"); status == "received" {
		q = q.Where("is_successful = ?", true)
	} else if status == "pending" {
		q = q.Where("is_successful = ?", false)
	}
	if search := c.QueryParam("q"); search != "" {
		like := "%" + search + "%"
		q = q.Where("name ILIKE ? OR email ILIKE ?", like, like)
	}
	if purpose := c.QueryParam("purpose"); purpose != "" {
		q = q.Where("donation_purpose = ?", purpose)
	}

	var total int64
	q.Count(&total)

	offset := (page - 1) * limit
	var donations []models.Donation
	if err := q.Order("created_at DESC").Offset(offset).Limit(limit).Find(&donations).Error; err != nil {
		log.Printf("[Admin] Error al obtener donaciones: %v", err)
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "Error al obtener las donaciones.",
		})
	}

	return c.JSON(http.StatusOK, PagedResponse{Data: donations, Meta: newMeta(total, page, limit)})
}

// UpdateUserRole PUT /api/v1/admin/users/:id/role — admin, actualizar rol (member, leader, admin).
func (h *AdminHandler) UpdateUserRole(c echo.Context) error {
	id := c.Param("id")
	var req struct {
		Role string `json:"role"`
	}
	if err := c.Bind(&req); err != nil || req.Role == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Se requiere el campo 'role'."})
	}
	validRoles := map[string]bool{"member": true, "leader": true, "volunteer": true, "admin": true}
	if !validRoles[req.Role] {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Rol debe ser member, leader, volunteer o admin."})
	}
	if err := h.DB.Transaction(func(tx *gorm.DB) error {
		// Serialize changes to the administrator set, including concurrent demotions.
		if tx.Dialector.Name() == "postgres" {
			if err := tx.Exec("SELECT pg_advisory_xact_lock(739012651)").Error; err != nil {
				return err
			}
		}
		var target models.User
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&target, id).Error; err != nil {
			return err
		}
		if target.Role == "admin" && req.Role != "admin" {
			var count int64
			if err := tx.Model(&models.User{}).Where("role = ?", "admin").Count(&count).Error; err != nil {
				return err
			}
			if count <= 1 {
				return echo.NewHTTPError(409, "Debe quedar al menos un administrador. Asigna otro antes de cambiar este rol.")
			}
		}
		return tx.Model(&target).Updates(map[string]interface{}{"role": req.Role, "session_version": gorm.Expr("session_version + 1"), "refresh_token": nil, "refresh_token_expiry": nil}).Error
	}); err != nil {
		return receiptWriteError(c, err)
	}

	adminID, _ := c.Get("user_id").(uint)
	adminName, _ := c.Get("user_name").(string)
	targetID, _ := strconv.ParseUint(id, 10, 32)
	LogActivity(h.DB, adminID, adminName, "update", "user", uint(targetID), "Rol cambiado a "+req.Role, c.RealIP())

	return c.JSON(http.StatusOK, map[string]string{"message": "Rol actualizado."})
}

// validCellTypes son los tipos de celula que ofrece el selector del panel
// (frontend/src/lib/cellCodes.js, CELL_TYPES). Tienen que coincidir: si el
// selector ofrece uno que aqui falta, el panel deja elegirlo y el guardado
// falla con "Tipo de célula no válido." (paso con "adolescentes").
// TestCodigoDeCelula_AceptaTodosLosTiposDelSelector vigila que no se separen.
var validCellTypes = map[string]bool{
	"hombres": true, "mujeres": true, "jovenes": true,
	"adolescentes": true, "prejus": true, "ninos": true,
}

// UpdateUserCell PUT /api/v1/admin/users/:id/cell — admin, asignar código y tipo de célula a un líder.
func (h *AdminHandler) UpdateUserCell(c echo.Context) error {
	id := c.Param("id")
	var req struct {
		CellCode string `json:"cell_code"`
		CellType string `json:"cell_type"`
	}
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Datos inválidos."})
	}
	if req.CellType != "" && !validCellTypes[req.CellType] {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Tipo de célula no válido."})
	}
	result := h.DB.Model(&models.User{}).Where("id = ?", id).Updates(map[string]interface{}{
		"cell_code": req.CellCode,
		"cell_type": req.CellType,
	})
	if result.Error != nil || result.RowsAffected == 0 {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "Usuario no encontrado."})
	}
	return c.JSON(http.StatusOK, map[string]string{"message": "Código de célula actualizado."})
}

// GetUsers GET /api/v1/admin/users — admin obtiene todos los usuarios (con búsqueda y paginación).
func (h *AdminHandler) GetUsers(c echo.Context) error {
	page, limit := parsePage(c)

	q := h.DB.Model(&models.User{})
	if search := c.QueryParam("q"); search != "" {
		like := "%" + search + "%"
		q = q.Where("name ILIKE ? OR email ILIKE ?", like, like)
	}
	if role := c.QueryParam("role"); role != "" {
		q = q.Where("role = ?", role)
	}

	var total int64
	q.Count(&total)

	offset := (page - 1) * limit
	var users []models.User
	if err := q.Order("created_at DESC").Offset(offset).Limit(limit).Find(&users).Error; err != nil {
		log.Printf("[Admin] Error al obtener usuarios: %v", err)
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al obtener usuarios."})
	}
	for i := range users {
		users[i].Password = ""
	}
	return c.JSON(http.StatusOK, PagedResponse{Data: users, Meta: newMeta(total, page, limit)})
}

// GetLeaders GET /api/v1/admin/leaders — admin obtiene lista de líderes para asignar voluntarios.
func (h *AdminHandler) GetLeaders(c echo.Context) error {
	var leaders []struct {
		ID    uint   `json:"id"`
		Name  string `json:"name"`
		Email string `json:"email"`
	}
	if err := h.DB.Model(&models.User{}).Where("role = ?", "leader").Select("id, name, email").Find(&leaders).Error; err != nil {
		log.Printf("[Admin] Error al obtener líderes: %v", err)
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al obtener líderes."})
	}
	return c.JSON(http.StatusOK, leaders)
}

// CreateUser POST /api/v1/admin/users — admin o líder crea un usuario (solo ellos pueden crear cuentas).
func (h *AdminHandler) CreateUser(c echo.Context) error {
	var req struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Password string `json:"password"`
		Role     string `json:"role"`
	}
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Datos inválidos."})
	}
	req.Name = strings.TrimSpace(req.Name)
	req.Email = auth.NormalizeEmail(req.Email)
	if req.Name == "" || req.Email == "" || !auth.ValidNewPassword(req.Password) {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Nombre, email y contraseña (entre 10 caracteres y 72 bytes) son requeridos.",
		})
	}
	role := req.Role
	if role == "" {
		role = "member"
	}
	validRoles2 := map[string]bool{"member": true, "leader": true, "volunteer": true, "admin": true}
	if !validRoles2[role] {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Rol debe ser member, leader, volunteer o admin."})
	}
	// Solo admin puede crear líderes, voluntarios o admins
	if role != "member" {
		if r, _ := c.Get("user_role").(string); r != "admin" {
			return c.JSON(http.StatusForbidden, map[string]string{"error": "Solo un administrador puede asignar este rol."})
		}
	}

	var existing models.User
	if h.DB.Where("LOWER(email) = ?", req.Email).First(&existing).Error == nil {
		return c.JSON(http.StatusConflict, map[string]string{"error": "Este email ya está registrado."})
	}

	hashedPassword, err := auth.HashPassword(req.Password)
	if err != nil {
		log.Printf("[Admin] Error al hashear contraseña: %v", err)
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al procesar la contraseña."})
	}

	verificationToken := uuid.New().String()
	verificationExpiry := time.Now().Add(24 * time.Hour)

	user := models.User{
		Name:                    req.Name,
		Email:                   req.Email,
		Password:                hashedPassword,
		Role:                    role,
		VerificationToken:       ptrString(auth.HashToken(verificationToken)),
		VerificationTokenExpiry: &verificationExpiry,
	}
	if err := h.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&user).Error; err != nil {
			return err
		}
		return email.Enqueue(tx, email.Message{Key: "verify:" + auth.HashToken(verificationToken), Kind: "verification", To: user.Email, Subject: "Verifica tu correo — Casa del Rey", HTML: email.GetVerificationEmailTemplate(user.Name, verificationToken), ExpiresAt: verificationExpiry})
	}); err != nil {
		return c.JSON(500, map[string]string{"error": "No se pudo crear el usuario y preparar su correo."})
	}

	return c.JSON(http.StatusCreated, map[string]interface{}{
		"message": "Usuario creado. Se envió un correo de verificación.",
		"user": map[string]interface{}{
			"id":    user.ID,
			"name":  user.Name,
			"email": user.Email,
			"role":  user.Role,
		},
	})
}

func ptrString(value string) *string { return &value }
