package handlers

// Defectos del panel que salieron al cotejar el manual de usuario con el
// codigo (diciembre de 2026). Cada prueba reproduce uno con datos reales en
// una base SQLite en memoria propia de la prueba: lo que se comprueba es lo
// que el servidor responde, no la forma de la consulta.

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"regexp"
	"strings"
	"testing"

	"casadelrey/backend/models"

	"github.com/glebarez/sqlite"
	"github.com/labstack/echo/v4"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// panelDB abre una base en memoria que solo ve esta prueba. No reutiliza
// testutils.SetupTestDB porque esa comparte una unica base entre todas las
// pruebas del paquete y aqui se cuentan filas.
func panelDB(t *testing.T, tables ...interface{}) *gorm.DB {
	t.Helper()
	name := strings.NewReplacer("/", "_", " ", "_").Replace(t.Name())
	db, err := gorm.Open(sqlite.Open("file:"+name+"?mode=memory&cache=shared"), &gorm.Config{Logger: logger.Default.LogMode(logger.Silent)})
	if err != nil {
		t.Fatal(err)
	}
	sqlDB, err := db.DB()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = sqlDB.Close() })
	if err := db.AutoMigrate(tables...); err != nil {
		t.Fatal(err)
	}
	return db
}

type panelReq struct {
	method string
	target string
	body   string
	role   string
	userID uint
	params map[string]string
}

func panelCtx(r panelReq) (echo.Context, *httptest.ResponseRecorder) {
	if r.method == "" {
		r.method = http.MethodGet
	}
	if r.target == "" {
		r.target = "/"
	}
	var req *http.Request
	if r.body != "" {
		req = httptest.NewRequest(r.method, r.target, strings.NewReader(r.body))
		req.Header.Set(echo.HeaderContentType, echo.MIMEApplicationJSON)
	} else {
		req = httptest.NewRequest(r.method, r.target, nil)
	}
	rec := httptest.NewRecorder()
	c := echo.New().NewContext(req, rec)
	if r.role != "" {
		c.Set("user_role", r.role)
	}
	if r.userID != 0 {
		c.Set("user_id", r.userID)
	}
	names, values := []string{}, []string{}
	for k, v := range r.params {
		names, values = append(names, k), append(values, v)
	}
	c.SetParamNames(names...)
	c.SetParamValues(values...)
	return c, rec
}

func panelJSON(t *testing.T, rec *httptest.ResponseRecorder, out interface{}) {
	t.Helper()
	if err := json.Unmarshal(rec.Body.Bytes(), out); err != nil {
		t.Fatalf("respuesta no es JSON (%d): %s", rec.Code, rec.Body.String())
	}
}

func mustCreate(t *testing.T, db *gorm.DB, value interface{}) {
	t.Helper()
	if err := db.Create(value).Error; err != nil {
		t.Fatal(err)
	}
}

// ── 1. Peticiones: una antigua sin responder tiene que poder encontrarse ──

func TestPeticiones_FiltroSinResponder(t *testing.T) {
	db := panelDB(t, &models.Petition{})
	for i := 1; i <= 25; i++ {
		mustCreate(t, db, &models.Petition{Name: fmt.Sprintf("Respondida %d", i), Subject: "Salud", Message: "Gracias", IsAnswered: true})
	}
	// GORM omite el false de un campo con default: se fija aparte.
	vieja := models.Petition{Name: "Marta antigua", Subject: "Trabajo", Message: "Sigo esperando"}
	mustCreate(t, db, &vieja)
	db.Model(&models.Petition{}).Where("id = ?", vieja.ID).Update("is_answered", false)
	db.Exec("UPDATE petitions SET created_at = '2020-01-01' WHERE id = ?", vieja.ID)

	h := NewPetitionHandler(db)

	// Sin filtro, la mas antigua no entra en la primera pagina de 20.
	c, rec := panelCtx(panelReq{target: "/admin/petitions", role: "admin"})
	if err := h.GetAllPetitions(c); err != nil {
		t.Fatal(err)
	}
	var todas struct {
		Data []models.Petition `json:"data"`
		Meta PageMeta          `json:"meta"`
	}
	panelJSON(t, rec, &todas)
	if todas.Meta.Total != 26 || todas.Meta.Pages != 2 || len(todas.Data) != 20 {
		t.Fatalf("pagina 1: total=%d paginas=%d filas=%d", todas.Meta.Total, todas.Meta.Pages, len(todas.Data))
	}
	for _, p := range todas.Data {
		if p.ID == vieja.ID {
			t.Fatal("la peticion antigua no deberia caber en la primera pagina; la prueba ya no reproduce el caso")
		}
	}

	// Con el filtro, es la unica.
	c, rec = panelCtx(panelReq{target: "/admin/petitions?answered=false", role: "admin"})
	if err := h.GetAllPetitions(c); err != nil {
		t.Fatal(err)
	}
	if rec.Code != http.StatusOK {
		t.Fatalf("answered=false: %d %s", rec.Code, rec.Body.String())
	}
	var pendientes struct {
		Data []models.Petition `json:"data"`
		Meta PageMeta          `json:"meta"`
	}
	panelJSON(t, rec, &pendientes)
	if pendientes.Meta.Total != 1 || len(pendientes.Data) != 1 || pendientes.Data[0].ID != vieja.ID {
		t.Fatalf("answered=false debia devolver solo la peticion sin responder: total=%d filas=%d", pendientes.Meta.Total, len(pendientes.Data))
	}

	c, rec = panelCtx(panelReq{target: "/admin/petitions?answered=true", role: "admin"})
	if err := h.GetAllPetitions(c); err != nil {
		t.Fatal(err)
	}
	var respondidas struct {
		Meta PageMeta `json:"meta"`
	}
	panelJSON(t, rec, &respondidas)
	if respondidas.Meta.Total != 25 {
		t.Fatalf("answered=true: total=%d, esperaba 25", respondidas.Meta.Total)
	}
}

