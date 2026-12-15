package routes_test

import (
	"testing"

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
