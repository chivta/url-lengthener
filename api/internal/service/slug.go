package service

import (
	"crypto/rand"
	"math/big"
	"regexp"
)

const (
	slugAlphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_.~"

	// MaxSlugLength matches the widest slug a generated or custom slug may be.
	MaxSlugLength = 8192
	// DefaultSlugLength is used when the client doesn't request a specific length,
	// subject to the per-request floor of len(originalURL) — see Shorten. This is a
	// lengthener, not a shortener: the floor is "no shorter than what you put in",
	// not a fixed number.
	DefaultSlugLength = 1024
)

var validSlugRe = regexp.MustCompile(`^[a-zA-Z0-9_.~-]+$`)

func generateSlug(length int) string {
	b := make([]byte, length)
	for i := range b {
		n, _ := rand.Int(rand.Reader, big.NewInt(int64(len(slugAlphabet))))
		b[i] = slugAlphabet[n.Int64()]
	}
	return string(b)
}

func isValidSlug(s string) bool {
	return len(s) > 0 && len(s) <= MaxSlugLength && validSlugRe.MatchString(s)
}
