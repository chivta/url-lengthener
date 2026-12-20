package service_test

import (
	"context"
	"errors"
	"strings"
	"testing"

	"github.com/arvlas/url-lengthener/api/internal/domain"
	"github.com/arvlas/url-lengthener/api/internal/service"
)

type mockURLRepo struct {
	createFn              func(ctx context.Context, url *domain.URL) error
	getBySlugFn           func(ctx context.Context, slug string) (*domain.URL, error)
	listByUserFn          func(ctx context.Context, userID string) ([]domain.URL, error)
	deleteByUserFn        func(ctx context.Context, userID, slug string) error
	incrementClickCountFn func(ctx context.Context, slug string) error
}

func (m *mockURLRepo) Create(ctx context.Context, url *domain.URL) error {
	if m.createFn != nil {
		return m.createFn(ctx, url)
	}
	return nil
}

func (m *mockURLRepo) GetBySlug(ctx context.Context, slug string) (*domain.URL, error) {
	if m.getBySlugFn != nil {
		return m.getBySlugFn(ctx, slug)
	}
	return nil, nil
}

func (m *mockURLRepo) ListByUser(ctx context.Context, userID string) ([]domain.URL, error) {
	if m.listByUserFn != nil {
		return m.listByUserFn(ctx, userID)
	}
	return nil, nil
}

func (m *mockURLRepo) DeleteByUser(ctx context.Context, userID, slug string) error {
	if m.deleteByUserFn != nil {
		return m.deleteByUserFn(ctx, userID, slug)
	}
	return nil
}

func (m *mockURLRepo) IncrementClickCount(ctx context.Context, slug string) error {
	if m.incrementClickCountFn != nil {
		return m.incrementClickCountFn(ctx, slug)
	}
	return nil
}

type mockClickRepo struct {
	recordFn func(ctx context.Context, click *domain.Click) error
}

func (m *mockClickRepo) Record(ctx context.Context, click *domain.Click) error {
	if m.recordFn != nil {
		return m.recordFn(ctx, click)
	}
	return nil
}

func TestShorten_Success(t *testing.T) {
	urlRepo := &mockURLRepo{}
	svc := service.NewURLService(urlRepo, &mockClickRepo{})

	u, err := svc.Shorten(context.Background(), "test-user", "https://example.com", "", 0)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if u.Slug == "" {
		t.Fatal("expected non-empty slug")
	}
}

func TestShorten_SetsUserID(t *testing.T) {
	svc := service.NewURLService(&mockURLRepo{}, &mockClickRepo{})

	u, err := svc.Shorten(context.Background(), "test-user", "https://example.com", "", 0)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if u.UserID == nil || *u.UserID != "test-user" {
		t.Fatalf("expected UserID %q, got %v", "test-user", u.UserID)
	}
}

func TestShorten_InvalidURL(t *testing.T) {
	svc := service.NewURLService(&mockURLRepo{}, &mockClickRepo{})

	_, err := svc.Shorten(context.Background(), "test-user", "not-a-url", "", 0)
	if !errors.Is(err, domain.ErrInvalidURL) {
		t.Fatalf("expected ErrInvalidURL, got %v", err)
	}
}

func TestShorten_InvalidScheme(t *testing.T) {
	svc := service.NewURLService(&mockURLRepo{}, &mockClickRepo{})

	_, err := svc.Shorten(context.Background(), "test-user", "ftp://example.com/file.txt", "", 0)
	if !errors.Is(err, domain.ErrInvalidURL) {
		t.Fatalf("expected ErrInvalidURL, got %v", err)
	}
}

func TestShorten_SlugConflict_RetrySucceeds(t *testing.T) {
	calls := 0
	urlRepo := &mockURLRepo{
		createFn: func(ctx context.Context, url *domain.URL) error {
			calls++
			if calls == 1 {
				return domain.ErrSlugConflict
			}
			return nil
		},
	}
	svc := service.NewURLService(urlRepo, &mockClickRepo{})

	_, err := svc.Shorten(context.Background(), "test-user", "https://example.com", "", 0)
	if err != nil {
		t.Fatalf("expected no error after retry, got %v", err)
	}
	if calls != 2 {
		t.Fatalf("expected 2 Create calls, got %d", calls)
	}
}

func TestShorten_CustomSlug_Conflict(t *testing.T) {
	urlRepo := &mockURLRepo{
		createFn: func(ctx context.Context, url *domain.URL) error {
			return domain.ErrSlugConflict
		},
	}
	svc := service.NewURLService(urlRepo, &mockClickRepo{})

	_, err := svc.Shorten(context.Background(), "test-user", "https://example.com", "myslug", 0)
	if !errors.Is(err, domain.ErrSlugConflict) {
		t.Fatalf("expected ErrSlugConflict, got %v", err)
	}
}

func TestShorten_DefaultSlugLength(t *testing.T) {
	svc := service.NewURLService(&mockURLRepo{}, &mockClickRepo{})

	u, err := svc.Shorten(context.Background(), "test-user", "https://example.com", "", 0)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if len(u.Slug) != service.DefaultSlugLength {
		t.Fatalf("expected slug of length %d, got %d", service.DefaultSlugLength, len(u.Slug))
	}
}

