package dto

import (
	"time"

	"github.com/google/uuid"
)

// PlayerResponse is a player as returned by the API. It never includes the password hash.
type PlayerResponse struct {
	ID        uuid.UUID `json:"id" format:"uuid"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// Players are created through RegisterInput (see auth.go), so there is no CreatePlayerInput.

type GetPlayerInput struct {
	IDPath
}

type ListPlayersInput struct {
	Pagination
}

// UpdatePlayerRequest is a partial update: fields left out are not changed.
type UpdatePlayerRequest struct {
	Name     *string `json:"name,omitempty" minLength:"3" maxLength:"32"`
	Password *string `json:"password,omitempty" minLength:"8" maxLength:"72"`
}

type UpdatePlayerInput struct {
	IDPath
	Body UpdatePlayerRequest
}

type DeletePlayerInput struct {
	IDPath
}

type PlayerOutput struct {
	Body PlayerResponse
}

type PlayerList struct {
	Items []PlayerResponse `json:"items"`
	ListMeta
}

type PlayerListOutput struct {
	Body PlayerList
}
