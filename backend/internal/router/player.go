package router

import (
	"context"
	"fmt"
	"net/http"

	"gamenight/internal/models/dto"
	"gamenight/internal/service"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
)

const playersPath = "/players"

func registerPlayerRoutes(api huma.API, s *service.PlayerService) {
	tags := []string{"Players"}

	huma.Register(api, huma.Operation{
		OperationID: "list-players",
		Method:      http.MethodGet,
		Path:        playersPath,
		Summary:     "List players",
		Tags:        tags,
	}, func(ctx context.Context, in *dto.ListPlayersInput) (*dto.PlayerListOutput, error) {
		list, err := s.List(ctx, in.Pagination)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.PlayerListOutput{Body: *list}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "get-player",
		Method:      http.MethodGet,
		Path:        fmt.Sprintf("%s/{id}", playersPath),
		Summary:     "Get a player",
		Tags:        tags,
	}, func(ctx context.Context, in *dto.GetPlayerInput) (*dto.PlayerOutput, error) {
		player, err := s.Get(ctx, in.ID)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.PlayerOutput{Body: *player}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "update-player",
		Method:      http.MethodPatch,
		Path:        fmt.Sprintf("%s/{id}", playersPath),
		Summary:     "Update your own player",
		Tags:        tags,
		Security:    requireAuth,
	}, func(ctx context.Context, in *dto.UpdatePlayerInput) (*dto.PlayerOutput, error) {
		if err := requireSelf(ctx, in.ID); err != nil {
			return nil, err
		}
		player, err := s.Update(ctx, in.ID, in.Body)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.PlayerOutput{Body: *player}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID:   "delete-player",
		Method:        http.MethodDelete,
		Path:          fmt.Sprintf("%s/{id}", playersPath),
		Summary:       "Delete your own player",
		Tags:          tags,
		Security:      requireAuth,
		DefaultStatus: http.StatusNoContent,
	}, func(ctx context.Context, in *dto.DeletePlayerInput) (*struct{}, error) {
		if err := requireSelf(ctx, in.ID); err != nil {
			return nil, err
		}
		if err := s.Delete(ctx, in.ID); err != nil {
			return nil, httpError(ctx, err)
		}
		return nil, nil
	})
}

// requireSelf returns a 403 error unless the logged-in player is playerID.
func requireSelf(ctx context.Context, playerID uuid.UUID) error {
	current, ok := currentPlayerID(ctx)
	if !ok || current != playerID {
		return huma.Error403Forbidden("you can only change your own player")
	}
	return nil
}
