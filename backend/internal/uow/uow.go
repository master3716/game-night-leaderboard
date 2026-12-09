package uow

import (
	"context"

	"gamenight/internal/accessor"

	"gorm.io/gorm"
)

// UnitOfWork gives services access to the repositories.
//
// Use Repos for a single read or write. Use Do when several operations must
// succeed or fail together: they all run in one database transaction, which
// is committed if fn returns nil and rolled back if it returns an error or
// panics.
type UnitOfWork interface {
	Repos() Repositories
	Do(ctx context.Context, fn func(repos Repositories) error) error
}

type gormUnitOfWork struct {
	db *gorm.DB
}

// New returns a UnitOfWork backed by db.
//
// Open db with gorm.Config{TranslateError: true}: the services rely on GORM
// turning unique and foreign key violations into gorm.ErrDuplicatedKey and
// gorm.ErrForeignKeyViolated.
func New(db *gorm.DB) UnitOfWork {
	return &gormUnitOfWork{db: db}
}

func (u *gormUnitOfWork) Repos() Repositories {
	return newRepositories(u.db)
}

func (u *gormUnitOfWork) Do(ctx context.Context, fn func(repos Repositories) error) error {
	return u.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		return fn(newRepositories(tx))
	})
}

func newRepositories(db *gorm.DB) Repositories {
	return Repositories{
		Players:            accessor.NewPlayerAccessor(db),
		Games:              accessor.NewGameAccessor(db),
		Leaderboards:       accessor.NewLeaderboardAccessor(db),
		LeaderboardPlayers: accessor.NewLeaderboardPlayerAccessor(db),
	}
}
