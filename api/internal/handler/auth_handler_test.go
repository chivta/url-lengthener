package handler_test

import (
	"context"
	"crypto/rand"
	"crypto/rsa"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strconv"
	"sync"
	"testing"
	"time"

	"github.com/coreos/go-oidc/v3/oidc"
	"github.com/coreos/go-oidc/v3/oidc/oidctest"

	"github.com/arvlas/url-lengthener/api/internal/domain"
	"github.com/arvlas/url-lengthener/api/internal/handler"
)

const (
	testKeyID    = "test-key"
	testAudience = "url-lengthener-api"
	testSubject  = "idp-user"
	testUserID   = "local-user-id"
)

type fakeIdP struct {
	issuer   string
	verifier *oidc.IDTokenVerifier
	key      *rsa.PrivateKey
}

var (
	idpOnce sync.Once
	idp     *fakeIdP
)

// testIdP starts one in-process OIDC provider for the whole test binary.
func testIdP() *fakeIdP {
	idpOnce.Do(func() {
		key, err := rsa.GenerateKey(rand.Reader, 2048)
		if err != nil {
			panic(err)
		}
		oidcServer := &oidctest.Server{PublicKeys: []oidctest.PublicKey{
			{PublicKey: key.Public(), KeyID: testKeyID, Algorithm: oidc.RS256},
		}}
		srv := httptest.NewServer(oidcServer)
		oidcServer.SetIssuer(srv.URL)
		verifier, err := handler.NewOIDCVerifier(context.Background(), srv.URL, testAudience)
		if err != nil {
			panic(err)
		}
		idp = &fakeIdP{issuer: srv.URL, verifier: verifier, key: key}
	})
	return idp
}

func (f *fakeIdP) sign(iss, aud, sub string, exp time.Time) string {
	claims := fmt.Sprintf(`{"iss":%q,"aud":%q,"sub":%q,"email":"jane@example.com","exp":%s}`,
		iss, aud, sub, strconv.FormatInt(exp.Unix(), 10))
	return oidctest.SignIDToken(f.key, testKeyID, oidc.RS256, claims)
}

type fakeUsers struct {
	subjects map[string]string
	emails   map[string]string
}

func newFakeUsers() *fakeUsers {
	return &fakeUsers{subjects: map[string]string{}, emails: map[string]string{}}
}

func (f *fakeUsers) GetOrCreateBySubject(_ context.Context, subject, email string) (string, error) {
	id, ok := f.subjects[subject]
	if !ok {
		id = testUserID
		f.subjects[subject] = id
		f.emails[subject] = email
	}
	return id, nil
}

func (f *fakeUsers) GetByID(_ context.Context, id string) (*domain.User, error) {
	return &domain.User{ID: id, Email: "jane@example.com"}, nil
}

func TestAuthMiddleware(t *testing.T) {
	p := testIdP()
	future := time.Now().Add(time.Hour)
	users := newFakeUsers()
	h := newTestRouterWithUsers(&mockURLService{}, users)

	tests := []struct {
		name   string
		header string
		want   int
	}{
		{"no header", "", http.StatusUnauthorized},
		{"wrong scheme", "Basic abc", http.StatusUnauthorized},
		{"empty bearer", "Bearer ", http.StatusUnauthorized},
		{"valid jwt", "Bearer " + p.sign(p.issuer, testAudience, testSubject, future), http.StatusOK},
		{"wrong audience", "Bearer " + p.sign(p.issuer, "other", testSubject, future), http.StatusUnauthorized},
		{"wrong issuer", "Bearer " + p.sign("https://evil.example", testAudience, testSubject, future), http.StatusUnauthorized},
		{"expired", "Bearer " + p.sign(p.issuer, testAudience, testSubject, time.Now().Add(-time.Hour)), http.StatusUnauthorized},
		{"garbage jwt", "Bearer aaa.bbb.ccc", http.StatusUnauthorized},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil)
			if tt.header != "" {
				req.Header.Set("Authorization", tt.header)
			}
			w := httptest.NewRecorder()
			h.ServeHTTP(w, req)
			if w.Code != tt.want {
				t.Fatalf("status = %d, want %d", w.Code, tt.want)
			}
		})
	}

	if len(users.subjects) != 1 || users.emails[testSubject] != "jane@example.com" {
		t.Fatalf("subjects = %v, emails = %v; want one subject with its email", users.subjects, users.emails)
	}
}

func TestNewOIDCVerifierFailsWhenIssuerUnreachable(t *testing.T) {
	srv := httptest.NewServer(http.NotFoundHandler())
	url := srv.URL
	srv.Close()

	_, err := handler.NewOIDCVerifier(context.Background(), url, testAudience)
	if err == nil {
		t.Fatal("verifier created for an unreachable issuer")
	}
}
