package accessor

import (
	"context"

	"gamenight/internal/models/domain"
	"gamenight/internal/models/generated"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// LeaderboardPlayerAccessor manages leaderboard entries. An entry has no ID of
// its own: it is identified by its leaderboard ID and player ID together.
type LeaderboardPlayerAccessor struct {
	db *gorm.DB
}

func NewLeaderboardPlayerAccessor(db *gorm.DB) *LeaderboardPlayerAccessor {
	return &LeaderboardPlayerAccessor{db: db}
}

// CreateLeaderboardPlayer inserts entry and returns it with the timestamps set.
func (lpa *LeaderboardPlayerAccessor) CreateLeaderboardPlayer(ctx context.Context, entry domain.LeaderboardPlayer) (*domain.LeaderboardPlayer, error) {
	if err := gorm.G[domain.LeaderboardPlayer](lpa.db).Create(ctx, &entry); err != nil {
		return nil, err
	}
	return &entry, nil
}

func (lpa *LeaderboardPlayerAccessor) GetLeaderboardPlayer(ctx context.Context, leaderboardID, playerID uuid.UUID) (*domain.LeaderboardPlayer, error) {
	entry, err := gorm.G[domain.LeaderboardPlayer](lpa.db).
		Where(generated.LeaderboardPlayer.LeaderboardID.Eq(leaderboardID)).
		Where(generated.LeaderboardPlayer.PlayerID.Eq(playerID)).
		First(ctx)
	if err != nil {
		return nil, err
	}
	return &entry, nil
}

// GetLeaderboardPlayers returns all entries of one leaderboard, highest score first.
func (lpa *LeaderboardPlayerAccessor) GetLeaderboardPlayers(ctx context.Context, leaderboardID uuid.UUID) ([]domain.LeaderboardPlayer, error) {
	entries, err := gorm.G[domain.LeaderboardPlayer](lpa.db).
		Where(generated.LeaderboardPlayer.LeaderboardID.Eq(leaderboardID)).
		Order(generated.LeaderboardPlayer.Score.Desc()).
		Find(ctx)
	if err != nil {
		return nil, err
	}
	return entries, nil
}

// GetAllLeaderboardPlayers returns every entry of every leaderboard, without
// paging. Meant for working out statistics across all leaderboards.
func (lpa *LeaderboardPlayerAccessor) GetAllLeaderboardPlayers(ctx context.Context) ([]domain.LeaderboardPlayer, error) {
	entries, err := gorm.G[domain.LeaderboardPlayer](lpa.db).Find(ctx)
	if err != nil {
		return nil, err
	}
	return entries, nil
}

// UpdateScore sets the entry's score and returns the updated entry. It sets
// the one column explicitly, so a score of 0 is saved too.
func (lpa *LeaderboardPlayerAccessor) UpdateScore(ctx context.Context, leaderboardID, playerID uuid.UUID, score int) (*domain.LeaderboardPlayer, error) {
	rows, err := gorm.G[domain.LeaderboardPlayer](lpa.db).
		Where(generated.LeaderboardPlayer.LeaderboardID.Eq(leaderboardID)).
		Where(generated.LeaderboardPlayer.PlayerID.Eq(playerID)).
		Set(generated.LeaderboardPlayer.Score.Set(score)).
		Update(ctx)
	if err != nil {
		return nil, err
	}
	if rows == 0 {
		return nil, gorm.ErrRecordNotFound
	}
	return lpa.GetLeaderboardPlayer(ctx, leaderboardID, playerID)
}

func (lpa *LeaderboardPlayerAccessor) DeleteLeaderboardPlayer(ctx context.Context, leaderboardID, playerID uuid.UUID) error {
	rows, err := gorm.G[domain.LeaderboardPlayer](lpa.db).
		Where(generated.LeaderboardPlayer.LeaderboardID.Eq(leaderboardID)).
		Where(generated.LeaderboardPlayer.PlayerID.Eq(playerID)).
		Delete(ctx)
	if err != nil {
		return err
	}
	if rows == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}

// ListLeaderboardPlayers returns one page of a leaderboard's entries, highest
// score first, and the leaderboard's total number of entries.
func (lpa *LeaderboardPlayerAccessor) ListLeaderboardPlayers(ctx context.Context, leaderboardID uuid.UUID, offset, limit int) ([]domain.LeaderboardPlayer, int64, error) {
	query := gorm.G[domain.LeaderboardPlayer](lpa.db).
		Where(generated.LeaderboardPlayer.LeaderboardID.Eq(leaderboardID))
	total, err := query.Count(ctx, generated.LeaderboardPlayer.PlayerID.Column().Name)
	if err != nil {
		return nil, 0, err
	}
	entries, err := query.
		Order(generated.LeaderboardPlayer.Score.Desc()).
		Order(generated.LeaderboardPlayer.PlayerID.Asc()).
		Offset(offset).
		Limit(limit).
		Find(ctx)
	if err != nil {
		return nil, 0, err
	}
	return entries, total, nil
}
