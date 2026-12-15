package handlers

import "time"

// ChurchLocation es la zona horaria de la iglesia. Render corre en UTC, asi
// que todo calculo de "semana" o "lunes 7:00" debe hacerse aqui y no con la
// hora del servidor. El Dockerfile instala tzdata; si faltara (por ejemplo un
// Windows sin base de zonas), Guatemala no usa horario de verano y UTC-6 fijo
// es equivalente.
var ChurchLocation = loadChurchLocation()

func loadChurchLocation() *time.Location {
	if loc, err := time.LoadLocation("America/Guatemala"); err == nil {
		return loc
	}
	return time.FixedZone("CST", -6*60*60)
}

// weekBoundsAt devuelve el lunes 00:00 (hora de Guatemala) de la semana que
// contiene now y el lunes siguiente (exclusivo).
func weekBoundsAt(now time.Time) (start, end time.Time) {
	local := now.In(ChurchLocation)
	weekday := int(local.Weekday())
	if weekday == 0 {
		weekday = 7 // domingo cierra la semana
	}
	start = time.Date(local.Year(), local.Month(), local.Day()-(weekday-1), 0, 0, 0, 0, ChurchLocation)
	return start, start.AddDate(0, 0, 7)
}

// previousWeekBoundsAt devuelve la semana completa (lunes a domingo) anterior
// a la que contiene now: la que resume el envio automatico de los lunes.
func previousWeekBoundsAt(now time.Time) (start, end time.Time) {
	thisMonday, _ := weekBoundsAt(now)
	return thisMonday.AddDate(0, 0, -7), thisMonday
}
