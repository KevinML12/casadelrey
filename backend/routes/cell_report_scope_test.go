package routes_test

import (
	"testing"

	"casadelrey/backend/models"

	"github.com/stretchr/testify/require"
)

func TestLeaderCellReportUsesOwnCell(t *testing.T) {
	f := newSecurityFixture(t)
	leader := f.users["leader"]
	other := models.User{Name: "Otro lider", Email: "otro@example.invalid", Password: "x", Role: "leader", EmailVerified: true}
	require.NoError(t, f.db.Create(&other).Error)
	require.NoError(t, f.db.Create(&models.Cell{Code: "H1", Name: "Celula propia", Type: "hombres", LeaderID: leader.ID}).Error)
	require.NoError(t, f.db.Create(&models.Cell{Code: "M9", Name: "Celula ajena", Type: "mujeres", LeaderID: other.ID}).Error)

	// Intenta reportar a nombre de la celula ajena: el reporte queda en la suya.
	body := map[string]interface{}{"cell_code": "M9", "cell_name": "Celula ajena", "cell_type": "mujeres", "meeting_date": "2026-12-10", "total_attendees": 12}
	assertStatus(t, f.req(t, "POST", "/api/v1/admin/cell-reports", "leader", body), 201)
	var r models.CellReport
	require.NoError(t, f.db.Order("id desc").First(&r).Error)
	require.Equal(t, "H1", r.CellCode)
	require.Equal(t, "Celula propia", r.CellName)
	require.NotNil(t, r.LeaderID)
	require.Equal(t, leader.ID, *r.LeaderID)

	// Cifras negativas se rechazan.
	body["total_attendees"] = -50
	assertStatus(t, f.req(t, "POST", "/api/v1/admin/cell-reports", "leader", body), 400)
}

func TestLeaderWithLegacyCodeCannotReportAnotherCell(t *testing.T) {
	f := newSecurityFixture(t)
	leader := f.users["leader"]
	require.NoError(t, f.db.Model(&leader).Updates(map[string]interface{}{"cell_code": "J2", "cell_type": "jovenes"}).Error)
	body := map[string]interface{}{"cell_code": "H7", "cell_name": "Otra", "meeting_date": "2026-12-10"}
	assertStatus(t, f.req(t, "POST", "/api/v1/admin/cell-reports", "leader", body), 403)
	body["cell_code"] = "j2"
	body["cell_name"] = "Mi celula"
	assertStatus(t, f.req(t, "POST", "/api/v1/admin/cell-reports", "leader", body), 201)
}
