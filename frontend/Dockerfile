# Build stage: compile the app to static files.
FROM docker.io/library/node:22-slim AS build
WORKDIR /src

# Install dependencies first so they are cached until the lockfile changes.
COPY package.json package-lock.json ./
RUN npm ci --no-fund --no-audit

COPY . .
RUN npm run build

# Run stage: nginx serves the files and forwards /api to the backend.
# The unprivileged image runs as a non-root user and listens on 8080.
FROM docker.io/nginxinc/nginx-unprivileged:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist /usr/share/nginx/html
EXPOSE 8080
