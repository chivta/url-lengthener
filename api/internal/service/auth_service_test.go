package service_test

import (
	"context"
	"errors"
	"testing"

	"github.com/arvlas/url-lengthener/api/internal/domain"
	"github.com/arvlas/url-lengthener/api/internal/service"
)

type mockUserRepo struct {
	createFn     func(ctx context.Context, u *domain.User) error
	getByEmailFn func(ctx context.Context, email string) (*domain.User, error)
	getByIDFn    func(ctx context.Context, id string) (*domain.User, error)
}

func (m *mockUserRepo) Create(ctx context.Context, u *domain.User) error {
	if m.createFn != nil {
		return m.createFn(ctx, u)
	}
	u.ID = "user-1"
	return nil
}

func (m *mockUserRepo) GetByEmail(ctx context.Context, email string) (*domain.User, error) {
	if m.getByEmailFn != nil {
		return m.getByEmailFn(ctx, email)
	}
	return nil, domain.ErrUserNotFound
}

func (m *mockUserRepo) GetByID(ctx context.Context, id string) (*domain.User, error) {
	if m.getByIDFn != nil {
		return m.getByIDFn(ctx, id)
	}
	return nil, domain.ErrUserNotFound
}

const testJWTSecret = "this-is-a-test-secret-at-least-32-bytes-long"

func TestRegister_Success(t *testing.T) {
	svc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)

	u, token, err := svc.Register(context.Background(), "user@example.com", "password123")
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if token == "" {
		t.Fatal("expected non-empty token")
	}
	if u.Email != "user@example.com" {
		t.Fatalf("expected email user@example.com, got %q", u.Email)
	}
}

func TestRegister_InvalidEmail(t *testing.T) {
	svc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)

	_, _, err := svc.Register(context.Background(), "not-an-email", "password123")
	if !errors.Is(err, domain.ErrInvalidEmail) {
		t.Fatalf("expected ErrInvalidEmail, got %v", err)
	}
}

func TestRegister_PasswordTooShort(t *testing.T) {
	svc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)

	_, _, err := svc.Register(context.Background(), "user@example.com", "short")
	if !errors.Is(err, domain.ErrInvalidPassword) {
		t.Fatalf("expected ErrInvalidPassword, got %v", err)
	}
}

func TestRegister_EmailTaken(t *testing.T) {
	userRepo := &mockUserRepo{
		createFn: func(ctx context.Context, u *domain.User) error {
			return domain.ErrEmailTaken
		},
	}
	svc := service.NewAuthService(userRepo, testJWTSecret)

	_, _, err := svc.Register(context.Background(), "user@example.com", "password123")
	if !errors.Is(err, domain.ErrEmailTaken) {
		t.Fatalf("expected ErrEmailTaken, got %v", err)
	}
}

func TestLogin_Success(t *testing.T) {
	registerSvc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)
	registered, _, err := registerSvc.Register(context.Background(), "user@example.com", "password123")
	if err != nil {
		t.Fatalf("setup: register failed: %v", err)
	}

	userRepo := &mockUserRepo{
		getByEmailFn: func(ctx context.Context, email string) (*domain.User, error) {
			return registered, nil
		},
	}
	svc := service.NewAuthService(userRepo, testJWTSecret)

	u, token, err := svc.Login(context.Background(), "user@example.com", "password123")
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if token == "" {
		t.Fatal("expected non-empty token")
	}
	if u.Email != "user@example.com" {
		t.Fatalf("expected email user@example.com, got %q", u.Email)
	}
}

func TestLogin_WrongPassword(t *testing.T) {
	registerSvc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)
	registered, _, err := registerSvc.Register(context.Background(), "user@example.com", "password123")
	if err != nil {
		t.Fatalf("setup: register failed: %v", err)
	}

	userRepo := &mockUserRepo{
		getByEmailFn: func(ctx context.Context, email string) (*domain.User, error) {
			return registered, nil
		},
	}
	svc := service.NewAuthService(userRepo, testJWTSecret)

	_, _, err = svc.Login(context.Background(), "user@example.com", "wrong-password")
	if !errors.Is(err, domain.ErrInvalidCredentials) {
		t.Fatalf("expected ErrInvalidCredentials, got %v", err)
	}
}

func TestLogin_UnknownEmail(t *testing.T) {
	svc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)

	_, _, err := svc.Login(context.Background(), "nobody@example.com", "password123")
	if !errors.Is(err, domain.ErrInvalidCredentials) {
		t.Fatalf("expected ErrInvalidCredentials, got %v", err)
	}
}

func TestParseToken_RoundTrip(t *testing.T) {
	svc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)

	_, token, err := svc.Register(context.Background(), "user@example.com", "password123")
	if err != nil {
		t.Fatalf("setup: register failed: %v", err)
	}

	userID, err := svc.ParseToken(token)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if userID == "" {
		t.Fatal("expected non-empty userID")
	}
}

func TestParseToken_InvalidToken(t *testing.T) {
	svc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)

	_, err := svc.ParseToken("not-a-valid-token")
	if !errors.Is(err, domain.ErrUnauthorized) {
		t.Fatalf("expected ErrUnauthorized, got %v", err)
	}
}

func TestParseToken_WrongSecret(t *testing.T) {
	issuer := service.NewAuthService(&mockUserRepo{}, testJWTSecret)
	_, token, err := issuer.Register(context.Background(), "user@example.com", "password123")
	if err != nil {
		t.Fatalf("setup: register failed: %v", err)
	}

	verifier := service.NewAuthService(&mockUserRepo{}, "a-completely-different-secret-32-bytes!")
	_, err = verifier.ParseToken(token)
	if !errors.Is(err, domain.ErrUnauthorized) {
		t.Fatalf("expected ErrUnauthorized, got %v", err)
	}
}

func TestMe_DelegatesToRepo(t *testing.T) {
	userRepo := &mockUserRepo{
		getByIDFn: func(ctx context.Context, id string) (*domain.User, error) {
			return &domain.User{ID: id, Email: "user@example.com"}, nil
		},
	}
	svc := service.NewAuthService(userRepo, testJWTSecret)

	u, err := svc.Me(context.Background(), "user-1")
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if u.ID != "user-1" {
		t.Fatalf("expected ID user-1, got %q", u.ID)
	}
}
