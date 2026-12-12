package service

import (
	"gamenight/internal/models/domain"
	"gamenight/internal/models/dto"
)

func toPlayerResponse(p *domain.Player) *dto.PlayerResponse {
	return &dto.PlayerResponse{ID: p.ID, Name: p.Name, CreatedAt: p.CreatedAt, UpdatedAt: p.UpdatedAt}
}

func toGameResponse(g *domain.Game) *dto.GameResponse {
	return &dto.GameResponse{ID: g.ID, Name: g.Name, CreatedAt: g.CreatedAt, UpdatedAt: g.UpdatedAt}
}

func toLeaderboardResponse(l *domain.Leaderboard) *dto.LeaderboardResponse {
	return &dto.LeaderboardResponse{ID: l.ID, GameID: l.GameID, Name: l.Name, CreatedAt: l.CreatedAt, UpdatedAt: l.UpdatedAt}
}

func toLeaderboardPlayerResponse(e *domain.LeaderboardPlayer) *dto.LeaderboardPlayerResponse {
	return &dto.LeaderboardPlayerResponse{
		LeaderboardID: e.LeaderboardID,
		PlayerID:      e.PlayerID,
		Score:         e.Score,
		CreatedAt:     e.CreatedAt,
		UpdatedAt:     e.UpdatedAt,
	}
}

// mapAll converts every item with convert, for list responses.
func mapAll[T, R any](items []T, convert func(*T) *R) []R {
	out := make([]R, len(items))
	for i := range items {
		out[i] = *convert(&items[i])
	}
	return out
}
