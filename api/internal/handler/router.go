package handler

import (
	"net/http"

	"github.com/coreos/go-oidc/v3/oidc"
	"github.com/gin-gonic/gin"
	"github.com/prometheus/client_golang/prometheus/promhttp"

	"github.com/arvlas/url-lengthener/api/internal/config"
	"github.com/arvlas/url-lengthener/api/internal/domain"
)

func NewRouter(cfg *config.Config, svc domain.URLService, users domain.UserRepository, verifier *oidc.IDTokenVerifier) http.Handler {
	if cfg.Environment == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.New()
	r.Use(gin.Recovery())
	r.Use(loggingMiddleware())
	r.Use(metricsMiddleware("/health", "/metrics"))
	r.Use(corsMiddleware(cfg.AllowedOrigins))

	r.GET("/metrics", gin.WrapH(promhttp.Handler()))
	r.GET("/health", func(c *gin.Context) { c.Status(http.StatusNoContent) })

	requireAuth := authMiddleware(verifier, users)

	ah := &authHandler{users: users}
	r.GET("/api/v1/auth/me", requireAuth, ah.Me)

	h := &urlHandler{svc: svc}
	v1 := r.Group("/api/v1")
	v1.POST("/urls", requireAuth, h.ShortenURL)
	v1.GET("/urls", requireAuth, h.ListURLs)
	v1.GET("/urls/:slug", h.GetURL)
	v1.DELETE("/urls/:slug", requireAuth, h.DeleteURL)
	v1.GET("/r/:slug", h.RedirectURL)

	return r
}
