package auth

import (
	"crypto/pbkdf2"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"errors"
	"fmt"
	"strconv"
	"strings"
)

// Staff passwords are stored as PBKDF2-HMAC-SHA256 (Go standard library, no extra dependency):
//
//	pbkdf2-sha256$<iterations>$<salt base64>$<key base64>
//
// The iteration count is stored with each hash, so it can be raised later without breaking
// existing hashes.
const hashPrefix = "pbkdf2-sha256"

// PasswordIterations follows the OWASP recommendation for PBKDF2-HMAC-SHA256.
// Tests lower it to stay fast.
var PasswordIterations = 600_000

// HashPassword returns a salted PBKDF2 hash of pw.
func HashPassword(pw string) (string, error) {
	salt := make([]byte, 16)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	key, err := pbkdf2.Key(sha256.New, pw, salt, PasswordIterations, 32)
	if err != nil {
		return "", err
	}
	enc := base64.RawStdEncoding
	return fmt.Sprintf("%s$%d$%s$%s", hashPrefix, PasswordIterations, enc.EncodeToString(salt), enc.EncodeToString(key)), nil
}

var errBadHash = errors.New("malformed password hash")

// CheckPassword reports whether pw matches hash. An empty or malformed hash never matches.
func CheckPassword(hash, pw string) bool {
	ok, err := checkPassword(hash, pw)
	return err == nil && ok
}

func checkPassword(hash, pw string) (bool, error) {
	parts := strings.Split(hash, "$")
	if len(parts) != 4 || parts[0] != hashPrefix {
		return false, errBadHash
	}
	iter, err := strconv.Atoi(parts[1])
	if err != nil || iter < 1 {
		return false, errBadHash
	}
	enc := base64.RawStdEncoding
	salt, err := enc.DecodeString(parts[2])
	if err != nil {
		return false, errBadHash
	}
	want, err := enc.DecodeString(parts[3])
	if err != nil || len(want) == 0 {
		return false, errBadHash
	}
	got, err := pbkdf2.Key(sha256.New, pw, salt, iter, len(want))
	if err != nil {
		return false, err
	}
	return subtle.ConstantTimeCompare(got, want) == 1, nil
}
