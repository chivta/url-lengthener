package handler

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/rs/zerolog/log"

	"github.com/arvlas/url-lengthener/api/internal/domain"
)

func writeError(c *gin.Context, err error) {
	status := statusFor(err)
	code := errorCode(err)

	ev := log.Warn()
	if status == http.StatusInternalServerError {
		ev = log.Error()
	}
	ev.Err(err).
		Str("method", c.Request.Method).
		Str("path", c.Request.URL.Path).
		Int("status", status).
		Msg(code)

	c.JSON(status, gin.H{"code": code})
}

func statusFor(err error) int {
	switch {
	case errors.Is(err, domain.ErrURLNotFound):
		return http.StatusNotFound
	case errors.Is(err, domain.ErrSlugConflict):
		return http.StatusConflict
	case errors.Is(err, domain.ErrURLExpired):
		return http.StatusGone
	case errors.Is(err, domain.ErrInvalidURL):
		return http.StatusUnprocessableEntity
	case errors.Is(err, domain.ErrSlugLengthTooShort):
		return http.StatusUnprocessableEntity
	case errors.Is(err, domain.ErrSlugLengthTooLong):
		return http.StatusUnprocessableEntity
	case errors.Is(err, domain.ErrUserNotFound):
		return http.StatusNotFound
	case errors.Is(err, domain.ErrEmailTaken):
		return http.StatusConflict
	case errors.Is(err, domain.ErrInvalidEmail):
		return http.StatusUnprocessableEntity
	case errors.Is(err, domain.ErrInvalidPassword):
		return http.StatusUnprocessableEntity
	case errors.Is(err, domain.ErrInvalidCredentials):
		return http.StatusUnauthorized
	case errors.Is(err, domain.ErrUnauthorized):
		return http.StatusUnauthorized
	default:
		return http.StatusInternalServerError
	}
}

func errorCode(err error) string {
	switch {
	case errors.Is(err, domain.ErrURLNotFound):
		return "url_not_found"
	case errors.Is(err, domain.ErrSlugConflict):
		return "slug_conflict"
	case errors.Is(err, domain.ErrURLExpired):
		return "url_expired"
	case errors.Is(err, domain.ErrInvalidURL):
		return "invalid_url"
	case errors.Is(err, domain.ErrSlugLengthTooShort):
		return "slug_length_too_short"
	case errors.Is(err, domain.ErrSlugLengthTooLong):
		return "slug_length_too_long"
	case errors.Is(err, domain.ErrUserNotFound):
		return "user_not_found"
	case errors.Is(err, domain.ErrEmailTaken):
		return "email_taken"
	case errors.Is(err, domain.ErrInvalidEmail):
		return "invalid_email"
	case errors.Is(err, domain.ErrInvalidPassword):
		return "invalid_password"
	case errors.Is(err, domain.ErrInvalidCredentials):
		return "invalid_credentials"
	case errors.Is(err, domain.ErrUnauthorized):
		return "unauthorized"
	default:
		return "internal_error"
	}
}
