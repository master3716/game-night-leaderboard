// Command server runs the game night leaderboard API.
//
// Configuration comes from environment variables:
//
//	DATABASE_URL  Postgres connection string (required), e.g.
//	              postgres://user:pass@localhost:5432/gamenight?sslmode=disable
//	JWT_SECRET    secret for signing tokens, at least 32 bytes (required)
//	JWT_TTL       how long a login token stays valid (default 24h)
//	ADDR          address to listen on (default :8080)
//
// The OpenAPI docs are served at /docs.
package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"gamenight/internal/auth"
	"gamenight/internal/models/domain"
	"gamenight/internal/router"
	"gamenight/internal/service"
	"gamenight/internal/uow"

	"github.com/danielgtaylor/huma/v2"
	"github.com/danielgtaylor/huma/v2/adapters/humago"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func main() {
	if err := run(); err != nil {
		slog.Error("server stopped", "error", err)
		os.Exit(1)
	}
}

func run() error {
	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		return errors.New("DATABASE_URL is not set")
	}
	jwtTTL, err := durationEnv("JWT_TTL", 24*time.Hour)
	if err != nil {
		return err
	}
	tokens, err := auth.NewTokenManager([]byte(os.Getenv("JWT_SECRET")), jwtTTL)
	if err != nil {
		return fmt.Errorf("JWT_SECRET: %w", err)
	}
	addr := os.Getenv("ADDR")
	if addr == "" {
		addr = ":8080"
	}

	// TranslateError makes GORM return gorm.ErrDuplicatedKey and
	// gorm.ErrForeignKeyViolated, which the services rely on.
	db, err := gorm.Open(postgres.Open(databaseURL), &gorm.Config{TranslateError: true})
	if err != nil {
		return fmt.Errorf("connect to database: %w", err)
	}
	if err := db.AutoMigrate(&domain.Player{}, &domain.Game{}, &domain.Leaderboard{}, &domain.LeaderboardPlayer{}); err != nil {
		return fmt.Errorf("migrate database: %w", err)
	}

	unitOfWork := uow.New(db)
	services := router.Services{
		Auth:               service.NewAuthService(unitOfWork, tokens),
		Players:            service.NewPlayerService(unitOfWork),
		Games:              service.NewGameService(unitOfWork),
		Leaderboards:       service.NewLeaderboardService(unitOfWork),
		LeaderboardPlayers: service.NewLeaderboardPlayerService(unitOfWork),
	}

	mux := http.NewServeMux()
	api := humago.New(mux, huma.DefaultConfig("Game Night Leaderboard API", "1.0.0"))
	router.Register(api, services, tokens)

	server := &http.Server{
		Addr:              addr,
		Handler:           mux,
		ReadHeaderTimeout: 10 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	serverErr := make(chan error, 1)
	go func() {
		slog.Info("listening", "addr", addr)
		serverErr <- server.ListenAndServe()
	}()

	select {
	case err := <-serverErr:
		return err
	case <-ctx.Done():
	}

	slog.Info("shutting down")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	return server.Shutdown(shutdownCtx)
}

func durationEnv(name string, fallback time.Duration) (time.Duration, error) {
	value := os.Getenv(name)
	if value == "" {
		return fallback, nil
	}
	d, err := time.ParseDuration(value)
	if err != nil {
		return 0, fmt.Errorf("%s: %w", name, err)
	}
	return d, nil
}
