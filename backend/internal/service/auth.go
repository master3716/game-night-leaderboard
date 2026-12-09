package service

import (
	"context"
	"errors"

	"gamenight/internal/models/domain"
	"gamenight/internal/models/dto"
	"gamenight/internal/uow"

	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

// TokenIssuer creates an access token for a player. auth.TokenManager
// implements it.
type TokenIssuer interface {
	Issue(playerID uuid.UUID) (string, error)
}

type AuthService struct {
	uow    uow.UnitOfWork
	tokens TokenIssuer
}

func NewAuthService(u uow.UnitOfWork, tokens TokenIssuer) *AuthService {
	return &AuthService{uow: u, tokens: tokens}
}

// Register creates a player. It returns ErrAlreadyExists if the name is taken.
func (s *AuthService) Register(ctx context.Context, req dto.Credentials) (dto.PlayerResponse, error) {
	hash, err := hashPassword(req.Password)
	if err != nil {
		return dto.PlayerResponse{}, err
	}
	player, err := s.uow.Repos().Players.CreatePlayer(ctx, domain.Player{Name: req.Name, PasswordHash: hash})
	if err != nil {
		return dto.PlayerResponse{}, translate(err, "player")
	}
	return toPlayerResponse(player), nil
}

// Login checks the credentials and returns a token. A wrong name and a wrong
// password both return ErrInvalidCredentials, so callers can't tell which
// names exist.
func (s *AuthService) Login(ctx context.Context, req dto.Credentials) (dto.LoginResponse, error) {
	player, err := s.uow.Repos().Players.GetPlayerByName(ctx, req.Name)
	if errors.Is(err, gorm.ErrRecordNotFound) {
		_ = bcrypt.CompareHashAndPassword(dummyHash(), []byte(req.Password))
		return dto.LoginResponse{}, ErrInvalidCredentials
	}
	if err != nil {
		return dto.LoginResponse{}, err
	}
	if bcrypt.CompareHashAndPassword([]byte(player.PasswordHash), []byte(req.Password)) != nil {
		return dto.LoginResponse{}, ErrInvalidCredentials
	}
	token, err := s.tokens.Issue(player.ID)
	if err != nil {
		return dto.LoginResponse{}, err
	}
	return dto.LoginResponse{Token: token, Player: toPlayerResponse(player)}, nil
}
