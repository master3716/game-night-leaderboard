package service

import (
	"context"

	"gamenight/internal/models/domain"
	"gamenight/internal/models/dto"
	"gamenight/internal/uow"

	"github.com/google/uuid"
)

// PlayerService reads and changes players. Players are created by
// AuthService.Register.
type PlayerService struct {
	uow uow.UnitOfWork
}

func NewPlayerService(u uow.UnitOfWork) *PlayerService {
	return &PlayerService{uow: u}
}

func (s *PlayerService) Get(ctx context.Context, id uuid.UUID) (dto.PlayerResponse, error) {
	player, err := s.uow.Repos().Players.GetPlayer(ctx, id)
	if err != nil {
		return dto.PlayerResponse{}, translate(err, "player")
	}
	return toPlayerResponse(player), nil
}

func (s *PlayerService) List(ctx context.Context, p dto.Pagination) (dto.PlayerList, error) {
	offset, limit, p := pageBounds(p)
	var list dto.PlayerList
	err := s.uow.Do(ctx, func(repos uow.Repositories) error {
		players, total, err := repos.Players.ListPlayers(ctx, offset, limit)
		if err != nil {
			return err
		}
		list = dto.PlayerList{Items: mapAll(players, toPlayerResponse), ListMeta: listMeta(p, total)}
		return nil
	})
	return list, err
}

// Update changes the fields set in req. A new password is hashed before it
// is stored. It returns ErrAlreadyExists if the new name is taken.
func (s *PlayerService) Update(ctx context.Context, id uuid.UUID, req dto.UpdatePlayerRequest) (dto.PlayerResponse, error) {
	var updates domain.Player
	if req.Name != nil {
		updates.Name = *req.Name
	}
	if req.Password != nil {
		hash, err := hashPassword(*req.Password)
		if err != nil {
			return dto.PlayerResponse{}, err
		}
		updates.PasswordHash = hash
	}
	if req.Name == nil && req.Password == nil {
		return s.Get(ctx, id)
	}

	var player *domain.Player
	err := s.uow.Do(ctx, func(repos uow.Repositories) error {
		var err error
		player, err = repos.Players.UpdatePlayer(ctx, id, updates)
		return translate(err, "player")
	})
	if err != nil {
		return dto.PlayerResponse{}, err
	}
	return toPlayerResponse(player), nil
}

// Delete soft-deletes the player. Their leaderboard entries are kept.
func (s *PlayerService) Delete(ctx context.Context, id uuid.UUID) error {
	return translate(s.uow.Repos().Players.DeletePlayer(ctx, id), "player")
}
