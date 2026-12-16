package staticserv

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestMusicIsolation(t *testing.T) {
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.RequestURI() != "/song/detail?ids=123" || r.Header.Get("Cookie") != "" || r.Header.Get("Authorization") != "" {
			t.Error("unexpected music request")
		}
		w.Header().Set("Set-Cookie", "test=a")
		_, _ = w.Write([]byte(`{"code":200}`))
	}))
	defer upstream.Close()
	for _, c := range []struct {
		base, method, path string
		status             int
	}{
		{upstream.URL, "GET", "song/detail?ids=123&room=1&cookie=test", 200},
		{upstream.URL, "GET", "login", 404}, {upstream.URL, "POST", "lyric", 405}, {"", "GET", "health", 503},
	} {
		w := httptest.NewRecorder()
		req := httptest.NewRequest(c.method, "/api/music/"+c.path, nil)
		req.Header.Set("Cookie", "test=c")
		req.Header.Set("Authorization", "test")
		Handler(Config{MusicAPI: c.base}, http.NotFoundHandler()).ServeHTTP(w, req)
		if w.Code != c.status || w.Header().Get("Set-Cookie") != "" {
			t.Errorf("%s: got %d", c.path, w.Code)
		}
	}
}
