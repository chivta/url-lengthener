package domain

import "context"

type URLRepository interface {
	Create(ctx context.Context, url *URL) error
	GetBySlug(ctx context.Context, slug string) (*URL, error)
	Delete(ctx context.Context, slug string) error
	IncrementClickCount(ctx context.Context, slug string) error
}

type ClickRepository interface {
	Record(ctx context.Context, click *Click) error
}

type UserRepository interface {
	Create(ctx context.Context, u *User) error
	GetByEmail(ctx context.Context, email string) (*User, error)
	GetByID(ctx context.Context, id string) (*User, error)
}

type URLService interface {
	Shorten(ctx context.Context, userID, originalURL, customSlug string, slugLength int) (*URL, error)
	Get(ctx context.Context, slug string) (*URL, error)
	Resolve(ctx context.Context, slug string) (*URL, error)
	Delete(ctx context.Context, slug string) error
}

// AuthService issues and validates the session token (a signed JWT carried in
// an httpOnly cookie, set by the handler layer) on top of UserRepository.
type AuthService interface {
	Register(ctx context.Context, email, password string) (*User, string, error)
	Login(ctx context.Context, email, password string) (*User, string, error)
	Me(ctx context.Context, userID string) (*User, error)
	ParseToken(token string) (userID string, err error)
}
