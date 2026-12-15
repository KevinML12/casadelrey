package routes_test

import (
	"encoding/json"
	"testing"
	"time"

	"casadelrey/backend/models"

	"github.com/stretchr/testify/require"
)

func TestWeeklyPetitionsHideContactFromLeaders(t *testing.T) {
	f := newSecurityFixture(t)
	require.NoError(t, f.db.Create(&models.Petition{Name: "Persona", Email: "PRIVATE_EMAIL@example.invalid", Phone: "PRIVATE_PHONE", Subject: "Salud", Message: "Oracion"}).Error)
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
	last := models.Petition{Name: "B", Subject: "Semana anterior", Message: "m"}
	require.NoError(t, f.db.Create(&last).Error)
	require.NoError(t, f.db.Model(&last).Update("created_at", time.Now().AddDate(0, 0, -7)).Error)
	last2 := models.Petition{Name: "C", Subject: "Semana anterior 2", Message: "m"}
	require.NoError(t, f.db.Create(&last2).Error)
	require.NoError(t, f.db.Model(&last2).Update("created_at", time.Now().AddDate(0, 0, -7)).Error)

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
