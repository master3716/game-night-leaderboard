package service

import (
	"errors"
	"fmt"

	"gorm.io/gorm"
)

// Errors returned by the services. Check them with errors.Is; the returned
// error's message names the resource, e.g. "player not found".
var (
	ErrNotFound           = errors.New("not found")
	ErrAlreadyExists      = errors.New("already exists")
	ErrInvalidReference   = errors.New("does not exist")
	ErrInvalidInput       = errors.New("invalid input")
	ErrInvalidCredentials = errors.New("invalid name or password")
	ErrInvalidInviteCode  = errors.New("invalid invite code")
)

// translate turns a GORM error about resource into a service error. Errors it
// does not recognise are returned unchanged.
func translate(err error, resource string) error {
	switch {
	case err == nil:
		return nil
	case errors.Is(err, gorm.ErrRecordNotFound):
		return fmt.Errorf("%s %w", resource, ErrNotFound)
	case errors.Is(err, gorm.ErrDuplicatedKey):
		return fmt.Errorf("%s %w", resource, ErrAlreadyExists)
	case errors.Is(err, gorm.ErrForeignKeyViolated):
		return fmt.Errorf("referenced %s %w", resource, ErrInvalidReference)
	default:
		return err
	}
}

func isForeignKeyError(err error) bool {
	return errors.Is(err, gorm.ErrForeignKeyViolated)
}
