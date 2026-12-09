package domain

import (
	"time"

	"github.com/google/uuid"
)

type LeaderboardPlayer struct {
	LeaderboardID uuid.UUID   `gorm:"type:uuid;primaryKey"`
	Leaderboard   Leaderboard `gorm:"constraint:OnDelete:CASCADE"`
	PlayerID      uuid.UUID   `gorm:"type:uuid;primaryKey;index"`
	Player        Player      `gorm:"constraint:OnDelete:RESTRICT"`
	Score         int         `gorm:"not null;default:0"`
	CreatedAt     time.Time
	UpdatedAt     time.Time
}
