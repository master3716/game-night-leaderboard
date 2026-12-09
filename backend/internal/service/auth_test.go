package service

import (
	"context"
	"errors"
	"testing"

	"gamenight/internal/models/domain"
	"gamenight/internal/models/dto"
	"gamenight/internal/uow"

	"github.com/google/uuid"
)

// fakePlayers is an in-memory PlayerRepository holding just enough behaviour
// for the auth service.
type fakePlayers struct {
	uow.PlayerRepository // unimplemented methods panic if called
	created              []domain.Player
}

func (f *fakePlayers) CreatePlayer(_ context.Context, p domain.Player) (*domain.Player, error) {
	p.ID = uuid.New()
	f.created = append(f.created, p)
	return &p, nil
}

type fakeUnitOfWork struct{ repos uow.Repositories }

func (f fakeUnitOfWork) Repos() uow.Repositories { return f.repos }
func (f fakeUnitOfWork) Do(_ context.Context, fn func(uow.Repositories) error) error {
	return fn(f.repos)
}

func newTestAuth(inviteCode string) (*AuthService, *fakePlayers) {
	players := &fakePlayers{}
	return NewAuthService(fakeUnitOfWork{uow.Repositories{Players: players}}, nil, inviteCode), players
}

func registerRequest(inviteCode string) dto.RegisterRequest {
	return dto.RegisterRequest{
		Credentials: dto.Credentials{Name: "alice", Password: "correct horse"},
		InviteCode:  inviteCode,
	}
}

func TestRegisterInviteCode(t *testing.T) {
	tests := []struct {
		name       string
		serverCode string
		givenCode  string
		wantErr    error
	}{
		{"no code configured, none given", "", "", nil},
		{"no code configured, one given anyway", "", "whatever", nil},
		{"right code", "game-night-42", "game-night-42", nil},
		{"wrong code", "game-night-42", "game-night-43", ErrInvalidInviteCode},
		{"missing code", "game-night-42", "", ErrInvalidInviteCode},
		{"prefix of the code", "game-night-42", "game-night", ErrInvalidInviteCode},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			auth, players := newTestAuth(tt.serverCode)
			player, err := auth.Register(context.Background(), registerRequest(tt.givenCode))
			if !errors.Is(err, tt.wantErr) {
				t.Fatalf("Register() error = %v, want %v", err, tt.wantErr)
			}
			if tt.wantErr != nil {
				if len(players.created) != 0 {
					t.Fatalf("player was created despite error %v", err)
				}
				return
			}
			if player.Name != "alice" || len(players.created) != 1 {
				t.Fatalf("player not created: got %+v, %d stored", player, len(players.created))
			}
			if players.created[0].PasswordHash == "correct horse" {
				t.Fatal("password stored in plain text")
			}
		})
	}
}
