package handler_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/arvlas/url-lengthener/api/internal/config"
	"github.com/arvlas/url-lengthener/api/internal/domain"
	"github.com/arvlas/url-lengthener/api/internal/handler"
)

type mockURLService struct {
	shortenFn func(ctx context.Context, userID, originalURL, customSlug string, slugLength int) (*domain.URL, error)
	getFn     func(ctx context.Context, slug string) (*domain.URL, error)
	resolveFn func(ctx context.Context, slug string) (*domain.URL, error)
	listFn    func(ctx context.Context, userID string) ([]domain.URL, error)
	deleteFn  func(ctx context.Context, userID, slug string) error
}

func (m *mockURLService) Shorten(ctx context.Context, userID, originalURL, customSlug string, slugLength int) (*domain.URL, error) {
	if m.shortenFn != nil {
		return m.shortenFn(ctx, userID, originalURL, customSlug, slugLength)
	}
	return nil, nil
}

func (m *mockURLService) Get(ctx context.Context, slug string) (*domain.URL, error) {
	if m.getFn != nil {
		return m.getFn(ctx, slug)
	}
	return nil, nil
}

func (m *mockURLService) Resolve(ctx context.Context, slug string) (*domain.URL, error) {
	if m.resolveFn != nil {
		return m.resolveFn(ctx, slug)
	}
	return nil, nil
}

func (m *mockURLService) ListByUser(ctx context.Context, userID string) ([]domain.URL, error) {
	if m.listFn != nil {
		return m.listFn(ctx, userID)
	}
	return nil, nil
}

func (m *mockURLService) Delete(ctx context.Context, userID, slug string) error {
	if m.deleteFn != nil {
		return m.deleteFn(ctx, userID, slug)
	}
	return nil
}

func newTestRouter(svc domain.URLService) http.Handler {
	return newTestRouterWithUsers(svc, newFakeUsers())
}

func newTestRouterWithUsers(svc domain.URLService, users domain.UserRepository) http.Handler {
	cfg := &config.Config{
		AllowedOrigins: "*",
		Environment:    "test",
		Port:           "8080",
	}
	return handler.NewRouter(cfg, svc, users, testIdP().verifier)
}

func withSession(req *http.Request) *http.Request {
	p := testIdP()
	req.Header.Set("Authorization", "Bearer "+p.sign(p.issuer, testAudience, testSubject, time.Now().Add(time.Hour)))
	return req
}

func TestShortenURL_201(t *testing.T) {
	svc := &mockURLService{
		shortenFn: func(ctx context.Context, userID, originalURL, customSlug string, slugLength int) (*domain.URL, error) {
			return &domain.URL{Slug: "abc123", OriginalURL: originalURL}, nil
		},
	}
	body, _ := json.Marshal(map[string]string{"url": "https://example.com"})
	req := withSession(httptest.NewRequest(http.MethodPost, "/api/v1/urls", bytes.NewReader(body)))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", w.Code)
	}
	var resp map[string]any
	err := json.Unmarshal(w.Body.Bytes(), &resp)
	if err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if resp["slug"] != "abc123" {
		t.Fatalf("expected slug abc123, got %v", resp["slug"])
	}
}

func TestShortenURL_401_NoSession(t *testing.T) {
	svc := &mockURLService{}
	body, _ := json.Marshal(map[string]string{"url": "https://example.com"})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/urls", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", w.Code)
	}
}

func TestShortenURL_422_MissingBody(t *testing.T) {
	svc := &mockURLService{}
	req := withSession(httptest.NewRequest(http.MethodPost, "/api/v1/urls", bytes.NewReader([]byte{})))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422, got %d", w.Code)
	}
}

func TestShortenURL_422_InvalidURL(t *testing.T) {
	svc := &mockURLService{
		shortenFn: func(ctx context.Context, userID, originalURL, customSlug string, slugLength int) (*domain.URL, error) {
			return nil, domain.ErrInvalidURL
		},
	}
	body, _ := json.Marshal(map[string]string{"url": "not-valid"})
	req := withSession(httptest.NewRequest(http.MethodPost, "/api/v1/urls", bytes.NewReader(body)))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422, got %d", w.Code)
	}
	var resp map[string]any
	err := json.Unmarshal(w.Body.Bytes(), &resp)
	if err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if resp["code"] != "invalid_url" {
		t.Fatalf("expected code invalid_url, got %v", resp["code"])
	}
}

func TestShortenURL_409_SlugConflict(t *testing.T) {
	svc := &mockURLService{
		shortenFn: func(ctx context.Context, userID, originalURL, customSlug string, slugLength int) (*domain.URL, error) {
			return nil, domain.ErrSlugConflict
		},
	}
	body, _ := json.Marshal(map[string]string{"url": "https://example.com", "custom_slug": "taken"})
	req := withSession(httptest.NewRequest(http.MethodPost, "/api/v1/urls", bytes.NewReader(body)))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusConflict {
		t.Fatalf("expected 409, got %d", w.Code)
	}
	var resp map[string]any
	err := json.Unmarshal(w.Body.Bytes(), &resp)
	if err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if resp["code"] != "slug_conflict" {
		t.Fatalf("expected code slug_conflict, got %v", resp["code"])
	}
}