// ── 2. Eventos: «Eliminar» solo oculta; el panel necesita saberlo y poder deshacerlo ──

func TestEventoOculto_SigueEnElPanelYSeVuelveAPublicar(t *testing.T) {
	db := panelDB(t, &models.Event{}, &models.EventRegistration{}, &models.ActivityLog{})
	ev := models.Event{Title: "Retiro de jóvenes", Date: "2030-05-10", IsActive: true}
	mustCreate(t, db, &ev)
	h := NewEventHandler(db)
	id := fmt.Sprint(ev.ID)

	listar := func(admin bool) []eventWithAvailability {
		c, rec := panelCtx(panelReq{role: "admin"})
		var err error
		if admin {
			err = h.GetAdminEvents(c)
		} else {
			err = h.GetEvents(c)
		}
		if err != nil || rec.Code != http.StatusOK {
			t.Fatalf("listar(admin=%v): %v %d %s", admin, err, rec.Code, rec.Body.String())
		}
		var out []eventWithAvailability
		panelJSON(t, rec, &out)
		return out
	}

	c, rec := panelCtx(panelReq{method: http.MethodDelete, role: "admin", userID: 1, params: map[string]string{"id": id}})
	if err := h.DeleteEvent(c); err != nil || rec.Code != http.StatusOK {
		t.Fatalf("ocultar: %v %d %s", err, rec.Code, rec.Body.String())
	}
	if got := listar(false); len(got) != 0 {
		t.Fatalf("un evento oculto no debe salir en el sitio publico: %d", len(got))
	}
	enPanel := listar(true)
	if len(enPanel) != 1 || enPanel[0].IsActive {
		t.Fatalf("el panel debe seguir viendo el evento y saber que esta oculto: %+v", enPanel)
	}

	c, rec = panelCtx(panelReq{method: http.MethodPut, body: `{"is_active":true}`, role: "admin", userID: 1, params: map[string]string{"id": id}})
	if err := h.UpdateEvent(c); err != nil || rec.Code != http.StatusOK {
		t.Fatalf("volver a publicar: %v %d %s", err, rec.Code, rec.Body.String())
	}
	if got := listar(false); len(got) != 1 || got[0].Title != "Retiro de jóvenes" {
		t.Fatalf("al mostrarlo de nuevo debe volver al sitio publico sin perder datos: %+v", got)
	}
}

func TestOcultarEvento_QueNoExiste_Retorna404(t *testing.T) {
	db := panelDB(t, &models.Event{}, &models.EventRegistration{}, &models.ActivityLog{})
	h := NewEventHandler(db)
	c, rec := panelCtx(panelReq{method: http.MethodDelete, role: "admin", userID: 1, params: map[string]string{"id": "999"}})
	if err := h.DeleteEvent(c); err != nil {
		t.Fatal(err)
	}
	if rec.Code != http.StatusNotFound {
		t.Fatalf("ocultar un evento inexistente respondio %d; esperaba 404", rec.Code)
	}
}

// ── 3. El selector ofrece «Adolescentes (JX)»: el servidor tiene que aceptarlo ──

// tiposDelSelector lee los valores que ofrece el selector del panel
// (frontend/src/lib/cellCodes.js). Si el frontend no esta en el arbol
// (imagen de Docker solo con backend/), usa la lista conocida.
func tiposDelSelector(t *testing.T) []string {
	t.Helper()
	conocidos := []string{"hombres", "mujeres", "jovenes", "adolescentes", "prejus", "ninos"}
	src, err := os.ReadFile("../../frontend/src/lib/cellCodes.js")
	if err != nil {
		return conocidos
	}
	bloque := regexp.MustCompile(`(?s)CELL_TYPES\s*=\s*\[(.*?)\];`).FindSubmatch(src)
	if bloque == nil {
		t.Fatal("no se encontro CELL_TYPES en cellCodes.js")
	}
	var out []string
	for _, m := range regexp.MustCompile(`value:\s*'([^']+)'`).FindAllSubmatch(bloque[1], -1) {
		out = append(out, string(m[1]))
	}
	if len(out) == 0 {
		t.Fatal("CELL_TYPES no trae valores")
	}
	return out
}

