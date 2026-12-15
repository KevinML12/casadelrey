package routes_test

import (
	"testing"

	"casadelrey/backend/models"

	"github.com/stretchr/testify/require"
)

func TestLeaderBoletaCannotLinkAnotherLeadersReport(t *testing.T) {
	f := newSecurityFixture(t)
	admin := f.users["admin"]
	foreign := models.CellReport{CellName: "Ajena", MeetingDate: "2026-12-01", LeaderID: &admin.ID, Status: "pendiente"}
	require.NoError(t, f.db.Create(&foreign).Error)
	leader := f.users["leader"]
	own := models.CellReport{CellName: "Propia", MeetingDate: "2026-12-01", LeaderID: &leader.ID, Status: "pendiente"}
	require.NoError(t, f.db.Create(&own).Error)

	body := map[string]interface{}{"guest_name": "Invitado", "date": "2026-12-01", "category": "nuevo", "cell_report_id": foreign.ID}
	assertStatus(t, f.req(t, "POST", "/api/v1/admin/boletas", "leader", body), 403)
	body["cell_report_id"] = own.ID
	assertStatus(t, f.req(t, "POST", "/api/v1/admin/boletas", "leader", body), 201)
}
