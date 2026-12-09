package domain

type Game struct {
	Base
	Name string `gorm:"not null;uniqueIndex"`
}
