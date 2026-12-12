package uow

import (
	"context"

	"gamenight/internal/accessor"
	"gamenight/internal/models/domain"

	"github.com/google/uuid"
)

// The repository interfaces list the accessor methods the services use.
// Services depend on these instead of the concrete accessors, so tests can
// swap in fakes.

type PlayerRepository interface {
	CreatePlayer(ctx context.Context, player domain.Player) (*domain.Player, error)
	GetPlayer(ctx context.Context, id uuid.UUID) (*domain.Player, error)
	GetPlayerByName(ctx context.Context, name string) (*domain.Player, error)
	ListPlayers(ctx context.Context, offset, limit int) ([]domain.Player, int64, error)
	UpdatePlayer(ctx context.Context, id uuid.UUID, updates domain.Player) (*domain.Player, error)
	DeletePlayer(ctx context.Context, id uuid.UUID) error
}

type GameRepository interface {
	CreateGame(ctx context.Context, game domain.Game) (*domain.Game, error)
	GetGame(ctx context.Context, id uuid.UUID) (*domain.Game, error)
	ListGames(ctx context.Context, offset, limit int) ([]domain.Game, int64, error)
	UpdateGame(ctx context.Context, id uuid.UUID, updates domain.Game) (*domain.Game, error)
	DeleteGame(ctx context.Context, id uuid.UUID) error
}

type LeaderboardRepository interface {
	CreateLeaderboard(ctx context.Context, leaderboard domain.Leaderboard) (*domain.Leaderboard, error)
	GetLeaderboard(ctx context.Context, id uuid.UUID) (*domain.Leaderboard, error)
	ListLeaderboards(ctx context.Context, gameID uuid.UUID, offset, limit int) ([]domain.Leaderboard, int64, error)
	UpdateLeaderboard(ctx context.Context, id uuid.UUID, updates domain.Leaderboard) (*domain.Leaderboard, error)
	DeleteLeaderboard(ctx context.Context, id uuid.UUID) error
}

type LeaderboardPlayerRepository interface {
	CreateLeaderboardPlayer(ctx context.Context, entry domain.LeaderboardPlayer) (*domain.LeaderboardPlayer, error)
	GetLeaderboardPlayer(ctx context.Context, leaderboardID, playerID uuid.UUID) (*domain.LeaderboardPlayer, error)
	ListLeaderboardPlayers(ctx context.Context, leaderboardID uuid.UUID, offset, limit int) ([]domain.LeaderboardPlayer, int64, error)
	GetLeaderboardPlayers(ctx context.Context, leaderboardID uuid.UUID) ([]domain.LeaderboardPlayer, error)
	GetAllLeaderboardPlayers(ctx context.Context) ([]domain.LeaderboardPlayer, error)
	UpdateScore(ctx context.Context, leaderboardID, playerID uuid.UUID, score int) (*domain.LeaderboardPlayer, error)
	DeleteLeaderboardPlayer(ctx context.Context, leaderboardID, playerID uuid.UUID) error
}

// The accessors must keep satisfying the interfaces; this fails to compile
// if one drifts.
var (
	_ PlayerRepository            = (*accessor.PlayerAccessor)(nil)
	_ GameRepository              = (*accessor.GameAccessor)(nil)
	_ LeaderboardRepository       = (*accessor.LeaderboardAccessor)(nil)
	_ LeaderboardPlayerRepository = (*accessor.LeaderboardPlayerAccessor)(nil)
)

// Repositories groups one repository per model. Every repository in a
// Repositories value shares the same database handle: inside UnitOfWork.Do,
// that handle is the transaction.
type Repositories struct {
	Players            PlayerRepository
	Games              GameRepository
	Leaderboards       LeaderboardRepository
	LeaderboardPlayers LeaderboardPlayerRepository
}
