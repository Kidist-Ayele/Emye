// Command server runs the Mela API.
//
// Production (Render): set MELA_ENV=production, DATABASE_URL (PostgreSQL),
// MELA_ALLOWED_ORIGINS and MELA_DEMO_PASSWORD. Migrations run at startup.
// Local development without a database: `go run ./cmd/server` keeps data in memory and in
// data/mela.json. With -web and -console it also serves the built PWA and console, so a
// local demo is one binary behind one address.
package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"mela/internal/app"
	"mela/internal/auth"
	"mela/internal/config"
	"mela/internal/platform/store"
	"mela/internal/platform/store/postgres"
	"mela/internal/seed"
)

func main() {
	cfg, err := config.FromOS()
	if err != nil {
		log.Fatalf("config: %v", err)
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	st, err := openStore(ctx, cfg)
	if err != nil {
		log.Fatalf("store: %v", err)
	}
	defer st.Close()

	if cfg.SeedDemo {
		if err := seed.Apply(ctx, st, seed.Options{Password: cfg.DemoPassword, Production: cfg.Production}); err != nil {
			log.Fatalf("seed: %v", err)
		}
	}

	srv := &http.Server{
		Addr: cfg.Addr,
		Handler: app.New(st, app.Options{
			AllowedOrigins: cfg.AllowedOrigins,
			Auth:           auth.Options{StaffTokenTTL: cfg.StaffTokenTTL, TrustProxy: cfg.TrustProxy},
			WebDir:         cfg.WebDir,
			ConsoleDir:     cfg.ConsoleDir,
		}),
		ReadHeaderTimeout: 10 * time.Second,
		IdleTimeout:       120 * time.Second,
		// No ReadTimeout or WriteTimeout: either would cut Server-Sent Events streams.
		// Request bodies are capped at 64 KB by httpx.Decode instead.
	}

	errc := make(chan error, 1)
	go func() {
		log.Printf("Mela API listening on %s (CORS: %s)", cfg.Addr, strings.Join(cfg.AllowedOrigins, ", "))
		errc <- srv.ListenAndServe()
	}()
	select {
	case err := <-errc:
		if !errors.Is(err, http.ErrServerClosed) {
			log.Fatal(err)
		}
	case <-ctx.Done():
	}
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx) // SSE streams end when their request contexts are cancelled
}

func openStore(ctx context.Context, cfg config.Config) (store.Store, error) {
	if cfg.DatabaseURL == "" {
		log.Printf("WARNING: DATABASE_URL not set; using the in-memory development store (snapshot: %q). Not for production.", cfg.DataFile)
		return store.OpenMemory(cfg.DataFile)
	}
	pg, err := postgres.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return nil, err
	}
	applied, err := pg.Migrate(ctx)
	if err != nil {
		pg.Close()
		return nil, err
	}
	for _, name := range applied {
		log.Printf("database migration applied: %s", name)
	}
	log.Printf("using PostgreSQL store")
	return pg, nil
}
