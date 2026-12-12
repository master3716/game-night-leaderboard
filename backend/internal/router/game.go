package router

import (
	"context"
	"fmt"
	"net/http"

	"gamenight/internal/models/dto"
	"gamenight/internal/service"

	"github.com/danielgtaylor/huma/v2"
)

const gamesPath = "/games"

func registerGameRoutes(api huma.API, s *service.GameService) {
	tags := []string{"Games"}

	huma.Register(api, huma.Operation{
		OperationID:   "create-game",
		Method:        http.MethodPost,
		Path:          gamesPath,
		Summary:       "Create a game",
		Tags:          tags,
		Security:      requireAuth,
		DefaultStatus: http.StatusCreated,
	}, func(ctx context.Context, in *dto.CreateGameInput) (*dto.GameOutput, error) {
		game, err := s.Create(ctx, in.Body)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.GameOutput{Body: *game}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "list-games",
		Method:      http.MethodGet,
		Path:        gamesPath,
		Summary:     "List games",
		Tags:        tags,
	}, func(ctx context.Context, in *dto.ListGamesInput) (*dto.GameListOutput, error) {
		list, err := s.List(ctx, in.Pagination)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.GameListOutput{Body: *list}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "get-game",
		Method:      http.MethodGet,
		Path:        fmt.Sprintf("%s/{id}", gamesPath),
		Summary:     "Get a game",
		Tags:        tags,
	}, func(ctx context.Context, in *dto.GetGameInput) (*dto.GameOutput, error) {
		game, err := s.Get(ctx, in.ID)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.GameOutput{Body: *game}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "update-game",
		Method:      http.MethodPatch,
		Path:        fmt.Sprintf("%s/{id}", gamesPath),
		Summary:     "Update a game",
		Tags:        tags,
		Security:    requireAuth,
	}, func(ctx context.Context, in *dto.UpdateGameInput) (*dto.GameOutput, error) {
		game, err := s.Update(ctx, in.ID, in.Body)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.GameOutput{Body: *game}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID:   "delete-game",
		Method:        http.MethodDelete,
		Path:          fmt.Sprintf("%s/{id}", gamesPath),
		Summary:       "Delete a game and its leaderboards",
		Tags:          tags,
		Security:      requireAuth,
		DefaultStatus: http.StatusNoContent,
	}, func(ctx context.Context, in *dto.DeleteGameInput) (*struct{}, error) {
		if err := s.Delete(ctx, in.ID); err != nil {
			return nil, httpError(ctx, err)
		}
		return nil, nil
	})
}