func TestCodigoDeCelula_AceptaTodosLosTiposDelSelector(t *testing.T) {
	db := panelDB(t, &models.User{})
	lider := models.User{Name: "Líder", Email: "lider@example.invalid", Password: "x", Role: "leader"}
	mustCreate(t, db, &lider)
	h := NewAdminHandler(db)

	for _, tipo := range tiposDelSelector(t) {
		c, rec := panelCtx(panelReq{
			method: http.MethodPut,
			body:   fmt.Sprintf(`{"cell_code":"J3","cell_type":%q}`, tipo),
			role:   "admin",
			params: map[string]string{"id": fmt.Sprint(lider.ID)},
		})
		if err := h.UpdateUserCell(c); err != nil {
			t.Fatal(err)
		}
		if rec.Code != http.StatusOK {
			t.Errorf("tipo %q: %d %s", tipo, rec.Code, rec.Body.String())
			continue
		}
		var guardado models.User
		db.First(&guardado, lider.ID)
		if guardado.CellType != tipo || guardado.CellCode != "J3" {
			t.Errorf("tipo %q no se guardo: %q %q", tipo, guardado.CellCode, guardado.CellType)
		}
	}

	c, rec := panelCtx(panelReq{method: http.MethodPut, body: `{"cell_code":"X1","cell_type":"inventado"}`, role: "admin", params: map[string]string{"id": fmt.Sprint(lider.ID)}})
	if err := h.UpdateUserCell(c); err != nil {
		t.Fatal(err)
	}
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("un tipo que no existe debe rechazarse: %d", rec.Code)
	}
}

// ── 4. Contadores rojos del Panel Lider ──

func TestContadoresDelLider_CuentanSoloLoSuyo(t *testing.T) {
	db := panelDB(t, &models.User{}, &models.Cell{}, &models.Petition{}, &models.CellReport{}, &models.Volunteer{},
		&models.PaymentReceipt{}, &models.ConnectCard{}, &models.SupportTicket{})
	yo := models.User{Name: "Líder propio", Email: "yo@example.invalid", Password: "x", Role: "leader"}
	otro := models.User{Name: "Otro líder", Email: "otro@example.invalid", Password: "x", Role: "leader"}
	mustCreate(t, db, &yo)
	mustCreate(t, db, &otro)

	// Tarjetas «Conéctate»: 2 nuevas mias, 1 mia ya contactada, 3 nuevas ajenas o sin asignar.
	for _, card := range []models.ConnectCard{
		{Name: "A", Category: "primera_vez", Status: "nuevo", LeaderAssignedID: &yo.ID},
		{Name: "B", Category: "primera_vez", Status: "nuevo", LeaderAssignedID: &yo.ID},
		{Name: "C", Category: "primera_vez", Status: "contactado", LeaderAssignedID: &yo.ID},
		{Name: "D", Category: "primera_vez", Status: "nuevo", LeaderAssignedID: &otro.ID},
		{Name: "E", Category: "primera_vez", Status: "nuevo"},
		{Name: "F", Category: "busco_celula", Status: "nuevo"},
	} {
		card := card
		mustCreate(t, db, &card)
	}

	// Voluntarios: al asignarlos a un lider pasan a «asignado» (VolunteerHandler.Assign).
	for _, v := range []models.Volunteer{
		{Name: "V1", Email: "v1@example.invalid", Status: "asignado", AssignedLeaderID: &yo.ID},
		{Name: "V2", Email: "v2@example.invalid", Status: "asignado", AssignedLeaderID: &yo.ID},
		{Name: "V3", Email: "v3@example.invalid", Status: "usuario_creado", AssignedLeaderID: &yo.ID},
		{Name: "V6", Email: "v6@example.invalid", Status: "coordinando", AssignedLeaderID: &yo.ID},
		{Name: "V4", Email: "v4@example.invalid", Status: "asignado", AssignedLeaderID: &otro.ID},
		{Name: "V5", Email: "v5@example.invalid", Status: "pendiente"},
	} {
		v := v
		mustCreate(t, db, &v)
	}

	h := NewNotificationHandler(db)
	contar := func(role string, uid uint) map[string]float64 {
		c, rec := panelCtx(panelReq{role: role, userID: uid})
		if err := h.GetCounts(c); err != nil || rec.Code != http.StatusOK {
			t.Fatalf("GetCounts(%s): %v %d", role, err, rec.Code)
		}
		var out map[string]float64
		panelJSON(t, rec, &out)
		return out
	}

	lider := contar("leader", yo.ID)
	if lider["pending_connect_cards"] != 2 {
		t.Errorf("«Conéctate» del lider: %v; esperaba 2 (solo sus tarjetas nuevas, las que ve en su lista)", lider["pending_connect_cards"])
	}
	if lider["pending_volunteers"] != 3 {
		t.Errorf("«Voluntarios» del lider: %v; esperaba 3 (los que le asignaron y aun no tienen cuenta)", lider["pending_volunteers"])
	}

	// El administrador sigue viendo el total de la iglesia.
	admin := contar("admin", 99)
	if admin["pending_connect_cards"] != 5 {
		t.Errorf("«Conéctate» del administrador: %v; esperaba 5", admin["pending_connect_cards"])
	}
	if admin["pending_volunteers"] != 1 {
		t.Errorf("«Voluntarios» del administrador: %v; esperaba 1 (inscripciones sin asignar)", admin["pending_volunteers"])
	}
}

