package handlers

import (
	"net/http"
	"strings"

	"casadelrey/backend/models"

	"github.com/labstack/echo/v4"
	"gorm.io/gorm"
)

type SitePhotoHandler struct {
	DB *gorm.DB
}

func NewSitePhotoHandler(db *gorm.DB) *SitePhotoHandler {
	return &SitePhotoHandler{DB: db}
}

// knownSlots es la fuente de verdad de qué slots existen y su label.
// Agregar un slot nuevo aquí es todo lo que hace falta — el admin lo
// verá automáticamente en el panel, con image_url vacío hasta que
// alguien suba una foto.
var knownSlots = []struct{ Key, Label string }{
	{"about_fundadores", "Nosotros — Retrato de los pastores fundadores"},
	{"about_pastores", "Nosotros — Retrato de los pastores"},
	{"about_visitanos", "Nosotros — Fondo de Visítanos"},
	{"about_podcast", "Nosotros — Fondo del podcast"},
	{"about_servidores", "Nosotros — Misión y visión"},
	{"about_comunidad", "Nosotros — Comunidad"},
	{"about_lideres", "Nosotros — Encuentra tu célula"},
	{"hero_nosotros", "Nosotros — Fondo del encabezado"},
	{"hero_blog", "Blog — Fondo del encabezado"},
	{"hero_galeria", "Galería — Fondo del encabezado"},
	{"hero_celulas", "Células — Fondo del encabezado"},
	{"hero_eventos", "Eventos — Fondo del encabezado"},
	{"hero_donar", "Dar — Fondo del encabezado"},
	{"hero_oracion", "Oración — Fondo del encabezado"},
	{"email_fondo", "Correos — Fondo fotográfico"},
	{"hero_comprobante", "Comprobante — Fondo del encabezado"},
	{"hero_voluntariado", "Voluntariado — Fondo del encabezado"},
	{"voluntariado_seccion", "Voluntariado — Fondo de \"¿Dónde quieres servir?\""},
	{"voluntariado_alabanza", "Voluntariado — Alabanza"},
	{"voluntariado_alabanza_2", "Voluntariado — Alabanza (foto extra para el carrusel, opcional)"},
	{"voluntariado_danza", "Voluntariado — Danza"},
	{"voluntariado_danza_2", "Voluntariado — Danza (foto extra para el carrusel, opcional)"},
	{"voluntariado_servidores", "Voluntariado — Servidores"},
	{"voluntariado_servidores_2", "Voluntariado — Servidores (foto extra para el carrusel, opcional)"},
	{"voluntariado_protocolo", "Voluntariado — Protocolo"},
	{"voluntariado_protocolo_2", "Voluntariado — Protocolo (foto extra para el carrusel, opcional)"},
	{"voluntariado_pancartas", "Voluntariado — Pancartas"},
	{"voluntariado_pancartas_2", "Voluntariado — Pancartas (foto extra para el carrusel, opcional)"},
	{"voluntariado_maestros_ninos", "Voluntariado — Maestros de Niños"},
	{"voluntariado_maestros_ninos_2", "Voluntariado — Maestros de Niños (foto extra para el carrusel, opcional)"},
	{"voluntariado_tecnicos_audiovisuales", "Voluntariado — Técnicos Audiovisuales"},
	{"voluntariado_tecnicos_audiovisuales_2", "Voluntariado — Técnicos Audiovisuales (foto extra para el carrusel, opcional)"},
	{"voluntariado_multimedia", "Voluntariado — Multimedia"},
	{"voluntariado_multimedia_2", "Voluntariado — Multimedia (foto extra para el carrusel, opcional)"},
	{"voluntariado_oracion", "Voluntariado — Oración"},
	{"voluntariado_oracion_2", "Voluntariado — Oración (foto extra para el carrusel, opcional)"},
	{"voluntariado_logistica", "Voluntariado — Logística"},
	{"voluntariado_logistica_2", "Voluntariado — Logística (foto extra para el carrusel, opcional)"},
	{"hero_perfil", "Mi Perfil — Fondo del encabezado"},
	{"hero_auth", "Login/Recuperación — Fondo de las pantallas de acceso"},
	{"hero_registro", "Crear cuenta — Fondo del encabezado"},
	{"donar_seccion", "Dar — Fondo de la sección del formulario"},
	{"hero_conectate", "Conéctate — Fondo del encabezado"},
	{"home_agenda", "Home — Fondo de la sección Agenda"},
	{"home_celulas", "Home — Células: foto para la categoría que aún no tiene la suya"},
	{"home_mensajes", "Home — Fondo de la sección Prédicas"},
	{"home_ubicacion", "Home — Fondo de la sección Ubicación"},
}

