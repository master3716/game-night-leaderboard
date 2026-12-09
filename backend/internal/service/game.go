package service

import (
	"context"

	"gamenight/internal/models/domain"
	"gamenight/internal/models/dto"
	"gamenight/internal/uow"

	"github.com/google/uuid"
)

type GameService struct {
	uow uow.UnitOfWork
}

func NewGameService(u uow.UnitOfWork) *GameService {
	return &GameService{uow: u}
}

// Create adds a game. It returns ErrAlreadyExists if the name is taken.
func (s *GameService) Create(ctx context.Context, req dto.CreateGameRequest) (dto.GameResponse, error) {
	game, err := s.uow.Repos().Games.CreateGame(ctx, domain.Game{Name: req.Name})
	if err != nil {
		return dto.GameResponse{}, translate(err, "game")
	}
	return toGameResponse(game), nil
}

func (s *GameService) Get(ctx context.Context, id uuid.UUID) (dto.GameResponse, error) {
	game, err := s.uow.Repos().Games.GetGame(ctx, id)
	if err != nil {
		return dto.GameResponse{}, translate(err, "game")
	}
	return toGameResponse(game), nil
}

func (s *GameService) List(ctx context.Context, p dto.Pagination) (dto.GameList, error) {
	offset, limit, p := pageBounds(p)
	var list dto.GameList
	err := s.uow.Do(ctx, func(repos uow.Repositories) error {
		games, total, err := repos.Games.ListGames(ctx, offset, limit)
		if err != nil {
			return err
		}
		list = dto.GameList{Items: mapAll(games, toGameResponse), ListMeta: listMeta(p, total)}
		return nil
	})
	return list, err
}

// Update changes the fields set in req. It returns ErrAlreadyExists if the
// new name is taken.
func (s *GameService) Update(ctx context.Context, id uuid.UUID, req dto.UpdateGameRequest) (dto.GameResponse, error) {
	if req.Name == nil {
		return s.Get(ctx, id)
	}
	var game *domain.Game
	err := s.uow.Do(ctx, func(repos uow.Repositories) error {
		var err error
		game, err = repos.Games.UpdateGame(ctx, id, domain.Game{Name: *req.Name})
		return translate(err, "game")
	})
	if err != nil {
		return dto.GameResponse{}, err
	}
	return toGameResponse(game), nil
}

// Delete removes the game together with its leaderboards and their entries.
func (s *GameService) Delete(ctx context.Context, id uuid.UUID) error {
	return translate(s.uow.Repos().Games.DeleteGame(ctx, id), "game")
}
