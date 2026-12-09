package domain

import "gorm.io/gorm"

type Player struct {
	Base
	Name         string         `gorm:"not null;uniqueIndex"`
	PasswordHash string         `gorm:"not null" json:"-"`
	DeletedAt    gorm.DeletedAt `gorm:"index"`
}
