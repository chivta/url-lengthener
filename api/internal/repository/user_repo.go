package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/arvlas/url-lengthener/api/internal/domain"
)

type userRepo struct {
	pool *pgxpool.Pool
}

func NewUserRepo(pool *pgxpool.Pool) domain.UserRepository {
	return &userRepo{pool: pool}
}

// GetOrCreateBySubject returns the id of the user bound to an identity
// provider subject, creating it on first sight. The common case, a known
// subject, is one select with no write.
func (r *userRepo) GetOrCreateBySubject(ctx context.Context, subject, email string) (string, error) {
	var id string
	err := r.pool.QueryRow(ctx, `SELECT id FROM users WHERE subject = $1`, subject).Scan(&id)
	if err == nil {
		return id, nil
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return "", fmt.Errorf("get user by subject: %w", err)
	}

	// A concurrent first request may have inserted the subject since the
	// select; the no-op update makes the insert return its id either way.
	err = r.pool.QueryRow(ctx, `
		INSERT INTO users (subject, email)
		VALUES ($1, $2)
		ON CONFLICT (subject) DO UPDATE SET subject = excluded.subject
		RETURNING id`, subject, email).Scan(&id)
	if err != nil {
		return "", fmt.Errorf("create user by subject: %w", err)
	}
	return id, nil
}

func (r *userRepo) GetByID(ctx context.Context, id string) (*domain.User, error) {
	u := &domain.User{}
	err := r.pool.QueryRow(ctx, `SELECT id, subject, email, created_at FROM users WHERE id = $1`, id).
		Scan(&u.ID, &u.Subject, &u.Email, &u.CreatedAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, domain.ErrUserNotFound
		}
		return nil, err
	}
	return u, nil
}
