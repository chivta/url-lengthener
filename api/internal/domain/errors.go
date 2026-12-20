package domain

import "errors"

var (
	ErrURLNotFound        = errors.New("url not found")
	ErrSlugConflict       = errors.New("slug already exists")
	ErrURLExpired         = errors.New("url has expired")
	ErrInvalidURL         = errors.New("invalid url")
	ErrSlugLengthTooShort = errors.New("slug length too short")
	ErrSlugLengthTooLong  = errors.New("slug length too long")

	ErrUserNotFound = errors.New("user not found")
	ErrUnauthorized = errors.New("unauthorized")
)
