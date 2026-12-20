package domain

import "context"

type URLRepository interface {
	Create(ctx context.Context, url *URL) error
	GetBySlug(ctx context.Context, slug string) (*URL, error)
	ListByUser(ctx context.Context, userID string) ([]URL, error)
	DeleteByUser(ctx context.Context, userID, slug string) error
	IncrementClickCount(ctx context.Context, slug string) error
}

type ClickRepository interface {
	Record(ctx context.Context, click *Click) error
}

type UserRepository interface {
	GetOrCreateBySubject(ctx context.Context, subject, email string) (id string, err error)
	GetByID(ctx context.Context, id string) (*User, error)
}

type URLService interface {
	Shorten(ctx context.Context, userID, originalURL, customSlug string, slugLength int) (*URL, error)
	Get(ctx context.Context, slug string) (*URL, error)
	Resolve(ctx context.Context, slug string) (*URL, error)
	ListByUser(ctx context.Context, userID string) ([]URL, error)
	Delete(ctx context.Context, userID, slug string) error
}
