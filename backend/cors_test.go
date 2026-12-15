package main

import (
	"testing"

	"github.com/stretchr/testify/require"
)

func TestCORSOriginsExcludeLocalhostInProduction(t *testing.T) {
	prod := corsOrigins("production", "https://casadelreyhue.vercel.app")
	require.Contains(t, prod, "https://casadelreyhue.vercel.app")
	require.NotContains(t, prod, "http://localhost:5173")
	require.NotContains(t, prod, "http://localhost:3000")

	dev := corsOrigins("development", "")
	require.Contains(t, dev, "http://localhost:5173")
}
