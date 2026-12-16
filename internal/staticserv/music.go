package staticserv

import (
	"encoding/json"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

// Make a fresh request so game cookies, room context and credentials stay here.
func musicHandler(base string) http.Handler {
	client := &http.Client{Timeout: 18 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	target, err := url.Parse(base)
	enabled := err == nil && target.Host != "" && (target.Scheme == "http" || target.Scheme == "https") && target.User == nil
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		fail := func(status int) { w.WriteHeader(status); _ = json.NewEncoder(w).Encode(map[string]int{"code": status}) }
		if r.Method != http.MethodGet {
			w.Header().Set("Allow", "GET")
			fail(405)
			return
		}
		route := strings.TrimPrefix(r.URL.Path, "/api/music")
		params := url.Values{}
		query := r.URL.Query()
		switch route {
		case "/song/detail", "/playlist/track/all", "/song/url/v1", "/lyric", "/health":
			for _, key := range []string{"id", "ids", "level", "limit", "offset"} {
				if query.Has(key) {
					params.Set(key, query.Get(key))
				}
			}
		default:
			fail(404)
			return
		}
		if !enabled {
			fail(503)
			return
		}
		u := target.JoinPath(route)
		u.RawQuery = params.Encode()
		req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, u.String(), nil)
		if err != nil {
			fail(502)
			return
		}
		resp, err := client.Do(req)
		if err != nil {
			fail(502)
			return
		}
		defer resp.Body.Close()
		const limit = 4 << 20
		data, err := io.ReadAll(io.LimitReader(resp.Body, limit+1))
		if err != nil || len(data) > limit || !json.Valid(data) || resp.StatusCode >= 300 && resp.StatusCode < 400 {
			fail(502)
			return
		}
		w.WriteHeader(resp.StatusCode)
		_, _ = w.Write(data)
	})
}
