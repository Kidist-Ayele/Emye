package config

import (
	"slices"
	"strings"
	"testing"
	"time"
)

func load(t *testing.T, env map[string]string, args ...string) (Config, error) {
	t.Helper()
	return Load(args, func(k string) string { return env[k] })
}

func TestDevelopmentDefaults(t *testing.T) {
	c, err := load(t, nil)
	if err != nil {
		t.Fatal(err)
	}
	if c.Production || c.Addr != ":8080" || c.DataFile != "data/mela.json" || c.DatabaseURL != "" || !c.SeedDemo ||
		c.StaffTokenTTL != 12*time.Hour || !slices.Equal(c.AllowedOrigins, DevOrigins) {
		t.Fatalf("defaults = %+v", c)
	}
}

func TestRenderPortAndOverrides(t *testing.T) {
	c, err := load(t, map[string]string{"PORT": "10000"})
	if err != nil || c.Addr != ":10000" {
		t.Fatalf("PORT: %+v %v", c.Addr, err)
	}
	c, _ = load(t, map[string]string{"PORT": "10000", "MELA_ADDR": "127.0.0.1:9000"})
	if c.Addr != "127.0.0.1:9000" {
		t.Fatalf("MELA_ADDR must win over PORT: %s", c.Addr)
	}
	c, _ = load(t, map[string]string{"PORT": "10000"}, "-addr", ":7000")
	if c.Addr != ":7000" {
		t.Fatalf("-addr must win: %s", c.Addr)
	}
}

func TestProductionRequirements(t *testing.T) {
	prod := map[string]string{"MELA_ENV": "production"}
	if _, err := load(t, prod); err == nil || !strings.Contains(err.Error(), "DATABASE_URL") {
		t.Fatalf("production without DATABASE_URL: %v", err)
	}
	prod["DATABASE_URL"] = "postgres://user:pw@db/mela"
	if _, err := load(t, prod); err == nil || !strings.Contains(err.Error(), "MELA_ALLOWED_ORIGINS") {
		t.Fatalf("production without origins: %v", err)
	}
	prod["MELA_ALLOWED_ORIGINS"] = "https://emye-blond.vercel.app/, https://EMYE.example.org"
	c, err := load(t, prod)
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(c.AllowedOrigins, []string{"https://emye-blond.vercel.app", "https://emye.example.org"}) || c.DataFile != "" {
		t.Fatalf("production config = %+v", c)
	}
}

func TestInvalidValues(t *testing.T) {
	for _, env := range []map[string]string{
		{"MELA_ALLOWED_ORIGINS": "*"},
		{"MELA_ALLOWED_ORIGINS": "https://*.vercel.app"},
		{"MELA_ALLOWED_ORIGINS": "emye-blond.vercel.app"},
		{"MELA_ALLOWED_ORIGINS": "https://emye-blond.vercel.app/path"},
		{"MELA_TRUST_PROXY": "maybe"},
		{"MELA_STAFF_TOKEN_TTL": "forever"},
		{"MELA_STAFF_TOKEN_TTL": "1s"},
	} {
		if _, err := load(t, env); err == nil {
			t.Errorf("%v accepted", env)
		}
	}
}
