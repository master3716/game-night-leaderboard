// Command server runs the game night leaderboard API.
//
// Configuration comes from environment variables (see pkg/env):
//
//	DATABASE_URL  Postgres connection string (required), e.g.
//	              postgres://user:pass@localhost:5432/gamenight?sslmode=disable
//	JWT_SECRET    secret for signing tokens, at least 32 bytes (required)
//	JWT_TTL       how long a login token stays valid (default 24h)
//	ADDR          address to listen on (default :8080)
//	INVITE_CODE   code required to register; empty lets anyone register
//	STATIC_DIR    folder with the built frontend; if set, the app is served
//	              at / and the API moves under /api
//
// The OpenAPI docs are served at /docs (/api/docs with STATIC_DIR).
package main

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"gamenight/internal/models/domain"
	"gamenight/internal/router"
	"gamenight/internal/service"
	"gamenight/internal/uow"
	"gamenight/pkg/auth"
	"gamenight/pkg/env"
	"gamenight/pkg/spa"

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
	cfg, err := env.Load()
	if err != nil {
		return err
	}
	tokens, err := auth.NewTokenManager([]byte(cfg.JWTSecret), cfg.JWTTTL)
	if err != nil {
		return fmt.Errorf("JWT_SECRET: %w", err)
	}

	// TranslateError makes GORM return gorm.ErrDuplicatedKey and
	// gorm.ErrForeignKeyViolated, which the services rely on.
	db, err := gorm.Open(postgres.Open(cfg.DatabaseURL), &gorm.Config{TranslateError: true})
	if err != nil {
		return fmt.Errorf("connect to database: %w", err)
	}
	if err := db.AutoMigrate(&domain.Player{}, &domain.Game{}, &domain.Leaderboard{}, &domain.LeaderboardPlayer{}); err != nil {
		return fmt.Errorf("migrate database: %w", err)
	}

	unitOfWork := uow.New(db)
	services := router.Services{
		Auth:               service.NewAuthService(unitOfWork, tokens, cfg.InviteCode),
		Players:            service.NewPlayerService(unitOfWork),
		Games:              service.NewGameService(unitOfWork),
		Leaderboards:       service.NewLeaderboardService(unitOfWork),
		LeaderboardPlayers: service.NewLeaderboardPlayerService(unitOfWork),
	}

	mux := http.NewServeMux()
	config := huma.DefaultConfig("Game Night Leaderboard API", "1.0.0")
	var handler http.Handler = mux
	if cfg.StaticDir != "" {
		// The API lives under /api, so the docs page must load the spec from there.
		config.Servers = []*huma.Server{{URL: "/api"}}
		root := http.NewServeMux()
		root.Handle("/api/", http.StripPrefix("/api", mux))
		root.Handle("/", spa.Handler(cfg.StaticDir))
		handler = root
	}
	api := humago.New(mux, config)
	router.Register(api, services, tokens)

	server := &http.Server{
		Addr:              cfg.Addr,
		Handler:           handler,
		ReadHeaderTimeout: 10 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	serverErr := make(chan error, 1)
	go func() {
		slog.Info("listening", "addr", cfg.Addr)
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
