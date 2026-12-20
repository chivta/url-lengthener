package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/arvlas/url-lengthener/api/internal/domain"
)

type authHandler struct {
	users domain.UserRepository
}

func (h *authHandler) Me(c *gin.Context) {
	u, err := h.users.GetByID(c.Request.Context(), c.GetString(userIDContextKey))
	if err != nil {
		writeError(c, err)
		return
	}
	c.JSON(http.StatusOK, u)
}
