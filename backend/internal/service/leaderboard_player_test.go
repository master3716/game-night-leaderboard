package service

import (
	"context"
	"errors"
	"math"
	"testing"

	"gamenight/internal/models/domain"
	"gamenight/internal/uow"

	"github.com/google/uuid"
)

// fakeEntries is an in-memory LeaderboardPlayerRepository holding just enough
// behaviour for the stats method.
type fakeEntries struct {
	uow.LeaderboardPlayerRepository // unimplemented methods panic if called
	byBoard                         map[uuid.UUID][]domain.LeaderboardPlayer
}

func (f *fakeEntries) GetLeaderboardPlayers(_ context.Context, leaderboardID uuid.UUID) ([]domain.LeaderboardPlayer, error) {
	return f.byBoard[leaderboardID], nil
}

func TestGetPlayerStats(t *testing.T) {
	board, ana, ben, cy, outsider := uuid.New(), uuid.New(), uuid.New(), uuid.New(), uuid.New()
	entries := func(scores map[uuid.UUID]int) *fakeEntries {
		var list []domain.LeaderboardPlayer
		for id, score := range scores {
			list = append(list, domain.LeaderboardPlayer{LeaderboardID: board, PlayerID: id, Score: score})
		}
		return &fakeEntries{byBoard: map[uuid.UUID][]domain.LeaderboardPlayer{board: list}}
	}

	tests := []struct {
		name    string
		repo    *fakeEntries
		player  uuid.UUID
		want    float64
		wantErr error
	}{
		{"share of all wins", entries(map[uuid.UUID]int{ana: 6, ben: 3, cy: 1}), ana, 60, nil},
		{"no wins yet", entries(map[uuid.UUID]int{ana: 0, ben: 4}), ana, 0, nil},
		{"nobody has points", entries(map[uuid.UUID]int{ana: 0, ben: 0}), ana, 0, nil},
		{"negative score", entries(map[uuid.UUID]int{ana: -2, ben: 4}), ana, 0, nil},
		{"won every game", entries(map[uuid.UUID]int{ana: 5, ben: 0}), ana, 100, nil},
		{"player not on the leaderboard", entries(map[uuid.UUID]int{ana: 1}), outsider, 0, ErrNotFound},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			svc := NewLeaderboardPlayerService(fakeUnitOfWork{repos: uow.Repositories{LeaderboardPlayers: tt.repo}})
			got, err := svc.GetPlayerStats(context.Background(), board, tt.player)
			if !errors.Is(err, tt.wantErr) {
				t.Fatalf("error = %v, want %v", err, tt.wantErr)
			}
			if math.Abs(got-tt.want) > 1e-9 {
				t.Fatalf("win rate = %v, want %v", got, tt.want)
			}
		})
	}
}
