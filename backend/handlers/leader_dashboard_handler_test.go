package handlers_test

import (
	"net/http"
	"testing"

	"casadelrey/backend/handlers"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// ─── GetLeaderKPIs ────────────────────────────────────────────────────────────

func TestGetLeaderKPIs_Retorna200(t *testing.T) {
	db, mock, sqlDB := newMockDB(t)
	defer sqlDB.Close()
	h := handlers.NewLeaderDashboardHandler(db)

	// COUNT total_reports
	mock.ExpectQuery(`SELECT count\(\*\) FROM "cell_reports"`).
		WillReturnRows(sqlmock.NewRows([]string{"count"}).AddRow(10))
	// COUNT pending_reports
	mock.ExpectQuery(`SELECT count\(\*\) FROM "cell_reports"`).
		WillReturnRows(sqlmock.NewRows([]string{"count"}).AddRow(2))
	// COUNT approved_reports
	mock.ExpectQuery(`SELECT count\(\*\) FROM "cell_reports"`).
		WillReturnRows(sqlmock.NewRows([]string{"count"}).AddRow(8))
	// COUNT total_boletas
	mock.ExpectQuery(`SELECT count\(\*\) FROM "member_boleta"`).
		WillReturnRows(sqlmock.NewRows([]string{"count"}).AddRow(15))
	// COUNT total_volunteers
	mock.ExpectQuery(`SELECT count\(\*\) FROM "volunteers"`).
		WillReturnRows(sqlmock.NewRows([]string{"count"}).AddRow(3))
	// SUM total_attendees
	mock.ExpectQuery(`SELECT .* FROM "cell_reports"`).
		WillReturnRows(sqlmock.NewRows([]string{"coalesce"}).AddRow(120))
	// SUM total_converts
	mock.ExpectQuery(`SELECT .* FROM "cell_reports"`).
		WillReturnRows(sqlmock.NewRows([]string{"coalesce"}).AddRow(5))
	// Últimos 5 reportes
	mock.ExpectQuery(`SELECT .* FROM "cell_reports"`).
		WillReturnRows(sqlmock.NewRows([]string{"id", "cell_name"}).
			AddRow(10, "Célula Norte").
			AddRow(9, "Célula Norte"))

	c, rec := newCtx(t, ctxOpts{method: "GET", role: "leader", userID: 3})
	require.NoError(t, h.GetLeaderKPIs(c))
	assert.Equal(t, http.StatusOK, rec.Code)

	var resp map[string]interface{}
	decodeBody(t, rec, &resp)
	assert.Equal(t, float64(10), resp["total_reports"])
	assert.Equal(t, float64(2),  resp["pending_reports"])
}

// ─── GetCellDirectory ─────────────────────────────────────────────────────────
//
// El comportamiento (asignación en «Células» primero, código heredado después,
// conteo de miembros) se prueba con datos reales en
// TestDirectorioDelLider_UsaLaAsignacionDeCelulas (panel_cotejo_test.go).
// Aquí solo se fija que el líder consulte únicamente su propia fila y que un
// fallo de la base responda 500.

func TestGetCellDirectory_Leader_SoloConsultaSuFila(t *testing.T) {
	db, mock, sqlDB := newMockDB(t)
	defer sqlDB.Close()
	h := handlers.NewLeaderDashboardHandler(db)

	mock.ExpectQuery(`SELECT .* FROM "users" WHERE role = \$1 AND id = \$2`).
		WithArgs("leader", 7).
		WillReturnRows(sqlmock.NewRows([]string{"id", "name", "email"}).AddRow(7, "Pedro", "p@t.com"))
	// Célula asignada en «Células».
	mock.ExpectQuery(`SELECT .* FROM "cells" WHERE leader_id = \$1`).
		WithArgs(7, 1).
		WillReturnRows(sqlmock.NewRows([]string{"id", "code", "name", "type", "leader_id"}).AddRow(4, "J3", "Jóvenes", "jovenes", 7))
	mock.ExpectQuery(`SELECT count\(\*\) FROM "users"`).
		WillReturnRows(sqlmock.NewRows([]string{"count"}).AddRow(12))

	c, rec := newCtx(t, ctxOpts{method: "GET", role: "leader", userID: 7})
	require.NoError(t, h.GetCellDirectory(c))
	assert.Equal(t, http.StatusOK, rec.Code)

	var resp []map[string]interface{}
	decodeBody(t, rec, &resp)
	require.Len(t, resp, 1)
	assert.Equal(t, "J3", resp[0]["cell_code"])
	assert.Equal(t, float64(12), resp[0]["member_count"])
	require.NoError(t, mock.ExpectationsWereMet())
}

func TestGetCellDirectory_ErrorDB_Retorna500(t *testing.T) {
	db, mock, sqlDB := newMockDB(t)
	defer sqlDB.Close()
	h := handlers.NewLeaderDashboardHandler(db)

	mock.ExpectQuery(`SELECT .* FROM "users"`).WillReturnError(assert.AnError)

	c, rec := newCtx(t, ctxOpts{method: "GET", role: "admin", userID: 1})
	require.NoError(t, h.GetCellDirectory(c))
	assert.Equal(t, http.StatusInternalServerError, rec.Code)
}
