package dto

// Credentials is the body of both register and login.
type Credentials struct {
	Name     string `json:"name" minLength:"3" maxLength:"32" example:"alice" doc:"Player name"`
	Password string `json:"password" minLength:"8" maxLength:"72" doc:"Plain-text password; at most 72 bytes because of bcrypt"`
}

// RegisterRequest is the body of register: credentials plus the invite code,
// which is required only when the server is configured with one.
type RegisterRequest struct {
	Credentials
	InviteCode string `json:"invite_code,omitempty" maxLength:"200" doc:"Invite code, if the server requires one"`
}

type RegisterInput struct {
	Body RegisterRequest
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
