// Package app wires every feature package into one http.Handler. main uses it, and so do
// the end-to-end API tests, so both exercise the same routes and middleware.
package app

import (
	"context"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"mela/internal/auth"
	"mela/internal/crisis"
	"mela/internal/notify"
	"mela/internal/platform/httpx"
	"mela/internal/platform/sse"
	"mela/internal/platform/store"
	"mela/internal/reports"
	"mela/internal/sessions"
)

// Options configure the handler.
type Options struct {
	AllowedOrigins []string
	Auth           auth.Options
	Sender         notify.Sender // nil = from SMTP_* environment variables
	WebDir         string        // optional built PWA served at /
	ConsoleDir     string        // optional built console served at /console/
}

// New builds the API handler with its middleware.
func New(st store.Store, opts Options) http.Handler {
	hub := sse.NewHub()
	a := auth.New(st, opts.Auth)
	mux := http.NewServeMux()

	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()
		if err := st.Ping(ctx); err != nil {
			httpx.JSON(w, http.StatusServiceUnavailable, map[string]string{"status": "unavailable", "database": "unreachable"})
			return
		}
		httpx.JSON(w, http.StatusOK, map[string]string{"status": "ok", "database": "ok"})
	})
	a.Register(mux)
	sessions.New(st, hub, a).Register(mux)
	crisis.New(st, hub, a).Register(mux)
	reports.New(st, hub, a).Register(mux)
	if opts.Sender != nil {
		notify.NewWithSender(st, a, opts.Sender).Register(mux)
	} else {
		notify.New(st, a).Register(mux)
	}

	mux.Handle("/api/", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		httpx.Error(w, http.StatusNotFound, "no such endpoint")
	}))
	if opts.ConsoleDir != "" {
		mux.Handle("/console/", http.StripPrefix("/console", spa(opts.ConsoleDir)))
	}
	if opts.WebDir != "" {
		mux.Handle("/", spa(opts.WebDir))
	}
	return httpx.Recover(httpx.Log(httpx.SecurityHeaders(httpx.CORS(opts.AllowedOrigins)(mux))))
}

// spa serves a built single-page app: real files as they are, every other path gets index.html.
func spa(dir string) http.Handler {
	files := http.FileServer(http.Dir(dir))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p := filepath.Join(dir, filepath.Clean("/"+r.URL.Path))
		if info, err := os.Stat(p); err != nil || info.IsDir() {
			if !strings.Contains(filepath.Base(r.URL.Path), ".") {
				w.Header().Set("Cache-Control", "no-cache")
				http.ServeFile(w, r, filepath.Join(dir, "index.html"))
				return
			}
		}
		if strings.HasSuffix(r.URL.Path, "sw.js") || strings.HasSuffix(r.URL.Path, "index.html") {
			w.Header().Set("Cache-Control", "no-cache")
		}
		files.ServeHTTP(w, r)
	})
}
