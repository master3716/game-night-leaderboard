package router

import (
	"context"
	"fmt"
	"net/http"

	"gamenight/internal/models/dto"
	"gamenight/internal/service"

	"github.com/danielgtaylor/huma/v2"
)

// leaderboardPlayersPath is where a leaderboard's entries live; each entry is
// at leaderboardPlayersPath followed by "/{player_id}".
var leaderboardPlayersPath = fmt.Sprintf("%s/{leaderboard_id}/players", leaderboardsPath)

func registerLeaderboardPlayerRoutes(api huma.API, s *service.LeaderboardPlayerService) {
	tags := []string{"Leaderboard entries"}

	huma.Register(api, huma.Operation{
		OperationID:   "add-leaderboard-player",
		Method:        http.MethodPost,
		Path:          leaderboardPlayersPath,
		Summary:       "Add a player to a leaderboard",
		Tags:          tags,
		Security:      requireAuth,
		DefaultStatus: http.StatusCreated,
	}, func(ctx context.Context, in *dto.CreateLeaderboardPlayerInput) (*dto.LeaderboardPlayerOutput, error) {
		entry, err := s.Create(ctx, in.LeaderboardID, in.Body)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.LeaderboardPlayerOutput{Body: *entry}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "list-leaderboard-players",
		Method:      http.MethodGet,
		Path:        leaderboardPlayersPath,
		Summary:     "List a leaderboard's entries, highest score first",
		Tags:        tags,
	}, func(ctx context.Context, in *dto.ListLeaderboardPlayersInput) (*dto.LeaderboardPlayerListOutput, error) {
		list, err := s.List(ctx, in.LeaderboardID, in.Pagination)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.LeaderboardPlayerListOutput{Body: *list}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "get-leaderboard-player",
		Method:      http.MethodGet,
		Path:        fmt.Sprintf("%s/{player_id}", leaderboardPlayersPath),
		Summary:     "Get a player's entry on a leaderboard",
		Tags:        tags,
	}, func(ctx context.Context, in *dto.GetLeaderboardPlayerInput) (*dto.LeaderboardPlayerOutput, error) {
		entry, err := s.Get(ctx, in.LeaderboardID, in.PlayerID)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.LeaderboardPlayerOutput{Body: *entry}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "get-leaderboard-player-stats",
		Method:      http.MethodGet,
		Path:        fmt.Sprintf("%s/{player_id}/stats", leaderboardPlayersPath),
		Summary:     "Get a player's win rate on a leaderboard",
		Tags:        tags,
	}, func(ctx context.Context, in *dto.GetPlayerStatsInput) (*dto.PlayerStatsOutput, error) {
		winRate, err := s.GetPlayerStats(ctx, in.LeaderboardID, in.PlayerID)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.PlayerStatsOutput{Body: dto.PlayerStatsResponse{
			LeaderboardID: in.LeaderboardID,
			PlayerID:      in.PlayerID,
			WinRate:       winRate,
		}}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "set-leaderboard-player-score",
		Method:      http.MethodPut,
		Path:        fmt.Sprintf("%s/{player_id}", leaderboardPlayersPath),
		Summary:     "Set a player's score on a leaderboard",
		Tags:        tags,
		Security:    requireAuth,
	}, func(ctx context.Context, in *dto.UpdateLeaderboardPlayerInput) (*dto.LeaderboardPlayerOutput, error) {
		entry, err := s.UpdateScore(ctx, in.LeaderboardID, in.PlayerID, in.Body)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.LeaderboardPlayerOutput{Body: *entry}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID:   "remove-leaderboard-player",
		Method:        http.MethodDelete,
		Path:          fmt.Sprintf("%s/{player_id}", leaderboardPlayersPath),
		Summary:       "Remove a player from a leaderboard",
		Tags:          tags,
		Security:      requireAuth,
		DefaultStatus: http.StatusNoContent,
	}, func(ctx context.Context, in *dto.DeleteLeaderboardPlayerInput) (*struct{}, error) {
		if err := s.Delete(ctx, in.LeaderboardID, in.PlayerID); err != nil {
			return nil, httpError(ctx, err)
		}
		return nil, nil
	})
}