// GetSitePhotos GET /api/v1/site-photos — público, solo los slots con foto.
func (h *SitePhotoHandler) GetSitePhotos(c echo.Context) error {
	var photos []models.SitePhoto
	if err := h.DB.Where("image_url != ''").Find(&photos).Error; err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al obtener fotos."})
	}
	out := make(map[string]string, len(photos))
	for _, p := range photos {
		out[p.Key] = p.ImageURL
	}
	return c.JSON(http.StatusOK, out)
}

// GetAllSitePhotos GET /api/v1/admin/site-photos — admin ve TODOS los
// slots conocidos, incluso los que aún no tienen foto subida.
func (h *SitePhotoHandler) GetAllSitePhotos(c echo.Context) error {
	var existing []models.SitePhoto
	if err := h.DB.Find(&existing).Error; err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al obtener fotos."})
	}
	byKey := make(map[string]models.SitePhoto, len(existing))
	for _, p := range existing {
		byKey[p.Key] = p
	}

	out := make([]models.SitePhoto, 0, len(knownSlots))
	for _, slot := range knownSlots {
		if p, ok := byKey[slot.Key]; ok {
			// La etiqueta manda desde aquí: una fila guardada antes de un
			// cambio de nombre no se queda con el nombre viejo.
			p.Label = slot.Label
			out = append(out, p)
		} else {
			out = append(out, models.SitePhoto{Key: slot.Key, Label: slot.Label})
		}
	}
	// New departments get their photo slots without a frontend/backend release.
	var areas []models.VolunteerArea
	if err := h.DB.Order("sort_order, title").Find(&areas).Error; err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al obtener departamentos."})
	}
	known := map[string]bool{}
	for _, slot := range knownSlots {
		known[slot.Key] = true
	}
	for _, area := range areas {
		for _, suffix := range []string{"", "_2"} {
			key := "voluntariado_" + area.Value + suffix
			if known[key] {
				continue
			}
			label := "Voluntariado — " + area.Title
			if suffix != "" {
				label += " (foto extra, opcional)"
			}
			if photo, ok := byKey[key]; ok {
				photo.Label = label
				out = append(out, photo)
			} else {
				out = append(out, models.SitePhoto{Key: key, Label: label})
			}
			known[key] = true
		}
	}
	return c.JSON(http.StatusOK, out)
}

type updateSitePhotoReq struct {
	ImageURL string `json:"image_url"`
}

// UpdateSitePhoto PUT /api/v1/admin/site-photos/:key — crea o actualiza
// (upsert) la foto de un slot conocido.
func (h *SitePhotoHandler) UpdateSitePhoto(c echo.Context) error {
	key := c.Param("key")
	label := ""
	found := false
	for _, slot := range knownSlots {
		if slot.Key == key {
			label = slot.Label
			found = true
			break
		}
	}
	if !found && strings.HasPrefix(key, "voluntariado_") {
		value := strings.TrimPrefix(key, "voluntariado_")
		var area models.VolunteerArea
		// Accept the department key or its optional second photograph.
		values := []string{value}
		if strings.HasSuffix(value, "_2") {
			values = append(values, strings.TrimSuffix(value, "_2"))
		}
		if err := h.DB.Where("value IN ?", values).First(&area).Error; err == nil {
			label = "Voluntariado — " + area.Title
			found = true
		} else if err != gorm.ErrRecordNotFound {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al obtener el departamento."})
		}
	}
	if !found {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Slot de foto desconocido."})
	}

	var req updateSitePhotoReq
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Datos inválidos."})
	}

	var photo models.SitePhoto
	err := h.DB.Where("key = ?", key).First(&photo).Error
	if err != nil && err != gorm.ErrRecordNotFound {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al obtener la foto."})
	}
	if err == gorm.ErrRecordNotFound {
		photo = models.SitePhoto{Key: key, Label: label, ImageURL: req.ImageURL}
		if err := h.DB.Create(&photo).Error; err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al guardar."})
		}
	} else {
		photo.ImageURL = req.ImageURL
		if err := h.DB.Save(&photo).Error; err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Error al guardar."})
		}
	}
	return c.JSON(http.StatusOK, photo)
}
