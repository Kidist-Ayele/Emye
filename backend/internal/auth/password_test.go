package auth

import (
	"strings"
	"testing"
)

func TestPasswordHashing(t *testing.T) {
	old := PasswordIterations
	PasswordIterations = 1000
	defer func() { PasswordIterations = old }()

	h1, err := HashPassword("correct horse")
	if err != nil {
		t.Fatal(err)
	}
	h2, _ := HashPassword("correct horse")
	if h1 == h2 {
		t.Fatal("two hashes of the same password are equal: salt missing")
	}
	if !strings.HasPrefix(h1, "pbkdf2-sha256$1000$") || strings.Contains(h1, "correct horse") {
		t.Fatalf("hash format: %s", h1)
	}
	if !CheckPassword(h1, "correct horse") || CheckPassword(h1, "correct horsE") || CheckPassword(h1, "") {
		t.Fatal("CheckPassword gave a wrong answer")
	}
	// A hash made with other settings still verifies (iterations are stored per hash).
	PasswordIterations = 2000
	if !CheckPassword(h1, "correct horse") {
		t.Fatal("hash stopped verifying after the iteration count changed")
	}
	for _, bad := range []string{"", "mela-demo", "pbkdf2-sha256$x$a$b", "pbkdf2-sha256$0$AAAA$AAAA", "bcrypt$1$a$b", "pbkdf2-sha256$1000$!!$AAAA"} {
		if CheckPassword(bad, "mela-demo") {
			t.Fatalf("malformed hash %q matched", bad)
		}
	}
}
