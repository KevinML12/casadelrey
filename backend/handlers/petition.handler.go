package handlers

import (
	"log"
	"net/http"
	"strconv"
	"time"

	"casadelrey/backend/email"
	"casadelrey/backend/models"

	"github.com/labstack/echo/v4"
	"gorm.io/gorm"
)

// PetitionHandler maneja las peticiones de oración de los visitantes.
type PetitionHandler struct {
	DB *gorm.DB
}

// NewPetitionHandler crea una nueva instancia del handler de peticiones.
func NewPetitionHandler(db *gorm.DB) *PetitionHandler {
	return &PetitionHandler{DB: db}
}

// CreatePetition godoc
// POST /api/v1/contact/petition
// Recibe y guarda una petición de oración pública (no requiere autenticación).
func (h *PetitionHandler) CreatePetition(c echo.Context) error {
	// Bind sobre un struct aparte (no directo a models.Petition) -- es un
	// endpoint publico sin auth, y el modelo trae IsAnswered/UserID que un
	// visitante no debe poder fijar (mass-assignment: podia mandar
	// {"is_answered":true,"user_id":1} y crear una peticion ya "respondida"
	// atribuida a un usuario arbitrario).
	var req struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Phone    string `json:"phone"`
		Category string `json:"category"`
		Subject  string `json:"subject"`
		Message  string `json:"message"`
	}
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Datos de entrada inválidos.",
		})
	}

	// Validar campos mínimos requeridos
	if req.Name == "" || req.Subject == "" || req.Message == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "Nombre, asunto y mensaje son obligatorios.",
		})
	}

	p := &models.Petition{
		Name:     req.Name,
		Email:    req.Email,
		Phone:    req.Phone,
		Category: req.Category,
		Subject:  req.Subject,
		Message:  req.Message,
	}

	if result := h.DB.Create(p); result.Error != nil {
		log.Printf("[Petition] Error al guardar petición: %v", result.Error)
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "No se pudo guardar la petición. Inténtalo de nuevo.",
		})
	}

	return c.JSON(http.StatusCreated, map[string]interface{}{
		"message": "¡Petición recibida! Te incluiremos en nuestras oraciones.",
		"id":      p.ID,
	})
}

// GetAllPetitions godoc
// GET /api/v1/admin/petitions  [Requiere auth + rol admin]
// Lista todas las peticiones con búsqueda y paginación.
func (h *PetitionHandler) GetAllPetitions(c echo.Context) error {
	page, limit := parsePage(c)

	q := h.DB.Model(&models.Petition{})
	if search := c.QueryParam("q"); search != "" {
		like := "%" + search + "%"
		q = q.Where("name ILIKE ? OR subject ILIKE ? OR message ILIKE ?", like, like, like)
	}
	// answered=false deja solo las que faltan por responder; answered=true,
	// las ya respondidas. Sin el filtro, una peticion antigua sin responder
	// quedaba enterrada detras de las 20 mas recientes. (El filtro anterior,
	// is_read, apuntaba a una columna que no existe y respondia 500.)
	switch c.QueryParam("answered") {
	case "false":
		q = q.Where("is_answered = ?", false)
	case "true":
		q = q.Where("is_answered = ?", true)
	}

	var total int64
	q.Count(&total)

	offset := (page - 1) * limit
	var petitions []models.Petition
	if err := q.Order("created_at DESC").Offset(offset).Limit(limit).Find(&petitions).Error; err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "Error al obtener las peticiones.",
		})
	}
	return c.JSON(http.StatusOK, PagedResponse{Data: petitions, Meta: newMeta(total, page, limit)})
}

// MarkAsRead godoc
// PUT /api/v1/admin/petitions/:id/read  [Requiere auth + rol admin]
// Marca una petición como respondida/leída por el equipo pastoral.
func (h *PetitionHandler) MarkAsRead(c echo.Context) error {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "ID de petición inválido.",
		})
	}

	var petition models.Petition
	if result := h.DB.First(&petition, id); result.Error != nil {
		if result.Error == gorm.ErrRecordNotFound {
			return c.JSON(http.StatusNotFound, map[string]string{
				"error": "Petición no encontrada.",
			})
		}
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "Error al buscar la petición.",
		})
	}

	petition.IsAnswered = true
	if result := h.DB.Save(&petition); result.Error != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "No se pudo actualizar el estado de la petición.",
		})
	}

	return c.JSON(http.StatusOK, petition)
}

// DeletePetition godoc
// DELETE /api/v1/admin/petitions/:id  [Requiere auth + rol admin]
// Elimina una petición (soft-delete de GORM — conserva el registro con
// deleted_at para auditoría). Lo usa el panel pastoral y la limpieza de
// los tests E2E (regla del repo: todo test borra los datos que crea).
func (h *PetitionHandler) DeletePetition(c echo.Context) error {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "ID de petición inválido.",
		})
	}

	result := h.DB.Delete(&models.Petition{}, id)
	if result.Error != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "No se pudo eliminar la petición.",
		})
	}
	if result.RowsAffected == 0 {
		return c.JSON(http.StatusNotFound, map[string]string{
			"error": "Petición no encontrada.",
		})
	}

	return c.JSON(http.StatusOK, map[string]string{
		"message": "Petición eliminada correctamente.",
	})
}

