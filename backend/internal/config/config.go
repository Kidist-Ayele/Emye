// Package config reads server settings from flags and environment variables.
// Secrets (DATABASE_URL, MELA_DEMO_PASSWORD, SMTP_PASS) come only from the environment
// and are never logged.
package config

import (
	"errors"
	"flag"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"

	"mela/internal/platform/httpx"
)

// DevOrigins are allowed by default outside production: the Next.js dev server
// (`npm run dev` uses 5173) and the usual `next start`/local static-server port.
var DevOrigins = []string{"http://localhost:3000", "http://localhost:5173"}

// Config is everything main needs.
type Config struct {
	Production bool   // MELA_ENV=production
	Addr       string // -addr / MELA_ADDR, else ":$PORT" (Render), else ":8080"

	DatabaseURL string // DATABASE_URL: PostgreSQL. Required in production.
	DataFile    string // -data / MELA_DATA: JSON snapshot for the in-memory dev store

	WebDir     string // -web / MELA_WEB_DIR: optional built PWA to serve at /
	ConsoleDir string // -console / MELA_CONSOLE_DIR: optional built console at /console/

	AllowedOrigins []string      // MELA_ALLOWED_ORIGINS (comma-separated)
	TrustProxy     bool          // MELA_TRUST_PROXY: use X-Forwarded-For for rate limits
	StaffTokenTTL  time.Duration // MELA_STAFF_TOKEN_TTL, default 12h

	SeedDemo     bool   // MELA_SEED_DEMO (default true)
	DemoPassword string // MELA_DEMO_PASSWORD
}

// Load parses args (without the program name) and the environment.
func Load(args []string, getenv func(string) string) (Config, error) {
	env := func(k, def string) string {
		if v := strings.TrimSpace(getenv(k)); v != "" {
			return v
		}
		return def
	}
	var c Config
	c.Production = strings.EqualFold(env("MELA_ENV", ""), "production")

	defAddr := ":8080"
	if p := env("PORT", ""); p != "" {
		defAddr = ":" + p
	}
	fs := flag.NewFlagSet("mela", flag.ContinueOnError)
	fs.StringVar(&c.Addr, "addr", env("MELA_ADDR", defAddr), "listen address")
	defData := "data/mela.json"
	if c.Production {
		defData = ""
	}
	fs.StringVar(&c.DataFile, "data", env("MELA_DATA", defData), "JSON snapshot for the in-memory store (dev only; empty = memory only)")
	fs.StringVar(&c.WebDir, "web", env("MELA_WEB_DIR", ""), "built PWA to serve at / (web/dist)")
	fs.StringVar(&c.ConsoleDir, "console", env("MELA_CONSOLE_DIR", ""), "built console to serve at /console/ (console/dist)")
	if err := fs.Parse(args); err != nil {
		return c, err
	}

	c.DatabaseURL = env("DATABASE_URL", "")
	if c.Production && c.DatabaseURL == "" {
		return c, errors.New("DATABASE_URL is required when MELA_ENV=production")
	}

	origins, err := httpx.ParseOrigins(env("MELA_ALLOWED_ORIGINS", ""))
	if err != nil {
		return c, fmt.Errorf("MELA_ALLOWED_ORIGINS: %w", err)
	}
	if len(origins) == 0 {
		if c.Production {
			return c, errors.New("MELA_ALLOWED_ORIGINS is required when MELA_ENV=production (for example https://emye-blond.vercel.app)")
		}
		origins = DevOrigins
	}
	c.AllowedOrigins = origins

	if c.TrustProxy, err = boolEnv(env, "MELA_TRUST_PROXY", false); err != nil {
		return c, err
	}
	if c.SeedDemo, err = boolEnv(env, "MELA_SEED_DEMO", true); err != nil {
		return c, err
	}
	c.StaffTokenTTL = 12 * time.Hour
	if v := env("MELA_STAFF_TOKEN_TTL", ""); v != "" {
		d, err := time.ParseDuration(v)
		if err != nil || d < time.Minute || d > 30*24*time.Hour {
			return c, fmt.Errorf("MELA_STAFF_TOKEN_TTL %q: use a duration between 1m and 720h, like 12h", v)
		}
		c.StaffTokenTTL = d
	}
	c.DemoPassword = getenv("MELA_DEMO_PASSWORD")
	return c, nil
}

func boolEnv(env func(k, def string) string, key string, def bool) (bool, error) {
	v := env(key, "")
	if v == "" {
		return def, nil
	}
	b, err := strconv.ParseBool(v)
	if err != nil {
		return def, fmt.Errorf("%s %q: use true or false", key, v)
	}
	return b, nil
}

// FromOS loads from os.Args and the process environment.
func FromOS() (Config, error) { return Load(os.Args[1:], os.Getenv) }
