package dto

import (
	"time"

	"github.com/google/uuid"
)

type GameResponse struct {
	ID        uuid.UUID `json:"id" format:"uuid"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type CreateGameRequest struct {
	Name string `json:"name" minLength:"1" maxLength:"100" example:"Catan"`
}

type CreateGameInput struct {
	Body CreateGameRequest
}

type GetGameInput struct {
	IDPath
}

type ListGamesInput struct {
	Pagination
}

// UpdateGameRequest is a partial update: fields left out are not changed.
type UpdateGameRequest struct {
	Name *string `json:"name,omitempty" minLength:"1" maxLength:"100"`
}

type UpdateGameInput struct {
	IDPath
	Body UpdateGameRequest
}

type DeleteGameInput struct {
	IDPath
}

type GameOutput struct {
	Body GameResponse
}

type GameList struct {
	Items []GameResponse `json:"items"`
	ListMeta
}

type GameListOutput struct {
	Body GameList
}
