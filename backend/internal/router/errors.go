package router

import (
	"context"
	"errors"
	"log/slog"

	"gamenight/internal/service"

	"github.com/danielgtaylor/huma/v2"
)

// httpError turns a service error into an HTTP error response. Errors the
// services don't define are logged and hidden behind a generic 500, so
// database details never reach the client.
func httpError(ctx context.Context, err error) error {
	switch {
	case errors.Is(err, service.ErrNotFound):
		return huma.Error404NotFound(err.Error())
	case errors.Is(err, service.ErrAlreadyExists):
		return huma.Error409Conflict(err.Error())
	case errors.Is(err, service.ErrInvalidReference), errors.Is(err, service.ErrInvalidInput):
		return huma.Error422UnprocessableEntity(err.Error())
	case errors.Is(err, service.ErrInvalidCredentials):
		return huma.Error401Unauthorized(err.Error())
	case errors.Is(err, service.ErrInvalidInviteCode):
		return huma.Error403Forbidden(err.Error())
	default:
		slog.ErrorContext(ctx, "request failed", "error", err)
		return huma.Error500InternalServerError("internal server error")
	}
}
