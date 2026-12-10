# All-in-one image: the Go API also serves the built frontend, so the whole
# app runs as a single service (used for the Render deployment).
# Local development still uses compose.yaml, with separate containers.

# Build the frontend.
FROM docker.io/library/node:22-slim AS frontend
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY frontend/ ./
RUN npm run build

# Build the API.
FROM docker.io/library/golang:1.26 AS backend
WORKDIR /src
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/server ./cmd/server

# Run: a minimal image with no shell, as a non-root user.
FROM gcr.io/distroless/static-debian12:nonroot
LABEL org.opencontainers.image.source=https://github.com/master3716/game-night-leaderboard
COPY --from=backend /out/server /server
COPY --from=frontend /src/dist /app
ENV STATIC_DIR=/app
EXPOSE 8080
ENTRYPOINT ["/server"]
