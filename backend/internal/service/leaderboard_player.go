package service

import (
	"context"
	"errors"

	"gamenight/internal/models/domain"
	"gamenight/internal/models/dto"
	"gamenight/internal/uow"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// LeaderboardPlayerService manages the entries on a leaderboard.
type LeaderboardPlayerService struct {
	uow uow.UnitOfWork
}

func NewLeaderboardPlayerService(u uow.UnitOfWork) *LeaderboardPlayerService {
	return &LeaderboardPlayerService{uow: u}
}

// Create adds a player to a leaderboard. It returns ErrNotFound if the
// leaderboard does not exist, ErrInvalidReference if the player does not
// exist or was deleted, and ErrAlreadyExists if the player is already on the
// leaderboard.
//
// The checks and the insert run in one transaction. The player check is
// needed because a soft-deleted player still satisfies the foreign key.
func (s *LeaderboardPlayerService) Create(ctx context.Context, leaderboardID uuid.UUID, req dto.CreateLeaderboardPlayerRequest) (dto.LeaderboardPlayerResponse, error) {
	var entry *domain.LeaderboardPlayer
	err := s.uow.Do(ctx, func(repos uow.Repositories) error {
		if _, err := repos.Leaderboards.GetLeaderboard(ctx, leaderboardID); err != nil {
			return translate(err, "leaderboard")
		}
		if _, err := repos.Players.GetPlayer(ctx, req.PlayerID); err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return translate(gorm.ErrForeignKeyViolated, "player")
			}
			return err
		}
		var err error
		entry, err = repos.LeaderboardPlayers.CreateLeaderboardPlayer(ctx, domain.LeaderboardPlayer{
			LeaderboardID: leaderboardID,
			PlayerID:      req.PlayerID,
			Score:         req.Score,
		})
		return translate(err, "leaderboard entry")
	})
	if err != nil {
		return dto.LeaderboardPlayerResponse{}, err
	}
	return toLeaderboardPlayerResponse(entry), nil
}

func (s *LeaderboardPlayerService) Get(ctx context.Context, leaderboardID, playerID uuid.UUID) (dto.LeaderboardPlayerResponse, error) {
	entry, err := s.uow.Repos().LeaderboardPlayers.GetLeaderboardPlayer(ctx, leaderboardID, playerID)
	if err != nil {
		return dto.LeaderboardPlayerResponse{}, translate(err, "leaderboard entry")
	}
	return toLeaderboardPlayerResponse(entry), nil
}

// List returns one page of the leaderboard's entries, highest score first.
// It returns ErrNotFound if the leaderboard does not exist, rather than an
// empty list.
func (s *LeaderboardPlayerService) List(ctx context.Context, leaderboardID uuid.UUID, p dto.Pagination) (dto.LeaderboardPlayerList, error) {
	offset, limit, p := pageBounds(p)
	var list dto.LeaderboardPlayerList
	err := s.uow.Do(ctx, func(repos uow.Repositories) error {
		if _, err := repos.Leaderboards.GetLeaderboard(ctx, leaderboardID); err != nil {
			return translate(err, "leaderboard")
		}
		entries, total, err := repos.LeaderboardPlayers.ListLeaderboardPlayers(ctx, leaderboardID, offset, limit)
		if err != nil {
			return err
		}
		list = dto.LeaderboardPlayerList{Items: mapAll(entries, toLeaderboardPlayerResponse), ListMeta: listMeta(p, total)}
		return nil
	})
	return list, err
}

// UpdateScore sets the entry's score.
func (s *LeaderboardPlayerService) UpdateScore(ctx context.Context, leaderboardID, playerID uuid.UUID, req dto.UpdateLeaderboardPlayerRequest) (dto.LeaderboardPlayerResponse, error) {
	var entry *domain.LeaderboardPlayer
	err := s.uow.Do(ctx, func(repos uow.Repositories) error {
		var err error
		entry, err = repos.LeaderboardPlayers.UpdateScore(ctx, leaderboardID, playerID, req.Score)
		return translate(err, "leaderboard entry")
	})
	if err != nil {
		return dto.LeaderboardPlayerResponse{}, err
	}
	return toLeaderboardPlayerResponse(entry), nil
}

// Delete removes the player from the leaderboard.
func (s *LeaderboardPlayerService) Delete(ctx context.Context, leaderboardID, playerID uuid.UUID) error {
	return translate(s.uow.Repos().LeaderboardPlayers.DeleteLeaderboardPlayer(ctx, leaderboardID, playerID), "leaderboard entry")
}
