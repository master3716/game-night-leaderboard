package router

import (
	"gamenight/internal/service"

	"github.com/danielgtaylor/huma/v2"
)

// Services holds the services the routes call.
type Services struct {
	Auth               *service.AuthService
	Players            *service.PlayerService
	Games              *service.GameService
	Leaderboards       *service.LeaderboardService
	LeaderboardPlayers *service.LeaderboardPlayerService
}

// Register adds the auth middleware and every route to api.
//
// Register, login and all GET routes are public. Every other route needs a
// valid bearer token, and players can only update or delete themselves.
func Register(api huma.API, s Services, tokens TokenVerifier) {
	components := api.OpenAPI().Components
	if components.SecuritySchemes == nil {
		components.SecuritySchemes = map[string]*huma.SecurityScheme{}
	}
	components.SecuritySchemes[bearerScheme] = &huma.SecurityScheme{
		Type:         "http",
		Scheme:       "bearer",
		BearerFormat: "JWT",
	}
	api.UseMiddleware(authMiddleware(api, tokens))

	registerHealthRoute(api)
	registerAuthRoutes(api, s.Auth)
	registerPlayerRoutes(api, s.Players)
	registerGameRoutes(api, s.Games)
	registerLeaderboardRoutes(api, s.Leaderboards)
	registerLeaderboardPlayerRoutes(api, s.LeaderboardPlayers)
}