func TestShortenURL_422_SlugLengthTooShort(t *testing.T) {
	svc := &mockURLService{
		shortenFn: func(ctx context.Context, userID, originalURL, customSlug string, slugLength int) (*domain.URL, error) {
			return nil, domain.ErrSlugLengthTooShort
		},
	}
	body, _ := json.Marshal(map[string]any{"url": "https://example.com", "slug_length": 100})
	req := withSession(httptest.NewRequest(http.MethodPost, "/api/v1/urls", bytes.NewReader(body)))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422, got %d", w.Code)
	}
	var resp map[string]any
	err := json.Unmarshal(w.Body.Bytes(), &resp)
	if err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if resp["code"] != "slug_length_too_short" {
		t.Fatalf("expected code slug_length_too_short, got %v", resp["code"])
	}
}

func TestGetURL_200(t *testing.T) {
	svc := &mockURLService{
		getFn: func(ctx context.Context, slug string) (*domain.URL, error) {
			return &domain.URL{Slug: slug, OriginalURL: "https://example.com"}, nil
		},
	}
	req := httptest.NewRequest(http.MethodGet, "/api/v1/urls/abc", nil)
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
}

func TestGetURL_404(t *testing.T) {
	svc := &mockURLService{
		getFn: func(ctx context.Context, slug string) (*domain.URL, error) {
			return nil, domain.ErrURLNotFound
		},
	}
	req := httptest.NewRequest(http.MethodGet, "/api/v1/urls/missing", nil)
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d", w.Code)
	}
	var resp map[string]any
	err := json.Unmarshal(w.Body.Bytes(), &resp)
	if err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if resp["code"] != "url_not_found" {
		t.Fatalf("expected code url_not_found, got %v", resp["code"])
	}
}

func TestRedirectURL_302(t *testing.T) {
	svc := &mockURLService{
		resolveFn: func(ctx context.Context, slug string) (*domain.URL, error) {
			return &domain.URL{Slug: slug, OriginalURL: "https://example.com"}, nil
		},
	}
	req := httptest.NewRequest(http.MethodGet, "/api/v1/r/abc", nil)
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusFound {
		t.Fatalf("expected 302, got %d", w.Code)
	}
	if loc := w.Header().Get("Location"); loc != "https://example.com" {
		t.Fatalf("expected Location https://example.com, got %q", loc)
	}
}

func TestRedirectURL_NotFoundRedirects(t *testing.T) {
	svc := &mockURLService{
		resolveFn: func(ctx context.Context, slug string) (*domain.URL, error) {
			return nil, domain.ErrURLNotFound
		},
	}
	req := httptest.NewRequest(http.MethodGet, "/api/v1/r/gone", nil)
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusFound {
		t.Fatalf("expected 302, got %d", w.Code)
	}
	if loc := w.Header().Get("Location"); loc != "/not-found" {
		t.Fatalf("expected Location /not-found, got %q", loc)
	}
}

func TestListURLs_200(t *testing.T) {
	var gotUserID string
	svc := &mockURLService{
		listFn: func(ctx context.Context, userID string) ([]domain.URL, error) {
			gotUserID = userID
			return []domain.URL{{Slug: "a", ClickCount: 3}, {Slug: "b"}}, nil
		},
	}
	req := withSession(httptest.NewRequest(http.MethodGet, "/api/v1/urls", nil))
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
	var resp []map[string]any
	err := json.Unmarshal(w.Body.Bytes(), &resp)
	if err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if len(resp) != 2 || resp[0]["slug"] != "a" || resp[0]["click_count"] != float64(3) {
		t.Fatalf("unexpected body %s", w.Body.String())
	}
	if gotUserID == "" {
		t.Fatal("expected the caller's user id to reach the service")
	}
}

func TestListURLs_401_NoSession(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/v1/urls", nil)
	w := httptest.NewRecorder()

	newTestRouter(&mockURLService{}).ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", w.Code)
	}
}

func TestDeleteURL_204(t *testing.T) {
	var gotUserID, gotSlug string
	svc := &mockURLService{
		deleteFn: func(ctx context.Context, userID, slug string) error {
			gotUserID, gotSlug = userID, slug
			return nil
		},
	}
	req := withSession(httptest.NewRequest(http.MethodDelete, "/api/v1/urls/abc", nil))
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusNoContent {
		t.Fatalf("expected 204, got %d", w.Code)
	}
	if gotUserID == "" || gotSlug != "abc" {
		t.Fatalf("expected caller id and slug abc, got %q %q", gotUserID, gotSlug)
	}
}

func TestDeleteURL_404_NotOwner(t *testing.T) {
	svc := &mockURLService{
		deleteFn: func(ctx context.Context, userID, slug string) error {
			return domain.ErrURLNotFound
		},
	}
	req := withSession(httptest.NewRequest(http.MethodDelete, "/api/v1/urls/abc", nil))
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d", w.Code)
	}
}

func TestDeleteURL_401_NoSession(t *testing.T) {
	req := httptest.NewRequest(http.MethodDelete, "/api/v1/urls/abc", nil)
	w := httptest.NewRecorder()

	newTestRouter(&mockURLService{}).ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", w.Code)
	}
}

func TestMetricsEndpoint(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/metrics", nil)
	w := httptest.NewRecorder()

	newTestRouter(&mockURLService{}).ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
}

func TestHealthEndpoint(t *testing.T) {
	svc := &mockURLService{}
	req := httptest.NewRequest(http.MethodGet, "/health", nil)
	w := httptest.NewRecorder()

	newTestRouter(svc).ServeHTTP(w, req)

	if w.Code != http.StatusNoContent {
		t.Fatalf("expected 204, got %d", w.Code)
	}
}
