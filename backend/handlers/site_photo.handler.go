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
//
// La etiqueta es "Página — dónde sale la foto": el panel agrupa por la
// página y muestra el resto tal cual, así que debe decir el lugar que la
// foto ocupa HOY en el sitio (no "fondo" ni "carrusel": ya no los hay).
// El orden de esta lista es el orden en que el panel muestra las páginas.
var knownSlots = []struct{ Key, Label string }{
	{"home_ubicacion", "Inicio — Visítanos"},
	{"home_agenda", "Inicio — Próximos eventos"},
	{"home_mensajes", "Inicio — Mensajes"},
	{"home_celulas", "Inicio — Células, para el tipo que aún no tiene foto"},
	{"hero_nosotros", "Nosotros — Foto que abre la página"},
	{"about_fundadores", "Nosotros — Retrato de los pastores fundadores"},
	{"about_pastores", "Nosotros — Retrato de los pastores (también en el Inicio)"},
	{"about_servidores", "Nosotros — Misión y visión, foto grande"},
	{"about_comunidad", "Nosotros — Misión y visión, foto chica"},
	{"about_lideres", "Nosotros — Foto de «Encuentra tu célula»"},
	{"about_visitanos", "Nosotros — Foto de «Te esperamos en casa»"},
	{"about_podcast", "Nosotros — Foto del podcast"},
	{"hero_celulas", "Células — Foto que abre la página"},
	{"hero_voluntariado", "Voluntariado — Foto que abre la página"},
	{"voluntariado_seccion", "Voluntariado — Foto de «¿Dónde quieres servir?»"},
	{"voluntariado_alabanza", "Voluntariado — Alabanza"},
	{"voluntariado_alabanza_2", "Voluntariado — Alabanza, segunda foto (opcional)"},
	{"voluntariado_danza", "Voluntariado — Danza"},
	{"voluntariado_danza_2", "Voluntariado — Danza, segunda foto (opcional)"},
	{"voluntariado_servidores", "Voluntariado — Servidores"},
	{"voluntariado_servidores_2", "Voluntariado — Servidores, segunda foto (opcional)"},
	{"voluntariado_protocolo", "Voluntariado — Protocolo"},
	{"voluntariado_protocolo_2", "Voluntariado — Protocolo, segunda foto (opcional)"},
	{"voluntariado_pancartas", "Voluntariado — Pancartas"},
	{"voluntariado_pancartas_2", "Voluntariado — Pancartas, segunda foto (opcional)"},
	{"voluntariado_maestros_ninos", "Voluntariado — Maestros de Niños"},
	{"voluntariado_maestros_ninos_2", "Voluntariado — Maestros de Niños, segunda foto (opcional)"},
	{"voluntariado_tecnicos_audiovisuales", "Voluntariado — Técnicos Audiovisuales"},
	{"voluntariado_tecnicos_audiovisuales_2", "Voluntariado — Técnicos Audiovisuales, segunda foto (opcional)"},
	{"voluntariado_multimedia", "Voluntariado — Multimedia"},
	{"voluntariado_multimedia_2", "Voluntariado — Multimedia, segunda foto (opcional)"},
	{"voluntariado_oracion", "Voluntariado — Oración"},
	{"voluntariado_oracion_2", "Voluntariado — Oración, segunda foto (opcional)"},
	{"voluntariado_logistica", "Voluntariado — Logística"},
	{"voluntariado_logistica_2", "Voluntariado — Logística, segunda foto (opcional)"},
	{"hero_eventos", "Eventos — Foto que abre la página"},
	{"hero_blog", "Blog — Foto que abre la página y cada mensaje"},
	{"hero_galeria", "Galería — Foto que abre la página"},
	{"hero_conectate", "Conéctate — Foto que abre la página"},
	{"hero_oracion", "Oración — Foto que abre la página (también la visión del Inicio)"},
	{"hero_donar", "Dar — Foto que abre la página"},
	{"donar_seccion", "Dar — Foto junto al formulario"},
	{"hero_comprobante", "Comprobante — Foto que abre la página"},
	{"hero_auth", "Ingreso — Pantallas de acceso y recuperación"},
	{"hero_registro", "Ingreso — Crear cuenta, foto que abre la página"},
	{"hero_perfil", "Ingreso — Mi perfil, foto que abre la página"},
	{"email_fondo", "Correos — Foto de fondo"},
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
				label += ", segunda foto (opcional)"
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
