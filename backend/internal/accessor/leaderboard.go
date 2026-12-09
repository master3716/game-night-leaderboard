package accessor

import (
	"context"

	"gamenight/internal/models/domain"
	"gamenight/internal/models/generated"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type LeaderboardAccessor struct {
	db *gorm.DB
}

func NewLeaderboardAccessor(db *gorm.DB) *LeaderboardAccessor {
	return &LeaderboardAccessor{db: db}
}

// CreateLeaderboard inserts leaderboard and returns it with the ID and
// timestamps the database generated.
func (la *LeaderboardAccessor) CreateLeaderboard(ctx context.Context, leaderboard domain.Leaderboard) (*domain.Leaderboard, error) {
	if err := gorm.G[domain.Leaderboard](la.db).Create(ctx, &leaderboard); err != nil {
		return nil, err
	}
	return &leaderboard, nil
}

func (la *LeaderboardAccessor) GetLeaderboard(ctx context.Context, id uuid.UUID) (*domain.Leaderboard, error) {
	leaderboard, err := gorm.G[domain.Leaderboard](la.db).Where(generated.Base.ID.Eq(id)).First(ctx)
	if err != nil {
		return nil, err
	}
	return &leaderboard, nil
}

func (la *LeaderboardAccessor) GetAllLeaderboards(ctx context.Context) ([]domain.Leaderboard, error) {
	leaderboards, err := gorm.G[domain.Leaderboard](la.db).Find(ctx)
	if err != nil {
		return nil, err
	}
	return leaderboards, nil
}

func (la *LeaderboardAccessor) GetLeaderboardsByGame(ctx context.Context, gameID uuid.UUID) ([]domain.Leaderboard, error) {
	leaderboards, err := gorm.G[domain.Leaderboard](la.db).Where(generated.Leaderboard.GameID.Eq(gameID)).Find(ctx)
	if err != nil {
		return nil, err
	}
	return leaderboards, nil
}

// UpdateLeaderboard saves the non-zero fields of updates to the leaderboard
// with the given id and returns the updated leaderboard.
func (la *LeaderboardAccessor) UpdateLeaderboard(ctx context.Context, id uuid.UUID, updates domain.Leaderboard) (*domain.Leaderboard, error) {
	rows, err := gorm.G[domain.Leaderboard](la.db).Where(generated.Base.ID.Eq(id)).Updates(ctx, updates)
	if err != nil {
		return nil, err
	}
	if rows == 0 {
		return nil, gorm.ErrRecordNotFound
	}
	return la.GetLeaderboard(ctx, id)
}

// DeleteLeaderboard deletes the leaderboard. The database also deletes its
// entries (ON DELETE CASCADE).
func (la *LeaderboardAccessor) DeleteLeaderboard(ctx context.Context, id uuid.UUID) error {
	rows, err := gorm.G[domain.Leaderboard](la.db).Where(generated.Base.ID.Eq(id)).Delete(ctx)
	if err != nil {
		return err
	}
	if rows == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}

// ListLeaderboards returns one page of leaderboards, newest first, and the
// total number that match. If gameID is uuid.Nil, all games are included.
func (la *LeaderboardAccessor) ListLeaderboards(ctx context.Context, gameID uuid.UUID, offset, limit int) ([]domain.Leaderboard, int64, error) {
	query := gorm.G[domain.Leaderboard](la.db).Scopes()
	if gameID != uuid.Nil {
		query = query.Where(generated.Leaderboard.GameID.Eq(gameID))
	}
	total, err := query.Count(ctx, generated.Base.ID.Column().Name)
	if err != nil {
		return nil, 0, err
	}
	leaderboards, err := query.
		Order(generated.Base.CreatedAt.Desc()).
		Offset(offset).
		Limit(limit).
		Find(ctx)
	if err != nil {
		return nil, 0, err
	}
	return leaderboards, total, nil
}
