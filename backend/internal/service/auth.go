package service

import (
	"context"
	"crypto/sha256"
	"crypto/subtle"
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
	uow        uow.UnitOfWork
	tokens     TokenIssuer
	inviteCode string
}

// NewAuthService returns an AuthService. If inviteCode is not empty, Register
// only accepts requests that include it.
func NewAuthService(u uow.UnitOfWork, tokens TokenIssuer, inviteCode string) *AuthService {
	return &AuthService{uow: u, tokens: tokens, inviteCode: inviteCode}
}

// Register creates a player. It returns ErrInvalidInviteCode if an invite
// code is required and req doesn't have the right one, and ErrAlreadyExists
// if the name is taken.
func (s *AuthService) Register(ctx context.Context, req dto.RegisterRequest) (dto.PlayerResponse, error) {
	if s.inviteCode != "" && !sameSecret(req.InviteCode, s.inviteCode) {
		return dto.PlayerResponse{}, ErrInvalidInviteCode
	}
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

// sameSecret compares two secrets in constant time. Hashing first makes the
// comparison take the same time whatever the lengths, so a guess reveals
// nothing about the real code.
func sameSecret(given, want string) bool {
	a := sha256.Sum256([]byte(given))
	b := sha256.Sum256([]byte(want))
	return subtle.ConstantTimeCompare(a[:], b[:]) == 1
}
