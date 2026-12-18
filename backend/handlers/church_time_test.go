package handlers

import (
	"testing"
	"time"

	"github.com/stretchr/testify/require"
)

func TestChurchLocationIsUTCMinus6(t *testing.T) {
	_, offset := time.Date(2026, 7, 1, 12, 0, 0, 0, ChurchLocation).Zone()
	require.Equal(t, -6*60*60, offset, "Guatemala es UTC-6 todo el ano")
}

func TestWeekBoundsUseGuatemalaTime(t *testing.T) {
	// Lunes 21 dic 2026 03:00 UTC = domingo 20 dic 21:00 en Guatemala:
	// todavia es la semana del lunes 14.
	start, end := weekBoundsAt(time.Date(2026, 12, 21, 3, 0, 0, 0, time.UTC))
	require.Equal(t, time.Date(2026, 12, 14, 0, 0, 0, 0, ChurchLocation), start)
	require.Equal(t, time.Date(2026, 12, 21, 0, 0, 0, 0, ChurchLocation), end)
}

func TestScheduledDigestCoversPreviousFullWeek(t *testing.T) {
	// El envio automatico corre el lunes 21 dic a las 7:00 de Guatemala.
	sendAt := time.Date(2026, 12, 21, 7, 0, 0, 0, ChurchLocation)
	start, end := previousWeekBoundsAt(sendAt)
	require.Equal(t, time.Date(2026, 12, 14, 0, 0, 0, 0, ChurchLocation), start)
	require.Equal(t, time.Date(2026, 12, 21, 0, 0, 0, 0, ChurchLocation), end)
	require.Equal(t, 7*24*time.Hour, end.Sub(start))
}