// currentWeekBounds calcula el lunes 00:00 y el lunes siguiente (exclusivo)
// de la semana en curso -- compartido por GetWeeklyPetitions (impresión) y
// SendWeeklyDigest (correo automático) para que ambos cuenten la misma semana.
// Se calcula en hora de Guatemala (ver church_time.go), no en la del servidor.
func currentWeekBounds() (startOfWeek, endOfWeek time.Time) {
	return weekBoundsAt(time.Now())
}

// GetWeeklyPetitions godoc
// GET /api/v1/admin/petitions/weekly  [Requiere auth + rol admin o leader]
// Retorna todas las peticiones de la semana en curso (lunes–domingo)
// para ser impresas y distribuidas a los intercesores.
func (h *PetitionHandler) GetWeeklyPetitions(c echo.Context) error {
	startOfWeek, endOfWeek := currentWeekBounds()

	var petitions []models.Petition
	if err := h.DB.
		Where("created_at >= ? AND created_at < ?", startOfWeek, endOfWeek).
		Order("created_at ASC").
		Find(&petitions).Error; err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "Error al obtener las peticiones de la semana.",
		})
	}

	// Los lideres imprimen la lista para orar; el contacto de quien pidio
	// oracion (correo y telefono) solo lo ve un administrador, igual que en
	// el correo semanal, que tampoco lo incluye.
	if role, _ := c.Get("user_role").(string); role != "admin" {
		for i := range petitions {
			petitions[i].Email = ""
			petitions[i].Phone = ""
		}
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"petitions":  petitions,
		"week_start": startOfWeek.Format("2006-01-02"),
		"week_end":   startOfWeek.AddDate(0, 0, 6).Format("2006-01-02"),
		"count":      len(petitions),
	})
}

// SendWeeklyDigest arma el correo semanal de peticiones y lo manda a todos
// los intercesores (usuarios con rol admin o leader que tengan correo). La
// llama tanto el scheduler automático (main.go, cada lunes) como el endpoint
// manual de abajo -- misma lógica, dos disparadores.
func (h *PetitionHandler) SendWeeklyDigest() (recipients int, petitionCount int, err error) {
	startOfWeek, endOfWeek := currentWeekBounds()
	return h.sendDigest(startOfWeek, endOfWeek)
}

// SendScheduledDigest es el envio automatico de los lunes: resume la semana
// completa anterior (lunes a domingo, hora de Guatemala). Antes usaba la
// semana en curso, que el lunes a las 7:00 solo tenia 7 horas de peticiones.
func (h *PetitionHandler) SendScheduledDigest(now time.Time) (recipients int, petitionCount int, err error) {
	start, end := previousWeekBoundsAt(now)
	return h.sendDigest(start, end)
}

func (h *PetitionHandler) sendDigest(startOfWeek, endOfWeek time.Time) (recipients int, petitionCount int, err error) {

	var petitions []models.Petition
	if dbErr := h.DB.
		Where("created_at >= ? AND created_at < ?", startOfWeek, endOfWeek).
		Order("created_at ASC").
		Find(&petitions).Error; dbErr != nil {
		return 0, 0, dbErr
	}

	var intercessors []models.User
	if dbErr := h.DB.
		Where("role IN ? AND email <> ''", []string{"admin", "leader"}).
		Find(&intercessors).Error; dbErr != nil {
		return 0, 0, dbErr
	}

	digestPetitions := make([]struct {
		Name    string
		Subject string
		Message string
	}, len(petitions))
	for i, p := range petitions {
		digestPetitions[i] = struct {
			Name    string
			Subject string
			Message string
		}{Name: p.Name, Subject: p.Subject, Message: p.Message}
	}

	// En español: los formatos de time escriben «Dec», y el correo es para
	// los intercesores de la iglesia.
	weekStart := email.SpanishDate(startOfWeek, false)
	weekEnd := email.SpanishDate(startOfWeek.AddDate(0, 0, 6), true)
	html := email.GetWeeklyPetitionsDigestTemplate(weekStart, weekEnd, digestPetitions)
	subject := "Peticiones de la semana — Casa del Rey"

	for _, u := range intercessors {
		email.SendEmailAsync(u.Email, subject, html)
	}

	log.Printf("[Petition] Digest semanal enviado a %d intercesores (%d peticiones, %s–%s)",
		len(intercessors), len(petitions), weekStart, weekEnd)
	return len(intercessors), len(petitions), nil
}

// SendWeeklyDigestNow godoc
// POST /api/v1/admin/petitions/weekly/send  [Requiere auth + rol admin o leader]
// Dispara el envío del correo semanal de inmediato (sin esperar al lunes) --
// además del disparo automático programado en main.go.
//
// Con ?semana=anterior envia la semana anterior completa, igual que el envio
// automatico de los lunes. Sirve para reponer ese envio si el servidor
// estaba dormido a las 7:00.
func (h *PetitionHandler) SendWeeklyDigestNow(c echo.Context) error {
	send := h.SendWeeklyDigest
	if c.QueryParam("semana") == "anterior" {
		send = func() (int, int, error) { return h.SendScheduledDigest(time.Now()) }
	}
	recipients, count, err := send()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "Error al enviar el correo semanal.",
		})
	}
	return c.JSON(http.StatusOK, map[string]interface{}{
		"message":    "Correo semanal enviado.",
		"recipients": recipients,
		"count":      count,
	})
}
