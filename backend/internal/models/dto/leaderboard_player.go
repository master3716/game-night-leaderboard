package dto

import (
	"time"

	"github.com/google/uuid"
)

// Entries live under /leaderboards/{leaderboard_id}/players/{player_id},
// because a leaderboard ID and a player ID together identify one entry.

type LeaderboardPlayerResponse struct {
	LeaderboardID uuid.UUID `json:"leaderboard_id" format:"uuid"`
	PlayerID      uuid.UUID `json:"player_id" format:"uuid"`
	Score         int       `json:"score"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type LeaderboardPath struct {
	LeaderboardID uuid.UUID `path:"leaderboard_id" format:"uuid"`
}

type LeaderboardPlayerPath struct {
	LeaderboardPath
	PlayerID uuid.UUID `path:"player_id" format:"uuid"`
}

type CreateLeaderboardPlayerRequest struct {
	PlayerID uuid.UUID `json:"player_id" format:"uuid"`
	Score    int       `json:"score,omitempty" default:"0"`
}

type CreateLeaderboardPlayerInput struct {
	LeaderboardPath
	Body CreateLeaderboardPlayerRequest
}

type GetLeaderboardPlayerInput struct {
	LeaderboardPlayerPath
}

// ListLeaderboardPlayersInput lists one leaderboard's entries, highest score first.
type ListLeaderboardPlayersInput struct {
	LeaderboardPath
	Pagination
}

type UpdateLeaderboardPlayerRequest struct {
	Score int `json:"score"`
}

type UpdateLeaderboardPlayerInput struct {
	LeaderboardPlayerPath
	Body UpdateLeaderboardPlayerRequest
}

type DeleteLeaderboardPlayerInput struct {
	LeaderboardPlayerPath
}

type LeaderboardPlayerOutput struct {
	Body LeaderboardPlayerResponse
}

type LeaderboardPlayerList struct {
	Items []LeaderboardPlayerResponse `json:"items"`
	ListMeta
}

type LeaderboardPlayerListOutput struct {
	Body LeaderboardPlayerList
}
