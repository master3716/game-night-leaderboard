// Package spa serves a built single-page app: real files as they are, and
// index.html for every other path so client-side routes work on reload.
package spa

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

// Handler serves the app in dir. Files under /assets/ have hashed names, so
// they are cached for a year; index.html is never cached, so a new deploy is
// picked up on the next visit.
func Handler(dir string) http.Handler {
	files := http.FileServer(http.Dir(dir))
	index := filepath.Join(dir, "index.html")

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		name := filepath.Join(dir, filepath.FromSlash(filepath.Clean("/"+r.URL.Path)))
		if info, err := os.Stat(name); err != nil || info.IsDir() {
			w.Header().Set("Cache-Control", "no-cache")
			http.ServeFile(w, r, index)
			return
		}
		if strings.HasPrefix(r.URL.Path, "/assets/") {
			w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		}
		files.ServeHTTP(w, r)
	})
}
