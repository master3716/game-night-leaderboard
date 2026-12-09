package accessor

import (
	"context"

	"gamenight/internal/models/domain"
	"gamenight/internal/models/generated"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type GameAccessor struct {
	db *gorm.DB
}

func NewGameAccessor(db *gorm.DB) *GameAccessor {
	return &GameAccessor{db: db}
}

// CreateGame inserts game and returns it with the ID and timestamps
// the database generated.
func (ga *GameAccessor) CreateGame(ctx context.Context, game domain.Game) (*domain.Game, error) {
	if err := gorm.G[domain.Game](ga.db).Create(ctx, &game); err != nil {
		return nil, err
	}
	return &game, nil
}

func (ga *GameAccessor) GetGame(ctx context.Context, id uuid.UUID) (*domain.Game, error) {
	game, err := gorm.G[domain.Game](ga.db).Where(generated.Base.ID.Eq(id)).First(ctx)
	if err != nil {
		return nil, err
	}
	return &game, nil
}

func (ga *GameAccessor) GetAllGames(ctx context.Context) ([]domain.Game, error) {
	games, err := gorm.G[domain.Game](ga.db).Find(ctx)
	if err != nil {
		return nil, err
	}
	return games, nil
}

// UpdateGame saves the non-zero fields of updates to the game with the
// given id and returns the updated game.
func (ga *GameAccessor) UpdateGame(ctx context.Context, id uuid.UUID, updates domain.Game) (*domain.Game, error) {
	rows, err := gorm.G[domain.Game](ga.db).Where(generated.Base.ID.Eq(id)).Updates(ctx, updates)
	if err != nil {
		return nil, err
	}
	if rows == 0 {
		return nil, gorm.ErrRecordNotFound
	}
	return ga.GetGame(ctx, id)
}

// DeleteGame deletes the game. The database also deletes its leaderboards
// and their entries (ON DELETE CASCADE).
func (ga *GameAccessor) DeleteGame(ctx context.Context, id uuid.UUID) error {
	rows, err := gorm.G[domain.Game](ga.db).Where(generated.Base.ID.Eq(id)).Delete(ctx)
	if err != nil {
		return err
	}
	if rows == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}

// ListGames returns one page of games ordered by name, and the total number
// of games.
func (ga *GameAccessor) ListGames(ctx context.Context, offset, limit int) ([]domain.Game, int64, error) {
	total, err := gorm.G[domain.Game](ga.db).Count(ctx, generated.Base.ID.Column().Name)
	if err != nil {
		return nil, 0, err
	}
	games, err := gorm.G[domain.Game](ga.db).
		Order(generated.Game.Name.Asc()).
		Offset(offset).
		Limit(limit).
		Find(ctx)
	if err != nil {
		return nil, 0, err
	}
	return games, total, nil
}
