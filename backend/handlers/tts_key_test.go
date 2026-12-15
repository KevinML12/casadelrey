package handlers

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/stretchr/testify/require"
)

const fakeGoogleKey = "AIza-controlled-test-key"

func TestGoogleCloudTTSSendsKeyInHeaderNotURL(t *testing.T) {
	var gotHeader, gotQuery string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotHeader = r.Header.Get("X-Goog-Api-Key")
		gotQuery = r.URL.RawQuery
		w.WriteHeader(http.StatusForbidden)
	}))
	defer srv.Close()
	prev := googleTTSEndpoint
	googleTTSEndpoint = srv.URL
	defer func() { googleTTSEndpoint = prev }()

	_, err := fetchGoogleCloudTTS("hola", fakeGoogleKey)
	require.Error(t, err)
	require.Equal(t, fakeGoogleKey, gotHeader)
	require.NotContains(t, gotQuery, fakeGoogleKey)
	require.NotContains(t, err.Error(), fakeGoogleKey)
}

func TestGoogleCloudTTSNetworkErrorDoesNotContainKey(t *testing.T) {
	srv := httptest.NewServer(http.NotFoundHandler())
	url := srv.URL
	srv.Close() // conexion rechazada: *url.Error incluye la URL completa
	prev := googleTTSEndpoint
	googleTTSEndpoint = url
	defer func() { googleTTSEndpoint = prev }()

	_, err := fetchGoogleCloudTTS("hola", fakeGoogleKey)
	require.Error(t, err)
	require.NotContains(t, err.Error(), fakeGoogleKey)
}
