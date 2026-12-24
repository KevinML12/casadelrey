package handlers

import (
	"casadelrey/backend/models"

	"gorm.io/gorm"
)

// leaderCell es la celula que le corresponde a un lider.
type leaderCell struct {
	CellID *uint
	Code   string
	Name   string
	Type   string
	// Assigned: sale de la asignacion hecha en «Células» (cells.leader_id).
	// En false, solo existe el codigo heredado puesto en «Usuarios».
	Assigned bool
}

// resolveLeaderCell dice cual es la celula de un lider, con una sola regla
// para todo el panel:
//
//  1. la celula que un administrador le asigno en «Células» (cells.leader_id);
//  2. si no tiene, el codigo heredado puesto en «Usuarios» (users.cell_code).
//
// La usan el reporte de celula (para fijar a que celula pertenece), el
// «Directorio» del lider y el formulario de reporte (para mostrarle su
// codigo). Antes cada pantalla miraba un dato distinto: «Mi célula» y el
// reporte leian la asignacion, el «Directorio» solo el codigo heredado, y un
// lider con celula asignada veia su Directorio vacio.
func resolveLeaderCell(db *gorm.DB, userID uint) (leaderCell, bool) {
	var cell models.Cell
	if err := db.Where("leader_id = ?", userID).First(&cell).Error; err == nil {
		id := cell.ID
		return leaderCell{CellID: &id, Code: cell.Code, Name: cell.Name, Type: cell.Type, Assigned: true}, true
	}
	var user models.User
	if err := db.Select("id", "cell_code", "cell_type", "cell_id").First(&user, userID).Error; err == nil && user.CellCode != "" {
		return leaderCell{CellID: user.CellID, Code: user.CellCode, Type: user.CellType}, true
	}
	return leaderCell{}, false
}