// ── 6 y 7. La celula del lider sale de la asignacion hecha en «Células» ──

func TestDirectorioDelLider_UsaLaAsignacionDeCelulas(t *testing.T) {
	db := panelDB(t, &models.User{}, &models.Cell{})
	// Lider con celula asignada en «Células» y SIN codigo puesto en «Usuarios».
	asignado := models.User{Name: "Ana Asignada", Email: "ana@example.invalid", Password: "x", Role: "leader"}
	// Lider antiguo: solo tiene el codigo heredado en «Usuarios».
	heredado := models.User{Name: "Hugo Heredado", Email: "hugo@example.invalid", Password: "x", Role: "leader", CellCode: "H4", CellType: "hombres"}
	// Lider sin celula de ninguna forma.
	sinCelula := models.User{Name: "Sara Sin", Email: "sara@example.invalid", Password: "x", Role: "leader"}
	mustCreate(t, db, &asignado)
	mustCreate(t, db, &heredado)
	mustCreate(t, db, &sinCelula)
	cell := models.Cell{Code: "J3", Name: "Jóvenes del centro", Type: "adolescentes", LeaderID: asignado.ID, IsActive: true}
	mustCreate(t, db, &cell)
	// Miembros: uno enlazado a la celula por id, otro por el codigo heredado.
	mustCreate(t, db, &models.User{Name: "M1", Email: "m1@example.invalid", Password: "x", Role: "member", CellID: &cell.ID})
	mustCreate(t, db, &models.User{Name: "M2", Email: "m2@example.invalid", Password: "x", Role: "member", CellCode: "J3"})
	mustCreate(t, db, &models.User{Name: "M3", Email: "m3@example.invalid", Password: "x", Role: "member", CellCode: "H4"})

	h := NewLeaderDashboardHandler(db)
	directorio := func(role string, uid uint) []map[string]interface{} {
		c, rec := panelCtx(panelReq{role: role, userID: uid})
		if err := h.GetCellDirectory(c); err != nil || rec.Code != http.StatusOK {
			t.Fatalf("GetCellDirectory: %v %d %s", err, rec.Code, rec.Body.String())
		}
		var out []map[string]interface{}
		panelJSON(t, rec, &out)
		return out
	}

	propio := directorio("leader", asignado.ID)
	if len(propio) != 1 {
		t.Fatalf("el lider con celula asignada en «Células» ve %d entradas en su Directorio; esperaba 1", len(propio))
	}
	e := propio[0]
	if e["cell_code"] != "J3" || e["cell_type"] != "adolescentes" || e["cell_name"] != "Jóvenes del centro" {
		t.Errorf("la entrada debe traer los datos de la celula asignada: %+v", e)
	}
	if e["cell_id"] != float64(cell.ID) {
		t.Errorf("cell_id = %v; esperaba %d", e["cell_id"], cell.ID)
	}
	if e["member_count"] != float64(2) {
		t.Errorf("member_count = %v; esperaba 2 (por id de celula y por codigo)", e["member_count"])
	}

	viejo := directorio("leader", heredado.ID)
	if len(viejo) != 1 || viejo[0]["cell_code"] != "H4" || viejo[0]["cell_type"] != "hombres" || viejo[0]["member_count"] != float64(1) {
		t.Errorf("el codigo heredado de «Usuarios» debe seguir funcionando: %+v", viejo)
	}

	if vacio := directorio("leader", sinCelula.ID); len(vacio) != 0 {
		t.Errorf("un lider sin celula no debe ver entradas: %+v", vacio)
	}

	if todos := directorio("admin", 99); len(todos) != 2 {
		t.Errorf("el administrador debe ver a los dos lideres con celula: %d", len(todos))
	}
}
