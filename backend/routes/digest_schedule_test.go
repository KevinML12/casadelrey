package routes

import (
	"testing"
	"time"

	"casadelrey/backend/handlers"

	"github.com/stretchr/testify/require"
)

func TestWeeklyDigestRunsMonday7AMGuatemalaNotUTC(t *testing.T) {
	gt := handlers.ChurchLocation
	// Domingo 20 dic 2026, 23:00 UTC = 17:00 en Guatemala.
	now := time.Date(2026, 12, 20, 23, 0, 0, 0, time.UTC)
	next := nextWeekdayAt(now, gt, time.Monday, 7, 0)
	require.Equal(t, time.Date(2026, 12, 21, 7, 0, 0, 0, gt), next)
	require.Equal(t, time.Date(2026, 12, 21, 13, 0, 0, 0, time.UTC), next.UTC(), "lunes 7:00 en Guatemala es 13:00 UTC")

	// Lunes 21 dic, 02:00 UTC es todavia domingo en Guatemala: el siguiente
	// envio es ese mismo lunes a las 7:00 locales, no el lunes 28.
	now = time.Date(2026, 12, 21, 2, 0, 0, 0, time.UTC)
	require.Equal(t, time.Date(2026, 12, 21, 7, 0, 0, 0, gt), nextWeekdayAt(now, gt, time.Monday, 7, 0))

	// Justo despues del envio, el siguiente es una semana despues.
	now = time.Date(2026, 12, 21, 13, 0, 1, 0, time.UTC)
	require.Equal(t, time.Date(2026, 12, 28, 7, 0, 0, 0, gt), nextWeekdayAt(now, gt, time.Monday, 7, 0))
}
