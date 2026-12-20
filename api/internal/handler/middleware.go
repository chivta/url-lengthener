package handler

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/coreos/go-oidc/v3/oidc"
	"github.com/gin-gonic/gin"
	"github.com/rs/zerolog/log"

	"github.com/arvlas/url-lengthener/api/internal/domain"
)

const (
	userIDContextKey = "user_id"
	bearerPrefix     = "Bearer "
)

// jwksRefetchInterval is the shortest gap between two JWKS fetches. The remote
// key set refetches on every unknown key id, so without it a stream of forged
// tokens becomes a stream of requests to the identity provider.
const jwksRefetchInterval = time.Minute

// errJWKSRefetchThrottled fails a verification that would need a JWKS fetch
// sooner than jwksRefetchInterval after the last one.
var errJWKSRefetchThrottled = errors.New("jwks refetch throttled")

// throttledTransport lets one JWKS request through per interval. The key set
// serves a token signed by a cached key without any request, so only an
// unknown key id reaches this.
type throttledTransport struct {
	next     http.RoundTripper
	interval time.Duration

	mu   sync.Mutex
	last time.Time
}

func (t *throttledTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	t.mu.Lock()
	if !t.last.IsZero() && time.Since(t.last) < t.interval {
		t.mu.Unlock()
		return nil, errJWKSRefetchThrottled
	}
	t.last = time.Now()
	t.mu.Unlock()
	return t.next.RoundTrip(req)
}

// NewOIDCVerifier fetches the provider metadata once; the remote key set then
// caches the JWKS and refetches it on an unknown key id, at most once per
// jwksRefetchInterval.
func NewOIDCVerifier(ctx context.Context, issuer, audience string) (*oidc.IDTokenVerifier, error) {
	provider, err := oidc.NewProvider(ctx, issuer)
	if err != nil {
		return nil, fmt.Errorf("fetch oidc provider %s: %w", issuer, err)
	}

	var metadata struct {
		JWKSURL    string   `json:"jwks_uri"`
		Algorithms []string `json:"id_token_signing_alg_values_supported"`
	}
	err = provider.Claims(&metadata)
	if err != nil {
		return nil, fmt.Errorf("read jwks uri of %s: %w", issuer, err)
	}

	client := &http.Client{Transport: &throttledTransport{next: http.DefaultTransport, interval: jwksRefetchInterval}}
	keySet := oidc.NewRemoteKeySet(oidc.ClientContext(ctx, client), metadata.JWKSURL)
	return oidc.NewVerifier(issuer, keySet, &oidc.Config{ClientID: audience, SupportedSigningAlgs: metadata.Algorithms}), nil
}

// authMiddleware verifies the bearer JWT and maps its subject to a local user,
// creating the user on first sight.
func authMiddleware(verifier *oidc.IDTokenVerifier, users domain.UserRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		token, ok := strings.CutPrefix(c.GetHeader("Authorization"), bearerPrefix)
		if !ok || token == "" {
			writeError(c, domain.ErrUnauthorized)
			c.Abort()
			return
		}

		ctx := c.Request.Context()
		idToken, err := verifier.Verify(ctx, token)
		if err != nil {
			log.Debug().Err(err).Msg("jwt rejected")
			writeError(c, domain.ErrUnauthorized)
			c.Abort()
			return
		}

		var claims struct {
			Email string `json:"email"`
		}
		err = idToken.Claims(&claims)
		if err != nil {
			writeError(c, domain.ErrUnauthorized)
			c.Abort()
			return
		}

		userID, err := users.GetOrCreateBySubject(ctx, idToken.Subject, claims.Email)
		if err != nil {
			writeError(c, err)
			c.Abort()
			return
		}
		c.Set(userIDContextKey, userID)
		c.Next()
	}
}

func loggingMiddleware() gin.HandlerFunc {
	skip := map[string]bool{"/health": true, "/metrics": true}
	return func(c *gin.Context) {
		if skip[c.Request.URL.Path] {
			c.Next()
			return
		}
		start := time.Now()
		c.Next()
		log.Info().
			Str("method", c.Request.Method).
			Str("path", c.Request.URL.Path).
			Int("status", c.Writer.Status()).
			Dur("duration", time.Since(start)).
			Str("request_id", c.GetHeader("X-Request-Id")).
			Msg("request")
	}
}

func corsMiddleware(allowedOrigins string) gin.HandlerFunc {
	set := make(map[string]bool)
	for o := range strings.SplitSeq(allowedOrigins, ",") {
		set[strings.TrimSpace(o)] = true
	}
	return func(c *gin.Context) {
		origin := c.Request.Header.Get("Origin")
		if set[origin] || set["*"] {
			c.Header("Access-Control-Allow-Origin", origin)
			c.Header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
			c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
		}
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}
