package router

import (
	"context"
	"net/http"

	"gamenight/internal/models/dto"
	"gamenight/internal/service"

	"github.com/danielgtaylor/huma/v2"
)

const authPath = "/auth"

func registerAuthRoutes(api huma.API, s *service.AuthService) {
	huma.Register(api, huma.Operation{
		OperationID:   "register",
		Method:        http.MethodPost,
		Path:          authPath + "/register",
		Summary:       "Register a new player",
		Tags:          []string{"Auth"},
		DefaultStatus: http.StatusCreated,
	}, func(ctx context.Context, in *dto.RegisterInput) (*dto.RegisterOutput, error) {
		player, err := s.Register(ctx, in.Body)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.RegisterOutput{Body: player}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "login",
		Method:      http.MethodPost,
		Path:        authPath + "/login",
		Summary:     "Log in and get an access token",
		Tags:        []string{"Auth"},
	}, func(ctx context.Context, in *dto.LoginInput) (*dto.LoginOutput, error) {
		login, err := s.Login(ctx, in.Body)
		if err != nil {
			return nil, httpError(ctx, err)
		}
		return &dto.LoginOutput{Body: login}, nil
	})
}
