package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/arvlas/url-lengthener/api/internal/config"
	"github.com/arvlas/url-lengthener/api/internal/domain"
	"github.com/arvlas/url-lengthener/api/internal/service"
)

const sessionCookieName = "session"

type authHandler struct {
	svc domain.AuthService
	cfg *config.Config
}

func (h *authHandler) Register(c *gin.Context) {
	var req struct {
		Email    string `json:"email"    binding:"required"`
		Password string `json:"password" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		writeError(c, domain.ErrInvalidEmail)
		return
	}
	u, token, err := h.svc.Register(c.Request.Context(), req.Email, req.Password)
	if err != nil {
		writeError(c, err)
		return
	}
	setSessionCookie(c, h.cfg, token)
	c.JSON(http.StatusCreated, u)
}

func (h *authHandler) Login(c *gin.Context) {
	var req struct {
		Email    string `json:"email"    binding:"required"`
		Password string `json:"password" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		writeError(c, domain.ErrInvalidCredentials)
		return
	}
	u, token, err := h.svc.Login(c.Request.Context(), req.Email, req.Password)
	if err != nil {
		writeError(c, err)
		return
	}
	setSessionCookie(c, h.cfg, token)
	c.JSON(http.StatusOK, u)
}

func (h *authHandler) Logout(c *gin.Context) {
	clearSessionCookie(c, h.cfg)
	c.Status(http.StatusNoContent)
}

func (h *authHandler) Me(c *gin.Context) {
	u, err := h.svc.Me(c.Request.Context(), c.GetString(userIDContextKey))
	if err != nil {
		writeError(c, err)
		return
	}
	c.JSON(http.StatusOK, u)
}

func setSessionCookie(c *gin.Context, cfg *config.Config, token string) {
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie(sessionCookieName, token, int(service.SessionTTL.Seconds()), "/", "", cfg.Environment == "production", true)
}

func clearSessionCookie(c *gin.Context, cfg *config.Config) {
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie(sessionCookieName, "", -1, "/", "", cfg.Environment == "production", true)
}
