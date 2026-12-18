package main

import (
	"os"
	"runtime"
)

// hasPerm compara bits de permiso Unix. Windows no los expone (os.Stat da
// 0666/0777), asi que alli solo se exige que el archivo exista; en Linux,
// donde corren el CI y el respaldo real, la comprobacion es estricta.
func hasPerm(info os.FileInfo, want os.FileMode) bool {
	if runtime.GOOS == "windows" {
		return true
	}
	return info.Mode().Perm() == want
}
