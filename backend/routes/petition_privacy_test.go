package routes_test

import (
	"encoding/json"
	"testing"
	"time"

	"casadelrey/backend/handlers"
	"casadelrey/backend/models"

	"github.com/stretchr/testify/require"
)

// midChurchWeek devuelve el jueves al mediodia (hora de Guatemala) de la
// semana de la iglesia que contiene este momento, desplazado weeks semanas.
//
// Estas pruebas fechaban sus peticiones con time.Now(). La base de pruebas
// es SQLite, que compara las fechas como texto: cuando la maquina corre en
// UTC (GitHub) y en Guatemala todavia es domingo por la noche, "ahora" ya
// lleva fecha de lunes y cae fuera de la semana que el servidor calcula en
// hora de Guatemala. Las dos pruebas fallaban seis horas cada semana, de
// domingo 18:00 a medianoche de Guatemala, y bloqueaban cualquier fusion en
// ese rato. Fechadas a mitad de semana y en la zona de la iglesia, el
// resultado no depende de la hora ni de la zona en que corren. En produccion
// (PostgreSQL, timestamptz) la comparacion siempre fue correcta.
func midChurchWeek(weeks int) time.Time {
	local := time.Now().In(handlers.ChurchLocation)
	weekday := int(local.Weekday())
	if weekday == 0 {
		weekday = 7 // domingo cierra la semana
	}
	monday := time.Date(local.Year(), local.Month(), local.Day()-(weekday-1), 0, 0, 0, 0, handlers.ChurchLocation)
	return monday.AddDate(0, 0, 7*weeks+3).Add(12 * time.Hour)
}

func TestWeeklyPetitionsHideContactFromLeaders(t *testing.T) {
	f := newSecurityFixture(t)
	petition := models.Petition{Name: "Persona", Email: "PRIVATE_EMAIL@example.invalid", Phone: "PRIVATE_PHONE", Subject: "Salud", Message: "Oracion"}
	require.NoError(t, f.db.Create(&petition).Error)
	require.NoError(t, f.db.Model(&petition).Update("created_at", midChurchWeek(0)).Error)
	leader := f.req(t, "GET", "/api/v1/admin/petitions/weekly", "leader", nil)
	assertStatus(t, leader, 200)
	require.Contains(t, leader.Body.String(), "Oracion")
	require.NotContains(t, leader.Body.String(), "PRIVATE_EMAIL")
	require.NotContains(t, leader.Body.String(), "PRIVATE_PHONE")
	admin := f.req(t, "GET", "/api/v1/admin/petitions/weekly", "admin", nil)
	require.Contains(t, admin.Body.String(), "PRIVATE_PHONE")
}

func TestManualDigestCanResendPreviousWeek(t *testing.T) {
	f := newSecurityFixture(t)
	current := models.Petition{Name: "A", Subject: "Esta semana", Message: "m"}
	require.NoError(t, f.db.Create(&current).Error)
	require.NoError(t, f.db.Model(&current).Update("created_at", midChurchWeek(0)).Error)
	last := models.Petition{Name: "B", Subject: "Semana anterior", Message: "m"}
	require.NoError(t, f.db.Create(&last).Error)
	require.NoError(t, f.db.Model(&last).Update("created_at", midChurchWeek(-1)).Error)
	last2 := models.Petition{Name: "C", Subject: "Semana anterior 2", Message: "m"}
	require.NoError(t, f.db.Create(&last2).Error)
	require.NoError(t, f.db.Model(&last2).Update("created_at", midChurchWeek(-1)).Error)

	var body struct {
		Count int `json:"count"`
	}
	res := f.req(t, "POST", "/api/v1/admin/petitions/weekly/send", "admin", nil)
	assertStatus(t, res, 200)
	require.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
	require.Equal(t, 1, body.Count)

	res = f.req(t, "POST", "/api/v1/admin/petitions/weekly/send?semana=anterior", "admin", nil)
	assertStatus(t, res, 200)
	require.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
	require.Equal(t, 2, body.Count)
}
