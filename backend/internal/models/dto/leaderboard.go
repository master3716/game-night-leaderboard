package dto

import (
	"time"

	"github.com/google/uuid"
)

type LeaderboardResponse struct {
	ID        uuid.UUID `json:"id" format:"uuid"`
	GameID    uuid.UUID `json:"game_id" format:"uuid"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type CreateLeaderboardRequest struct {
	GameID uuid.UUID `json:"game_id" format:"uuid"`
	Name   string    `json:"name" minLength:"1" maxLength:"100" example:"Season 1"`
}

type CreateLeaderboardInput struct {
	Body CreateLeaderboardRequest
}

type GetLeaderboardInput struct {
	IDPath
}

type ListLeaderboardsInput struct {
	Pagination
	GameID uuid.UUID `query:"game_id" format:"uuid" doc:"Only return leaderboards for this game"`
}

// UpdateLeaderboardRequest is a partial update: fields left out are not changed.
// GameID cannot be changed; create a new leaderboard instead.
type UpdateLeaderboardRequest struct {
	Name *string `json:"name,omitempty" minLength:"1" maxLength:"100"`
}

type UpdateLeaderboardInput struct {
	IDPath
	Body UpdateLeaderboardRequest
}

type DeleteLeaderboardInput struct {
	IDPath
}

type LeaderboardOutput struct {
	Body LeaderboardResponse
}

type LeaderboardList struct {
	Items []LeaderboardResponse `json:"items"`
	ListMeta
}

type LeaderboardListOutput struct {
	Body LeaderboardList
}
