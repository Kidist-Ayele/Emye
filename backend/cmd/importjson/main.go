// Command importjson copies an old JSON snapshot (data/mela.json from the in-memory store)
// into PostgreSQL. See docs/database.md.
//
//	DATABASE_URL=postgres://... go run ./cmd/importjson -from data/mela.json [-dry-run]
//
// It first writes a byte-for-byte backup next to the snapshot (mela.json.backup-<UTC time>),
// applies any pending migrations, then imports everything in one transaction. Rows that
// already exist are left untouched, so it is safe to run again. The snapshot itself is
// never modified or deleted.
package main

import (
	"bytes"
	"context"
	"flag"
	"fmt"
	"log"
	"os"
	"time"

	"mela/internal/platform/store"
	"mela/internal/platform/store/postgres"
)

func main() {
	from := flag.String("from", "", "snapshot to import (required), e.g. data/mela.json")
	dryRun := flag.Bool("dry-run", false, "count what would be imported, then roll back")
	flag.Parse()
	if *from == "" {
		flag.Usage()
		os.Exit(2)
	}
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL is required")
	}

	backup, err := backupFile(*from, time.Now().UTC())
	if err != nil {
		log.Fatalf("backup: %v", err)
	}
	log.Printf("backup written: %s", backup)

	data, err := store.LoadSnapshot(*from)
	if err != nil {
		log.Fatalf("read snapshot: %v", err)
	}

	ctx := context.Background()
	pg, err := postgres.Open(ctx, dbURL)
	if err != nil {
		log.Fatal(err)
	}
	defer pg.Close()
	applied, err := pg.Migrate(ctx)
	if err != nil {
		log.Fatal(err)
	}
	for _, m := range applied {
		log.Printf("migration applied: %s", m)
	}

	res, err := pg.ImportSnapshot(ctx, data, *dryRun)
	if err != nil {
		log.Fatalf("import failed, nothing was written: %v", err)
	}
	for _, w := range res.Warnings {
		log.Printf("warning: %s", w)
	}
	if *dryRun {
		fmt.Println("DRY RUN: rolled back, nothing was written.")
	}
	fmt.Print(res.String())
	if !*dryRun {
		fmt.Println("Import committed. Start the server with DATABASE_URL set; staff passwords are set from MELA_DEMO_PASSWORD at startup.")
	}
}

// backupFile copies path to path.backup-<timestamp> (mode 0600) and verifies the copy.
func backupFile(path string, now time.Time) (string, error) {
	src, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	dst := fmt.Sprintf("%s.backup-%s", path, now.Format("20060102T150405Z"))
	if _, err := os.Stat(dst); err == nil {
		return "", fmt.Errorf("%s already exists", dst)
	}
	if err := os.WriteFile(dst, src, 0o600); err != nil {
		return "", err
	}
	check, err := os.ReadFile(dst)
	if err != nil {
		return "", err
	}
	if !bytes.Equal(check, src) {
		return "", fmt.Errorf("backup %s does not match the original", dst)
	}
	return dst, nil
}
