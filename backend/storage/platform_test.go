package storage

import (
	"os"
	"runtime"
	"testing"

	"github.com/stretchr/testify/require"
)

// requirePrivatePerm comprueba permisos 0600. Windows no expone bits Unix
// (os.Stat devuelve 0666), asi que alli la verificacion no aplica; en Linux,
// donde corren el CI y Render, se exige siempre.
func requirePrivatePerm(t *testing.T, info os.FileInfo) {
	t.Helper()
	if runtime.GOOS == "windows" {
		return
	}
	require.EqualValues(t, 0600, info.Mode().Perm())
}

// symlinkOrSkip crea un enlace simbolico. En Windows sin modo desarrollador
// crear symlinks requiere privilegios; en ese caso se omite la prueba en vez
// de fallar. En Linux un error sigue siendo una falla real.
func symlinkOrSkip(t *testing.T, oldname, newname string) {
	t.Helper()
	if err := os.Symlink(oldname, newname); err != nil {
		if runtime.GOOS == "windows" {
			t.Skipf("symlinks no disponibles en este Windows: %v", err)
		}
		require.NoError(t, err)
	}
}
