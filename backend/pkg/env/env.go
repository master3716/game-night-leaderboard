// Package env loads the server's configuration from environment variables.
package env

import (
	"fmt"
	"time"

	caarlos0env "github.com/caarlos0/env/v11"
)

// Config is the server's configuration. Each field is read from the
// environment variable named in its tag.
type Config struct {
	// DatabaseURL is the Postgres connection string, e.g.
	// postgres://user:pass@localhost:5432/gamenight?sslmode=disable
	DatabaseURL string `env:"DATABASE_URL,required,notEmpty"`

	// JWTSecret signs login tokens. It must be at least 32 bytes.
	JWTSecret string `env:"JWT_SECRET,required,notEmpty"`

	// JWTTTL is how long a login token stays valid, e.g. 24h or 30m.
	JWTTTL time.Duration `env:"JWT_TTL" envDefault:"24h"`

	// Addr is the address the HTTP server listens on.
	Addr string `env:"ADDR" envDefault:":8080"`

	// InviteCode, if set, must be given to register an account, so only
	// people you share it with can sign up. Empty means anyone can register.
	InviteCode string `env:"INVITE_CODE"`

	// StaticDir, if set, is a folder holding the built frontend. The server
	// then serves the app at / and the API under /api, so a single service
	// runs everything. Empty serves only the API, at /.
	StaticDir string `env:"STATIC_DIR"`
}

// Load reads the configuration from the environment. It returns an error
// naming every variable that is missing or invalid.
func Load() (Config, error) {
	cfg, err := caarlos0env.ParseAs[Config]()
	if err != nil {
		return Config{}, fmt.Errorf("load config: %w", err)
	}
	return cfg, nil
}
