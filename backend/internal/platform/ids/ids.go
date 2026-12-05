// Package ids makes random identifiers and tokens.
package ids

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
)

// New returns a random 16-byte id as hex.
func New() string { return random(16) }

// Token returns a random 32-byte bearer token as hex.
func Token() string { return random(32) }

// Hash returns the SHA-256 of a token. Only hashes are stored, never raw tokens.
func Hash(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

func random(n int) string {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b)
}
