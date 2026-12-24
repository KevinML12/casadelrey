package handlers

import (
	"log"
	"net/http"

	"casadelrey/backend/models"

	"github.com/labstack/echo/v4"
	"gorm.io/gorm"
)

// NotificationHandler sirve contadores de notificaciones para la barra lateral.
type NotificationHandler struct {
	DB *gorm.DB
}

func NewNotificationHandler(db *gorm.DB) *NotificationHandler {
	return &NotificationHandler{DB: db}
}

// GetCounts GET /api/v1/admin/notifications/counts — admin o líder.
// Devuelve los pendientes de cada menú. Para un líder, cada contador cuenta
// lo mismo que él ve al abrir ese menú: lo suyo, no lo de toda la iglesia.
func (h *NotificationHandler) GetCounts(c echo.Context) error {
	role, _ := c.Get("user_role").(string)
	uid, _ := c.Get("user_id").(uint)

	var unreadPetitions int64
	var pendingReports int64
	var pendingVolunteers int64
	var pendingReceipts int64
	var pendingConnectCards int64
	var pendingSupport int64

	if err := h.DB.Model(&models.Petition{}).Where("is_answered = ?", false).Count(&unreadPetitions).Error; err != nil {
		log.Printf("[Notifications] Error petitions: %v", err)
	}

	reportsQ := h.DB.Model(&models.CellReport{}).Where("status = ?", "pendiente")
	if role == "leader" {
		reportsQ = reportsQ.Where("leader_id = ?", uid)
	}
	if err := reportsQ.Count(&pendingReports).Error; err != nil {
		log.Printf("[Notifications] Error cell reports: %v", err)
	}

	// Voluntarios. Administrador: inscripciones que nadie ha asignado
	// ("pendiente"). Líder: los que le asignaron y aún no tienen cuenta, que
	// son los que su lista muestra con «Crear usuario». Asignar un voluntario
	// le cambia el estado a "asignado" (VolunteerHandler.Assign), así que
	// contarle al líder los "pendiente" daba siempre cero y su contador nunca
	// marcaba nada.
	volQ := h.DB.Model(&models.Volunteer{})
	if role == "leader" {
		volQ = volQ.Where("assigned_leader_id = ? AND status <> ?", uid, "usuario_creado")
	} else {
		volQ = volQ.Where("status = ?", "pendiente")
	}
	if err := volQ.Count(&pendingVolunteers).Error; err != nil {
		log.Printf("[Notifications] Error volunteers: %v", err)
	}

	if role == "admin" {
		if err := h.DB.Model(&models.PaymentReceipt{}).Where("status = ?", "pendiente").Count(&pendingReceipts).Error; err != nil {
			log.Printf("[Notifications] Error receipts: %v", err)
		}
	}

	// Tarjetas de conexión sin contactar aún. El líder solo ve en su lista
	// las que le asignaron (ConnectCardHandler.GetAll), así que su contador
	// cuenta esas mismas; antes contaba las de toda la iglesia y marcaba
	// pendientes que él no podía abrir. El administrador ve el total.
	cardsQ := h.DB.Model(&models.ConnectCard{}).Where("status = ?", "nuevo")
	if role == "leader" {
		cardsQ = cardsQ.Where("leader_assigned_id = ?", uid)
	}
	if err := cardsQ.Count(&pendingConnectCards).Error; err != nil {
		log.Printf("[Notifications] Error connect cards: %v", err)
	}

	supportQ := h.DB.Model(&models.SupportTicket{})
	if role == "admin" {
		supportQ = supportQ.Where("status IN ?", []string{"abierto", "en_revision"})
	} else {
		supportQ = supportQ.Where("owner_id = ? AND status = ?", uid, "esperando_respuesta")
	}
	if err := supportQ.Count(&pendingSupport).Error; err != nil {
		log.Print("[Notifications] Support count unavailable")
	}
	return c.JSON(http.StatusOK, map[string]interface{}{
		"unread_petitions":      unreadPetitions,
		"pending_reports":       pendingReports,
		"pending_volunteers":    pendingVolunteers,
		"pending_receipts":      pendingReceipts,
		"pending_connect_cards": pendingConnectCards,
		"pending_support":       pendingSupport,
		"total":                 unreadPetitions + pendingReports + pendingVolunteers + pendingReceipts + pendingConnectCards + pendingSupport,
	})
}
