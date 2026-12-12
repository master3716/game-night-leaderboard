package router

import (
	"context"
	"fmt"
	"net/http"

	"gamenight/internal/models/dto"
	"gamenight/internal/service"

	"github.com/danielgtaylor/huma/v2"
)

const leaderboardsPath = "/leaderboards"

func registerLeaderboardRoutes(api huma.API, s *service.LeaderboardService) {
	tags := []string{"Leaderboards"}

	huma.Register(api, huma.Operation{
		OperationID:   "create-leaderboard",
		Method:        http.MethodPost,
		Path:          leaderboardsPath,
		Summary:       "Create a leaderboard for a game",
		Tags:          tags,
		Security:      requireAuth,
		DefaultStatus: http.StatusCreated,
	}, func(ctx context.Context, in *dto.CreateLeaderboardInput) (*dto.LeaderboardOutput, error) {
		leaderboard, err := s.Create(ctx, in.Body)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.LeaderboardOutput{Body: *leaderboard}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "list-leaderboards",
		Method:      http.MethodGet,
		Path:        leaderboardsPath,
		Summary:     "List leaderboards, optionally for one game",
		Tags:        tags,
	}, func(ctx context.Context, in *dto.ListLeaderboardsInput) (*dto.LeaderboardListOutput, error) {
		list, err := s.List(ctx, in.GameID, in.Pagination)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.LeaderboardListOutput{Body: *list}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "get-leaderboard",
		Method:      http.MethodGet,
		Path:        fmt.Sprintf("%s/{id}", leaderboardsPath),
		Summary:     "Get a leaderboard",
		Tags:        tags,
	}, func(ctx context.Context, in *dto.GetLeaderboardInput) (*dto.LeaderboardOutput, error) {
		leaderboard, err := s.Get(ctx, in.ID)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.LeaderboardOutput{Body: *leaderboard}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "update-leaderboard",
		Method:      http.MethodPatch,
		Path:        fmt.Sprintf("%s/{id}", leaderboardsPath),
		Summary:     "Rename a leaderboard",
		Tags:        tags,
		Security:    requireAuth,
	}, func(ctx context.Context, in *dto.UpdateLeaderboardInput) (*dto.LeaderboardOutput, error) {
		leaderboard, err := s.Update(ctx, in.ID, in.Body)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.LeaderboardOutput{Body: *leaderboard}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID:   "delete-leaderboard",
		Method:        http.MethodDelete,
		Path:          fmt.Sprintf("%s/{id}", leaderboardsPath),
		Summary:       "Delete a leaderboard and its entries",
		Tags:          tags,
		Security:      requireAuth,
		DefaultStatus: http.StatusNoContent,
	}, func(ctx context.Context, in *dto.DeleteLeaderboardInput) (*struct{}, error) {
		if err := s.Delete(ctx, in.ID); err != nil {
			return nil, httpError(ctx, err)
		}
		return nil, nil
	})
}