func TestShorten_SlugLengthTooShort(t *testing.T) {
	svc := service.NewURLService(&mockURLRepo{}, &mockClickRepo{})

	longURL := "https://example.com/" + strings.Repeat("a", 100)
	_, err := svc.Shorten(context.Background(), "test-user", longURL, "", 10)
	if !errors.Is(err, domain.ErrSlugLengthTooShort) {
		t.Fatalf("expected ErrSlugLengthTooShort, got %v", err)
	}
}

func TestShorten_DefaultSlugLength_BumpedToURLLength(t *testing.T) {
	svc := service.NewURLService(&mockURLRepo{}, &mockClickRepo{})

	longURL := "https://example.com/" + strings.Repeat("a", service.DefaultSlugLength)
	u, err := svc.Shorten(context.Background(), "test-user", longURL, "", 0)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if len(u.Slug) != len(longURL) {
		t.Fatalf("expected slug at least as long as the input URL (%d), got %d", len(longURL), len(u.Slug))
	}
}

func TestShorten_SlugLengthExactlyURLLength(t *testing.T) {
	svc := service.NewURLService(&mockURLRepo{}, &mockClickRepo{})

	url := "https://example.com/exactly-this-long"
	u, err := svc.Shorten(context.Background(), "test-user", url, "", len(url))
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if len(u.Slug) != len(url) {
		t.Fatalf("expected slug of length %d, got %d", len(url), len(u.Slug))
	}
}

func TestShorten_SlugLengthTooLong(t *testing.T) {
	svc := service.NewURLService(&mockURLRepo{}, &mockClickRepo{})

	_, err := svc.Shorten(context.Background(), "test-user", "https://example.com", "", service.MaxSlugLength+1)
	if !errors.Is(err, domain.ErrSlugLengthTooLong) {
		t.Fatalf("expected ErrSlugLengthTooLong, got %v", err)
	}
}

func TestShorten_CustomSlugIgnoresSlugLength(t *testing.T) {
	svc := service.NewURLService(&mockURLRepo{}, &mockClickRepo{})

	u, err := svc.Shorten(context.Background(), "test-user", "https://example.com", "myslug", 1)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if u.Slug != "myslug" {
		t.Fatalf("expected custom slug to be used verbatim, got %q", u.Slug)
	}
}

func TestGet_NotFound(t *testing.T) {
	urlRepo := &mockURLRepo{
		getBySlugFn: func(ctx context.Context, slug string) (*domain.URL, error) {
			return nil, domain.ErrURLNotFound
		},
	}
	svc := service.NewURLService(urlRepo, &mockClickRepo{})

	_, err := svc.Get(context.Background(), "missing")
	if !errors.Is(err, domain.ErrURLNotFound) {
		t.Fatalf("expected ErrURLNotFound, got %v", err)
	}
}

func TestResolve_Success(t *testing.T) {
	want := &domain.URL{Slug: "abc123", OriginalURL: "https://example.com"}
	urlRepo := &mockURLRepo{
		getBySlugFn: func(ctx context.Context, slug string) (*domain.URL, error) {
			return want, nil
		},
	}
	svc := service.NewURLService(urlRepo, &mockClickRepo{})

	got, err := svc.Resolve(context.Background(), "abc123")
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if got.Slug != want.Slug || got.OriginalURL != want.OriginalURL {
		t.Fatalf("expected %+v, got %+v", want, got)
	}
}

func TestResolve_NotFound(t *testing.T) {
	urlRepo := &mockURLRepo{
		getBySlugFn: func(ctx context.Context, slug string) (*domain.URL, error) {
			return nil, domain.ErrURLNotFound
		},
	}
	svc := service.NewURLService(urlRepo, &mockClickRepo{})

	_, err := svc.Resolve(context.Background(), "gone")
	if !errors.Is(err, domain.ErrURLNotFound) {
		t.Fatalf("expected ErrURLNotFound, got %v", err)
	}
}

func TestDelete_Success(t *testing.T) {
	svc := service.NewURLService(&mockURLRepo{}, &mockClickRepo{})

	err := svc.Delete(context.Background(), "user-1", "abc123")
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
}

func TestDelete_NotOwner(t *testing.T) {
	urlRepo := &mockURLRepo{
		deleteByUserFn: func(ctx context.Context, userID, slug string) error {
			return domain.ErrURLNotFound
		},
	}
	svc := service.NewURLService(urlRepo, &mockClickRepo{})

	err := svc.Delete(context.Background(), "other-user", "abc123")
	if !errors.Is(err, domain.ErrURLNotFound) {
		t.Fatalf("expected ErrURLNotFound, got %v", err)
	}
}

func TestListByUser(t *testing.T) {
	urlRepo := &mockURLRepo{
		listByUserFn: func(ctx context.Context, userID string) ([]domain.URL, error) {
			return []domain.URL{{Slug: "a"}}, nil
		},
	}
	svc := service.NewURLService(urlRepo, &mockClickRepo{})

	got, err := svc.ListByUser(context.Background(), "user-1")
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if len(got) != 1 || got[0].Slug != "a" {
		t.Fatalf("unexpected result %+v", got)
	}
}
