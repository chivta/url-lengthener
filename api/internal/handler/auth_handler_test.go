package handler_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/arvlas/url-lengthener/api/internal/domain"
)

func TestRegister_201_SetsSessionCookie(t *testing.T) {
	authSvc := &mockAuthService{
		registerFn: func(ctx context.Context, email, password string) (*domain.User, string, error) {
			return &domain.User{ID: testUserID, Email: email, CreatedAt: time.Now()}, testValidToken, nil
		},
	}
	body, _ := json.Marshal(map[string]string{"email": "new@example.com", "password": "password123"})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	newTestRouterWithAuth(&mockURLService{}, authSvc).ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", w.Code)
	}
	cookies := w.Result().Cookies()
	if len(cookies) != 1 || cookies[0].Name != "session" || cookies[0].Value != testValidToken {
		t.Fatalf("expected session cookie %q, got %+v", testValidToken, cookies)
	}
}

func TestRegister_409_EmailTaken(t *testing.T) {
	authSvc := &mockAuthService{
		registerFn: func(ctx context.Context, email, password string) (*domain.User, string, error) {
			return nil, "", domain.ErrEmailTaken
		},
	}
	body, _ := json.Marshal(map[string]string{"email": "taken@example.com", "password": "password123"})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	newTestRouterWithAuth(&mockURLService{}, authSvc).ServeHTTP(w, req)

	if w.Code != http.StatusConflict {
		t.Fatalf("expected 409, got %d", w.Code)
	}
}

func TestLogin_200_SetsSessionCookie(t *testing.T) {
	authSvc := &mockAuthService{
		loginFn: func(ctx context.Context, email, password string) (*domain.User, string, error) {
			return &domain.User{ID: testUserID, Email: email, CreatedAt: time.Now()}, testValidToken, nil
		},
	}
	body, _ := json.Marshal(map[string]string{"email": "user@example.com", "password": "password123"})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	newTestRouterWithAuth(&mockURLService{}, authSvc).ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
	cookies := w.Result().Cookies()
	if len(cookies) != 1 || cookies[0].Name != "session" {
		t.Fatalf("expected session cookie, got %+v", cookies)
	}
}

func TestLogin_401_InvalidCredentials(t *testing.T) {
	authSvc := &mockAuthService{
		loginFn: func(ctx context.Context, email, password string) (*domain.User, string, error) {
			return nil, "", domain.ErrInvalidCredentials
		},
	}
	body, _ := json.Marshal(map[string]string{"email": "user@example.com", "password": "wrong"})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	newTestRouterWithAuth(&mockURLService{}, authSvc).ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", w.Code)
	}
	var resp map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if resp["code"] != "invalid_credentials" {
		t.Fatalf("expected code invalid_credentials, got %v", resp["code"])
	}
}

func TestLogout_204_ClearsSessionCookie(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/logout", nil)
	w := httptest.NewRecorder()

	newTestRouterWithAuth(&mockURLService{}, &mockAuthService{}).ServeHTTP(w, req)

	if w.Code != http.StatusNoContent {
		t.Fatalf("expected 204, got %d", w.Code)
	}
	cookies := w.Result().Cookies()
	if len(cookies) != 1 || cookies[0].MaxAge >= 0 {
		t.Fatalf("expected an expiring session cookie, got %+v", cookies)
	}
}

func TestMe_200_WithSession(t *testing.T) {
	authSvc := &mockAuthService{
		meFn: func(ctx context.Context, userID string) (*domain.User, error) {
			return &domain.User{ID: userID, Email: "user@example.com", CreatedAt: time.Now()}, nil
		},
	}
	req := withSession(httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil))
	w := httptest.NewRecorder()

	newTestRouterWithAuth(&mockURLService{}, authSvc).ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
	var resp map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if resp["id"] != testUserID {
		t.Fatalf("expected id %q, got %v", testUserID, resp["id"])
	}
}

func TestMe_401_WithoutSession(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil)
	w := httptest.NewRecorder()

	newTestRouterWithAuth(&mockURLService{}, &mockAuthService{}).ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", w.Code)
	}
}
