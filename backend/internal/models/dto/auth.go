package dto

// Credentials is the body of both register and login.
type Credentials struct {
	Name     string `json:"name" minLength:"3" maxLength:"32" example:"alice" doc:"Player name"`
	Password string `json:"password" minLength:"8" maxLength:"72" doc:"Plain-text password; at most 72 bytes because of bcrypt"`
}

type RegisterInput struct {
	Body Credentials
}

type RegisterOutput struct {
	Body PlayerResponse
}

type LoginInput struct {
	Body Credentials
}

type LoginResponse struct {
	Token  string         `json:"token" doc:"Access token to send as 'Authorization: Bearer <token>'"`
	Player PlayerResponse `json:"player"`
}

type LoginOutput struct {
	Body LoginResponse
}
