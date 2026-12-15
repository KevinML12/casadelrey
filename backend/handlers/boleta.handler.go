package handlers

import (
	"log"
	"net/http"

	"casadelrey/backend/models"

	"github.com/labstack/echo/v4"
	"gorm.io/gorm"
)

// BoletaHandler maneja las fichas de registro de nuevos miembros.
type BoletaHandler struct {
	DB *gorm.DB
}

func NewBoletaHandler(db *gorm.DB) *BoletaHandler {
	return &BoletaHandler{DB: db}
}

var validCategories = map[string]bool{
	"reconciliado": true,
	"convertido":   true,
	"nuevo":        true,
}

// CreateBoleta POST /api/v1/admin/boletas — admin o líder.
func (h *BoletaHandler) CreateBoleta(c echo.Context) error {
	var req struct {
		Date         string `json:"date"`
		InviterName  string `json:"inviter_name"`
		InviterPhone string `json:"inviter_phone"`
		GuestName    string `json:"guest_name"`
		GuestPhone   string `json:"guest_phone"`
		Address      string `json:"address"`
		Category     string `json:"category"`
		CellReportID *uint  `json:"cell_report_id"`
		Notes        string `json:"notes"`
	}

	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Datos de entrada inválidos."})
	}
	if req.GuestName == "" || req.Date == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Nombre del invitado y fecha son obligatorios."})
	}
	if !validCategories[req.Category] {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Categoría debe ser: reconciliado, convertido o nuevo."})
	}

	leaderID, _ := c.Get("user_id").(uint)
	// Un lider solo puede enlazar la boleta a un reporte suyo.
	if role, _ := c.Get("user_role").(string); role != "admin" && req.CellReportID != nil {
		var owned int64
		h.DB.Model(&models.CellReport{}).Where("id = ? AND leader_id = ?", *req.CellReportID, leaderID).Count(&owned)
		if owned == 0 {
			return c.JSON(http.StatusForbidden, map[string]string{"error": "Ese reporte no es tuyo."})
		}
	}

	b := models.MemberBoleta{
		Date:         req.Date,
		InviterName:  req.InviterName,
		InviterPhone: req.InviterPhone,
		GuestName:    req.GuestName,
		GuestPhone:   req.GuestPhone,
		Address:      req.Address,
		Category:     req.Category,
		LeaderID:     &leaderID,
		CellReportID: req.CellReportID,
		Notes:        req.Notes,
	}

	if err := h.DB.Create(&b).Error; err != nil {
		log.Printf("[Boleta] Error al guardar: %v", err)
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "No se pudo guardar la boleta."})
	}

	log.Printf("[Boleta] Registrada #%d — %s", b.ID, b.Category)

	userName, _ := c.Get("user_name").(string)
	LogActivity(h.DB, leaderID, userName, "create", "boleta", b.ID, b.GuestName+" ("+b.Category+")", c.RealIP())

	return c.JSON(http.StatusCreated, b)
}

// GetBoletas GET /api/v1/admin/boletas — admin ve todas, leader las suyas.
func (h *BoletaHandler) GetBoletas(c echo.Context) error {
	page, limit := parsePage(c)

	q := h.DB.Model(&models.MemberBoleta{})
	if role, _ := c.Get("user_role").(string); role == "leader" {
		uid, _ := c.Get("user_id").(uint)
		q = q.Where("leader_id = ?", uid)
	}
	if cat := c.QueryParam("category"); cat != "" {
		q = q.Where("category = ?", cat)
	}
	if search := c.QueryParam("q"); search != "" {
		like := "%" + search + "%"
		q = q.Where("guest_name ILIKE ? OR inviter_name ILIKE ?", like, like)
	}

	var total int64
	q.Count(&total)

	offset := (page - 1) * limit
	var list []models.MemberBoleta
	if err := q.Order("created_at DESC").Offset(offset).Limit(limit).Find(&list).Error; err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al obtener las boletas."})
	}
	return c.JSON(http.StatusOK, PagedResponse{Data: list, Meta: newMeta(total, page, limit)})
}

// UpdateBoleta PUT /api/v1/admin/boletas/:id — admin o el líder que la creó.
func (h *BoletaHandler) UpdateBoleta(c echo.Context) error {
	id := c.Param("id")
	var b models.MemberBoleta
	if err := h.DB.Where("id = ?", id).First(&b).Error; err != nil {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "Boleta no encontrada."})
	}

	if role, _ := c.Get("user_role").(string); role == "leader" {
		uid, _ := c.Get("user_id").(uint)
		if b.LeaderID == nil || *b.LeaderID != uid {
			return c.JSON(http.StatusForbidden, map[string]string{"error": "No tienes permiso para editar esta boleta."})
		}
	}

	// Bind sobre un struct aparte -- ver nota en faq.handler.go UpdateFAQ:
	// c.Bind(&b) directo permitia pisar ID/CreatedAt/DeletedAt (Save()
	// pudo haber tocado OTRA fila) y ademas LeaderID/CellReportID/
	// InviterUserID -- un LIDER (rol de menor confianza, no solo admin)
	// habria podido reasignar su propia boleta a otro lider via el body.
	// Esos 3 campos son estructurales (se fijan al crear), no editables.
	var req struct {
		Date         *string `json:"date"`
		InviterName  *string `json:"inviter_name"`
		InviterPhone *string `json:"inviter_phone"`
		GuestName    *string `json:"guest_name"`
		GuestPhone   *string `json:"guest_phone"`
		Address      *string `json:"address"`
		Category     *string `json:"category"`
		Notes        *string `json:"notes"`
	}
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Datos inválidos."})
	}
	if req.Category != nil && *req.Category != "" && !validCategories[*req.Category] {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Categoría inválida."})
	}
	if req.Date != nil {
		b.Date = *req.Date
	}
	if req.InviterName != nil {
		b.InviterName = *req.InviterName
	}
	if req.InviterPhone != nil {
		b.InviterPhone = *req.InviterPhone
	}
	if req.GuestName != nil {
		b.GuestName = *req.GuestName
	}
	if req.GuestPhone != nil {
		b.GuestPhone = *req.GuestPhone
	}
	if req.Address != nil {
		b.Address = *req.Address
	}
	if req.Category != nil {
		b.Category = *req.Category
	}
	if req.Notes != nil {
		b.Notes = *req.Notes
	}

	h.DB.Save(&b)

	editorID, _ := c.Get("user_id").(uint)
	editorName, _ := c.Get("user_name").(string)
	LogActivity(h.DB, editorID, editorName, "update", "boleta", b.ID, b.GuestName+" ("+b.Category+")", c.RealIP())

	return c.JSON(http.StatusOK, b)
}

// DeleteBoleta DELETE /api/v1/admin/boletas/:id — solo admin.
func (h *BoletaHandler) DeleteBoleta(c echo.Context) error {
	id := c.Param("id")
	var b models.MemberBoleta
	h.DB.Where("id = ?", id).First(&b)
	if err := h.DB.Where("id = ?", id).Delete(&models.MemberBoleta{}).Error; err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al eliminar la boleta."})
	}

	userID, _ := c.Get("user_id").(uint)
	userName, _ := c.Get("user_name").(string)
	LogActivity(h.DB, userID, userName, "delete", "boleta", b.ID, b.GuestName, c.RealIP())

	return c.JSON(http.StatusOK, map[string]string{"message": "Boleta eliminada."})
}
