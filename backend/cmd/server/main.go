// Command server runs the Mela API. With -web and -console it also serves the built
// PWA and console, so the demo is one binary behind one HTTPS address.
package main

import (
	"context"
	"errors"
	"flag"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"mela/internal/auth"
	"mela/internal/crisis"
	"mela/internal/notify"
	"mela/internal/platform/httpx"
	"mela/internal/platform/sse"
	"mela/internal/platform/store"
	"mela/internal/reports"
	"mela/internal/seed"
	"mela/internal/sessions"
)

func main() {
	addr := flag.String("addr", envOr("MELA_ADDR", ":8080"), "listen address")
	dataFile := flag.String("data", envOr("MELA_DATA", "data/mela.json"), "snapshot file (empty = memory only)")
	webDir := flag.String("web", os.Getenv("MELA_WEB_DIR"), "built PWA to serve at / (web/dist)")
	consoleDir := flag.String("console", os.Getenv("MELA_CONSOLE_DIR"), "built console to serve at /console/ (console/dist)")
	flag.Parse()

	st, err := store.Open(*dataFile)
	if err != nil {
		log.Fatalf("open store: %v", err)
	}
	if err := seed.Apply(st); err != nil {
		log.Fatalf("seed: %v", err)
	}

	hub := sse.NewHub()
	a := auth.New(st)
	mux := http.NewServeMux()

	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		httpx.JSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	a.Register(mux)
	sessions.New(st, hub, a).Register(mux)
	crisis.New(st, hub, a).Register(mux)
	reports.New(st, hub, a).Register(mux)
	notify.New(st, a).Register(mux)

	mux.Handle("/api/", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		httpx.Error(w, http.StatusNotFound, "no such endpoint")
	}))
	if *consoleDir != "" {
		mux.Handle("/console/", http.StripPrefix("/console", spa(*consoleDir)))
	}
	if *webDir != "" {
		mux.Handle("/", spa(*webDir))
	}

	srv := &http.Server{
		Addr:              *addr,
		Handler:           httpx.Recover(httpx.Log(httpx.SecurityHeaders(mux))),
		ReadHeaderTimeout: 10 * time.Second,
		IdleTimeout:       120 * time.Second,
		// No WriteTimeout: Server-Sent Events streams stay open.
	}

	go func() {
		log.Printf("Mela API listening on %s", *addr)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatal(err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	<-stop
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	_ = srv.Shutdown(ctx)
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

func envOr(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}
