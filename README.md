# URL Lengthener

Fully vibe coded URL lengthener project built as a learning project covering Go, React, Cloudflare Workers, AWS/EKS, Terraform, and Claude AI.

## Stack

| Layer | Tech |
|-------|------|
| API | Go, Gin, pgx/v5, golang-migrate |
| Frontend | React, Vite, TypeScript |
| Edge | Cloudflare Worker, KV, Durable Objects |
| Infra | Terraform, EKS, RDS, ElastiCache, ECR |
| CI/CD | GitHub Actions |

## Features

- Lengthen URLs with an auto-generated or custom slug
- Edge redirects via Cloudflare Worker with KV caching
- Click counting via Cloudflare Durable Objects, flushed to Postgres every 60s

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
- Worker (local): `cd worker && npx wrangler dev`

## Environment variables

| Variable | Required | Default | Notes |
|---|---|---|---|
| `ALLOWED_ORIGINS` | auto | set by compose | Set in docker compose for dev |
| `DATABASE_URL` | auto | set by compose | Set in docker compose for dev |
| `REDIS_URL` | auto | set by compose | Set in docker compose for dev |
| `OIDC_ISSUER` | yes | `https://auth.chivtar.dev` in compose | Zitadel issuer the API verifies bearer JWTs against |
| `OIDC_AUDIENCE` | yes | `$ZITADEL_PROJECT_ID` in compose | Zitadel project id, must be in the token `aud` |
| `PORT` | auto | set by compose | Set in docker compose for dev |
| `ENVIRONMENT` | auto | set by compose | `production` enables Gin release mode |
| `LOG_LEVEL` | auto | set by compose | Set in docker compose for dev |

## GitHub Actions secrets

CI/CD workflows (`.github/workflows/`) require the following repository secrets to be configured (Settings → Secrets and variables → Actions):

| Secret | Used by | Notes |
|---|---|---|
| `AWS_ROLE_ARN` | CD, Infra | IAM role assumed via OIDC for ECR push, manifest commits, Terraform apply, and EKS access — no static AWS credentials |
| `VITE_API_BASE_URL_PROD` | CD (after CI succeeds on `main`) | Baked into the frontend build deployed to the `prod` workspace |
| `TF_VAR_db_password` | Infra | RDS password, passed to `terraform apply` as the `db_password` Terraform variable |

## Monorepo layout

```
api/        Go service
frontend/   React + Vite app
worker/     Cloudflare Worker
infra/      Terraform (EKS, RDS, ElastiCache, ECR)
k8s/        Kubernetes manifests (GitOps target)
.github/    CI (test/lint) + CD (build & push images, update manifests) + Infra (terraform apply, k8s deploy)
```
