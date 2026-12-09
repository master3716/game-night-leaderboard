package domain

import "github.com/google/uuid"

type Leaderboard struct {
	Base
	GameID uuid.UUID `gorm:"type:uuid;not null;uniqueIndex:idx_game_leaderboard_name"`
	Game   Game      `gorm:"constraint:OnDelete:CASCADE"`
	Name   string    `gorm:"not null;uniqueIndex:idx_game_leaderboard_name"`
}
