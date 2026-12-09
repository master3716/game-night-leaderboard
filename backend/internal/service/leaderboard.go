package service

import (
	"context"

	"gamenight/internal/models/domain"
	"gamenight/internal/models/dto"
	"gamenight/internal/uow"

	"github.com/google/uuid"
)

type LeaderboardService struct {
	uow uow.UnitOfWork
}

func NewLeaderboardService(u uow.UnitOfWork) *LeaderboardService {
	return &LeaderboardService{uow: u}
}

// Create adds a leaderboard to a game. It returns ErrInvalidReference if the
// game does not exist, and ErrAlreadyExists if the game already has a
// leaderboard with that name.
func (s *LeaderboardService) Create(ctx context.Context, req dto.CreateLeaderboardRequest) (dto.LeaderboardResponse, error) {
	leaderboard, err := s.uow.Repos().Leaderboards.CreateLeaderboard(ctx, domain.Leaderboard{GameID: req.GameID, Name: req.Name})
	if err != nil {
		if isForeignKeyError(err) {
			return dto.LeaderboardResponse{}, translate(err, "game")
		}
		return dto.LeaderboardResponse{}, translate(err, "leaderboard")
	}
	return toLeaderboardResponse(leaderboard), nil
}

func (s *LeaderboardService) Get(ctx context.Context, id uuid.UUID) (dto.LeaderboardResponse, error) {
	leaderboard, err := s.uow.Repos().Leaderboards.GetLeaderboard(ctx, id)
	if err != nil {
		return dto.LeaderboardResponse{}, translate(err, "leaderboard")
	}
	return toLeaderboardResponse(leaderboard), nil
}

// List returns leaderboards, newest first. If gameID is uuid.Nil, it lists
// the leaderboards of every game.
func (s *LeaderboardService) List(ctx context.Context, gameID uuid.UUID, p dto.Pagination) (dto.LeaderboardList, error) {
	offset, limit, p := pageBounds(p)
	var list dto.LeaderboardList
	err := s.uow.Do(ctx, func(repos uow.Repositories) error {
		leaderboards, total, err := repos.Leaderboards.ListLeaderboards(ctx, gameID, offset, limit)
		if err != nil {
			return err
		}
		list = dto.LeaderboardList{Items: mapAll(leaderboards, toLeaderboardResponse), ListMeta: listMeta(p, total)}
		return nil
	})
	return list, err
}

// Update changes the fields set in req. It returns ErrAlreadyExists if the
// game already has a leaderboard with the new name.
func (s *LeaderboardService) Update(ctx context.Context, id uuid.UUID, req dto.UpdateLeaderboardRequest) (dto.LeaderboardResponse, error) {
	if req.Name == nil {
		return s.Get(ctx, id)
	}
	var leaderboard *domain.Leaderboard
	err := s.uow.Do(ctx, func(repos uow.Repositories) error {
		var err error
		leaderboard, err = repos.Leaderboards.UpdateLeaderboard(ctx, id, domain.Leaderboard{Name: *req.Name})
		return translate(err, "leaderboard")
	})
	if err != nil {
		return dto.LeaderboardResponse{}, err
	}
	return toLeaderboardResponse(leaderboard), nil
}

// Delete removes the leaderboard together with its entries.
func (s *LeaderboardService) Delete(ctx context.Context, id uuid.UUID) error {
	return translate(s.uow.Repos().Leaderboards.DeleteLeaderboard(ctx, id), "leaderboard")
}
