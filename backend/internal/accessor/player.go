package accessor

import (
	"context"

	"gamenight/internal/models/domain"
	"gamenight/internal/models/generated"

	"gorm.io/gorm"

	"github.com/google/uuid"
)

type PlayerAccessor struct {
	db *gorm.DB
}

func NewPlayerAccessor(db *gorm.DB) *PlayerAccessor {
	return &PlayerAccessor{db: db}
}

// CreatePlayer inserts player and returns it with the ID and timestamps
// the database generated.
func (pa *PlayerAccessor) CreatePlayer(ctx context.Context, player domain.Player) (*domain.Player, error) {
	if err := gorm.G[domain.Player](pa.db).Create(ctx, &player); err != nil {
		return nil, err
	}
	return &player, nil
}

func (pa *PlayerAccessor) GetPlayer(ctx context.Context, id uuid.UUID) (*domain.Player, error) {
	player, err := gorm.G[domain.Player](pa.db).Where(generated.Base.ID.Eq(id)).First(ctx)
	if err != nil {
		return nil, err
	}
	return &player, nil
}

func (pa *PlayerAccessor) GetPlayerByName(ctx context.Context, name string) (*domain.Player, error) {
	player, err := gorm.G[domain.Player](pa.db).Where(generated.Player.Name.Eq(name)).First(ctx)
	if err != nil {
		return nil, err
	}
	return &player, nil
}

func (pa *PlayerAccessor) GetAllPlayers(ctx context.Context) ([]domain.Player, error) {
	players, err := gorm.G[domain.Player](pa.db).Find(ctx)
	if err != nil {
		return nil, err
	}
	return players, nil
}

// UpdatePlayer saves the non-zero fields of updates to the player with the
// given id and returns the updated player. Zero fields (e.g. an empty Name)
// are left unchanged.
func (pa *PlayerAccessor) UpdatePlayer(ctx context.Context, id uuid.UUID, updates domain.Player) (*domain.Player, error) {
	rows, err := gorm.G[domain.Player](pa.db).Where(generated.Base.ID.Eq(id)).Updates(ctx, updates)
	if err != nil {
		return nil, err
	}
	if rows == 0 {
		return nil, gorm.ErrRecordNotFound
	}
	return pa.GetPlayer(ctx, id)
}

// DeletePlayer soft-deletes the player: the row stays, with deleted_at set.
func (pa *PlayerAccessor) DeletePlayer(ctx context.Context, id uuid.UUID) error {
	rows, err := gorm.G[domain.Player](pa.db).Where(generated.Base.ID.Eq(id)).Delete(ctx)
	if err != nil {
		return err
	}
	if rows == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}

// ListPlayers returns one page of players ordered by name, and the total
// number of players.
func (pa *PlayerAccessor) ListPlayers(ctx context.Context, offset, limit int) ([]domain.Player, int64, error) {
	total, err := gorm.G[domain.Player](pa.db).Count(ctx, generated.Base.ID.Column().Name)
	if err != nil {
		return nil, 0, err
	}
	players, err := gorm.G[domain.Player](pa.db).
		Order(generated.Player.Name.Asc()).
		Offset(offset).
		Limit(limit).
		Find(ctx)
	if err != nil {
		return nil, 0, err
	}
	return players, total, nil
}
