package router

import (
	"context"
	"net/http"
	"strings"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
)

// bearerScheme is the name of the security scheme in the OpenAPI document.
// Operations that list it in Security require a valid token.
const bearerScheme = "bearer"

// requireAuth is the Security value for operations that need a logged-in player.
var requireAuth = []map[string][]string{{bearerScheme: {}}}

// TokenVerifier checks an access token and returns the player it was issued
// for. auth.TokenManager implements it.
type TokenVerifier interface {
	Verify(token string) (uuid.UUID, error)
}

type playerIDKey struct{}

// authMiddleware rejects requests to protected operations that lack a valid
// "Authorization: Bearer <token>" header. For valid tokens it stores the
// player ID in the request context; read it with currentPlayerID.
func authMiddleware(api huma.API, tokens TokenVerifier) func(huma.Context, func(huma.Context)) {
	return func(ctx huma.Context, next func(huma.Context)) {
		if !requiresAuth(ctx.Operation()) {
			next(ctx)
			return
		}
		token, ok := strings.CutPrefix(ctx.Header("Authorization"), "Bearer ")
		if !ok || token == "" {
			_ = huma.WriteErr(api, ctx, http.StatusUnauthorized, "missing bearer token")
			return
		}
		playerID, err := tokens.Verify(token)
		if err != nil {
			_ = huma.WriteErr(api, ctx, http.StatusUnauthorized, "invalid or expired token")
			return
		}
		next(huma.WithValue(ctx, playerIDKey{}, playerID))
	}
}

func requiresAuth(op *huma.Operation) bool {
	for _, requirement := range op.Security {
		if _, ok := requirement[bearerScheme]; ok {
			return true
		}
	}
	return false
}

// currentPlayerID returns the logged-in player's ID. It is only set for
// operations with Security: requireAuth.
func currentPlayerID(ctx context.Context) (uuid.UUID, bool) {
	id, ok := ctx.Value(playerIDKey{}).(uuid.UUID)
	return id, ok
}
