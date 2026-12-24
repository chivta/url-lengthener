# URL Lengthener

Fully vibe coded URL lengthener project built as a learning project covering Go, React, Kubernetes, and Claude AI.

## Stack

| Layer | Tech |
|-------|------|
| API | Go, Gin, pgx/v5, golang-migrate |
| Frontend | React, Vite, TypeScript |
| Infra | k3s homelab, Flux, SOPS, Postgres, Redis |
| CI/CD | GitHub Actions, GHCR |

## Features

- Lengthen URLs with an auto-generated or custom slug
- Redirects with click counting in Postgres

## TODO

- QR-code generation
- Stripe integration with additional features like:
  - Even longer urls
  - Scary-looking urls
  - Urls with lot's of query parameters to be even longer
  - Freaky qr-codes

## Quick start

```bash
docker-compose up -d
```

Starts api, frontend with hot reload in dev mode

- API: http://localhost:8080
- Frontend: http://localhost:5173

## Environment variables

| Variable | Required | Default | Notes |
|---|---|---|---|
| `ALLOWED_ORIGINS` | auto | set by compose | Set in docker compose for dev |
| `DATABASE_URL` | auto | set by compose | Set in docker compose for dev |
| `REDIS_URL` | auto | set by compose | Set in docker compose for dev |
| `OIDC_ISSUER` | yes | `https://auth.chivtar.dev/application/o/url-lengthener/` in compose | Authentik issuer the API verifies bearer JWTs against |
| `OIDC_AUDIENCE` | yes | `url-lengthener` in compose | Authentik client id, must be in the token `aud` |
| `PORT` | auto | set by compose | Set in docker compose for dev |
| `ENVIRONMENT` | auto | set by compose | `production` enables Gin release mode |
| `LOG_LEVEL` | auto | set by compose | Set in docker compose for dev |

## Deploy

CD pushes images to GHCR and pins their tags in `k8s/kustomization.yaml`; Flux in the homelab k3s cluster applies `k8s/`. Secrets are SOPS-encrypted in `k8s/secrets.enc.yaml`, no GitHub secrets needed.

## Monorepo layout

```
api/        Go service
frontend/   React + Vite app
k8s/        Kubernetes manifests (Flux target)
.github/    CI (test/lint) + CD (build & push images, pin tags in manifests)
```
