# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# URL lengthener

Learning project covering Go, React+Vite, Cloudflare Workers, AWS/EKS, Terraform, and Claude AI.

## Monorepo layout

```
api/          Go service (gin, pgx/v5, golang-migrate)
frontend/     React + Vite + TypeScript
worker/worker/ Cloudflare Worker (TypeScript, KV, Durable Objects, R2) — package root is worker/worker, not worker/
infra/        Terraform (EKS, RDS, ElastiCache, ECR, S3, traefik, cert-manager)
k8s/          Kubernetes manifests, kustomize-based — GitOps target, updated by CD pipeline
.github/      CI (test/lint), CD (build images, update k8s manifests), Infra (terraform apply + kubectl apply -k)
```

## Quick start

```bash
cp .env.example .env          # fill in Cloudflare values; api/frontend/db vars are set in docker-compose.yaml
make dev                      # docker-compose up: postgres + redis + api (air) + frontend (vite)
```

Per `docker-compose.yaml`, the dev API listens on **8084** (not 8080) and postgres on **5433** (not 5432) — `PORT`/`PGPORT` are overridden from their defaults for local dev. The README and some inline docs say 8080/5432; trust `docker-compose.yaml` over prose.

- API: http://localhost:8084
- Frontend: http://localhost:5173 (Vite proxies `/api` to `http://api:<PORT>`, the compose service name — only resolves when running through `docker-compose`, not a bare `vite` process on the host)
- Worker (local): `cd worker/worker && npx wrangler dev` (default port 8787)

## Key architectural decisions

**Slug format** — up to 8192 bytes (8KB, the "lengthener" bit), `[0-9A-Za-z\-_.~]`, `crypto/rand` (`api/internal/service/slug.go`). Custom slug if provided, otherwise randomly generated. Auto-retry once on conflict when no custom slug given. Identity/lookup is keyed on `sha256(slug)` (stored as `slug_hash`, unique-indexed) rather than the raw string — Postgres btree index entries cap at ~2.7KB and the planned Cloudflare KV edge cache caps keys at 512 bytes, so a fixed-size digest is the only thing that can be indexed/keyed regardless of slug length.

**Click counting** — Cloudflare Durable Object (`worker/worker/src/clickCounter.ts`) is the hot counter (per-slug). Its alarm flushes to `POST {API_BASE_URL}/internal/clicks/flush` every 60s. **That endpoint does not exist on the Go API yet** (`api/internal/handler/router.go` has no `/internal/clicks/flush` route) — the flush call will 404 until it's added. The Go API does increment Postgres `click_count` directly and synchronously via the redirect path (`urlService.Resolve` → fire-and-forget goroutine), independent of the worker's counter.

**Redirect path** — Cloudflare Worker handles `GET /:slug` at the edge (`worker/worker/src/redirect.ts`): KV lookup (300s cacheTtl) → fallback to Go API `GET /api/v1/urls/:slug` → cache result for 1h. The Go API also has a `GET /:slug` fallback for non-Cloudflare environments (`urlHandler.RedirectURL` → `svc.Resolve`).

**QR codes** — partially implemented in the worker only (`worker/worker/src/qr.ts`, `GET /qr/:slug`), backed by an R2 bucket (`QR_BUCKET`) and `api.qrserver.com`. There is no API-side or frontend integration; README's TODO list still calls this out as outstanding, so treat it as a half-built edge feature, not a finished one.

**Redis** — `REDIS_URL` is a required env var and the API pings it on startup (`server.Run`), but nothing currently reads or writes through it. There's no cache-layer code yet despite the global style guide's caching conventions.

**Metrics** — the logging middleware skips `/health` and `/metrics` (`api/internal/handler/middleware.go`), but `/metrics` is not actually registered as a route in `router.go`. Only `/health` (204) currently exists.

**Migrations** — `golang-migrate` with `embed.FS`. Run automatically on `server.Run()` before the HTTP listener starts.

**Interfaces at consumer** — `URLRepository`, `ClickRepository`, `URLService` interfaces are defined in `api/internal/domain/interfaces.go` (consumed by the service/handler layers), not in the packages that implement them.

**Slug length selection** — `POST /api/v1/urls` accepts an optional `slug_length`, ignored when `custom_slug` is set. There's no fixed minimum: the floor is `len(originalURL)` — a lengthener can't hand back something shorter than what you put in (`urlService.Shorten` in `api/internal/service/url_service.go`). An omitted `slug_length` defaults to `max(DefaultSlugLength, len(originalURL))` (`DefaultSlugLength` = 1024); an explicit value below the floor returns `slug_length_too_short` (422) — "this is a lengthener, not a shortener." The ceiling is still the fixed `MaxSlugLength` = 8192 (a real Postgres/KV-key-size constraint, not a joke). The frontend slider (`frontend/src/components/SlugLengthSlider.tsx`) computes the same floor from the URL textbox's live length (`slugFloor` in `URLForm.tsx`), lets the native range input drag below it on purpose, then clamps and shows the same joke with the actual floor value before ever hitting the API. `frontend/src/components/MessengerFitList.tsx` shows, live, whether `PRODUCTION_BASE_URL.length + slugLength` (`frontend/src/constants/slug.ts`, `messengerLimits.ts`) would fit/split/get-rejected across ~20 platform+context combinations (post, comment, DM, status, etc.) for common messengers/social networks — note X and Mastodon posts are marked "unaffected" because those two specifically replace any link with their own fixed-length short link before counting characters (Threads deliberately does not, despite being a similar-looking platform, so it's marked `rejects` instead of `wrapped`).

**Management vs redirect** — `GET /api/v1/urls/:slug` calls `svc.Get()` (no click tracking). `GET /:slug` calls `svc.Resolve()` (fires async click record + increment).

**Auth** — Zitadel at `https://auth.chivtar.dev`. The SPA signs in with OIDC authorization code + PKCE (`frontend/src/lib/zitadelAuth.ts`, constants in `frontend/src/constants/auth.ts`), keeps tokens in localStorage, refreshes via the refresh token, and sends the access token as `Authorization: Bearer`. The API verifies it as a JWT with go-oidc (`authMiddleware` in `api/internal/handler/middleware.go`; issuer = `OIDC_ISSUER`, `aud` must contain `OIDC_AUDIENCE` = the Zitadel project id, which Zitadel adds when the scope `urn:zitadel:iam:org:project:id:<id>:aud` is requested; JWKS refetches are throttled to one per minute). The token's `sub` maps to a local `users` row (`subject` column, find-or-create in `userRepo.GetOrCreateBySubject`) and `user_id` lands in the gin context. `GET /api/v1/auth/me` and `POST /api/v1/urls` require it; `GET /api/v1/urls/:slug`, `DELETE /api/v1/urls/:slug`, and the `GET /:slug` redirect stay public — every `urls` row has a mandatory `user_id` FK (`migrations/000004_create_users.up.sql`). Login/register (`prompt=create`) are redirects to Zitadel returning to `/auth/callback` (`AuthCallbackPage`), which exchanges the code and goes back to `/`; logout is Zitadel `end_session` back to `/`. The frontend needs `VITE_ZITADEL_CLIENT_ID` and `VITE_ZITADEL_PROJECT_ID` (compose passes them from `ZITADEL_CLIENT_ID` / `ZITADEL_PROJECT_ID`).

**Auth-gated shortening + pending-request flow** — the frontend never lets an anonymous shorten request reach the API silently failing; `URLForm.tsx` checks `useAuth().user` before submitting, and if absent, stashes the in-flight `{url, custom_slug, slug_length}` in `sessionStorage` (`frontend/src/lib/pendingRequest.ts`) and opens `AuthModal.tsx` (Увійти / Зареєструватися buttons that redirect to Zitadel). A `user`-keyed effect in `URLForm` re-reads and replays that pending request the moment `AuthContext`'s `user` becomes non-null, then clears it — this is what makes the URL "survive" the full-page Zitadel round trip.

## Environment variables

| Variable | Required | Default | Notes |
|---|---|---|---|
| `DATABASE_URL` | yes | — | postgres DSN |
| `REDIS_URL` | yes | — | `redis://host:port`; only pinged, not yet used for caching |
| `ALLOWED_ORIGINS` | yes | — | comma-separated CORS origins |
| `OIDC_ISSUER` | yes | — | Zitadel issuer, `https://auth.chivtar.dev`; provider metadata is fetched at startup |
| `OIDC_AUDIENCE` | yes | — | Zitadel project id; required in the access token's `aud` |
| `PORT` | no | `8080` | overridden to `8084` in `docker-compose.yaml` for local dev |
| `ENVIRONMENT` | no | `development` | `production` sets gin release mode |
| `LOG_LEVEL` | no | `info` | |

Local dev values for the above are set directly in `docker-compose.yaml`, not `.env` — `.env`/`.env.example` only carry Cloudflare credentials (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_KV_NAMESPACE_ID`) and the Zitadel ids (`ZITADEL_CLIENT_ID`, `ZITADEL_PROJECT_ID`).

## Go service

```bash
cd api
go test ./...                              # unit tests
go test -race -coverprofile=coverage.out ./...  # matches CI exactly
go test ./internal/service/... -run TestShorten  # single test
go test -tags integration ./...            # + integration tests (needs postgres)
golangci-lint run                          # lint (CI pins golangci-lint-action v2.12.2)
go run ./cmd/server/main.go                # run directly (needs DATABASE_URL/REDIS_URL/ALLOWED_ORIGINS set)
go build ./cmd/server/main.go              # build binary
```

## Frontend

```bash
cd frontend
npm run dev                       # Vite dev server (proxies /api to the `api` compose service, port from $PORT)
npm run typecheck                 # tsc --noEmit
npm run lint                      # eslint src
npm test -- --run                 # vitest, non-watch (matches CI)
npx vitest run -t "test name"     # single test
```

## Cloudflare Worker

```bash
cd worker/worker
npx wrangler dev          # local dev, default port 8787
npm test                  # vitest (worker/worker/src/redirect.test.ts)
```

## Infrastructure

```bash
cd infra
terraform init
terraform workspace select prod
terraform apply        # CI passes TF_VAR_db_password; locally you must set it yourself
```

Modules: `eks`, `rds`, `elasticache`, `ecr`, `s3`, `vpc`, `traefik`, `cert-manager`. Ingress controller is traefik; TLS via cert-manager with `k8s/cluster-issuer.yaml`. Single-AZ NLB in front of traefik (not a classic ELB).

## CI/CD

Three chained workflows, each triggered by the previous one's success on `main`:

1. **CI** (`.github/workflows/ci.yaml`) — on every push/PR. Parallel jobs: `test-api` (real postgres service container), `test-frontend` (typecheck + vitest), `lint` (golangci-lint + eslint).
2. **CD** (`.github/workflows/cd.yaml`) — triggered by CI success on `main`. `detect-changes` diffs `api/` and `frontend/` against the image tags currently deployed in `k8s/kustomization.yaml` to decide what to rebuild — unchanged components are skipped. Builds/pushes only the changed images to ECR (tagged with the commit SHA), updates `k8s/kustomization.yaml` via `kustomize edit set image` (or a `sed` fallback), and commits+pushes directly to the branch with a `deploy:`-prefixed, `[skip ci]`-tagged commit.
3. **Infra** (`.github/workflows/infra.yaml`) — triggered by CD success. `terraform apply` against the `prod` workspace, then `kubectl apply -k k8s/`.

Required GitHub secrets: `AWS_ROLE_ARN` (OIDC role for ECR/EKS/Terraform, no static creds), `VITE_API_BASE_URL_PROD` (baked into the frontend build), `TF_VAR_db_password` (RDS password for Terraform).

## Claude Code slash commands

`.claude/commands/run.md` (`/run`) brings up the full local stack (compose services, API on 8080/8084 depending on which is current, frontend, optionally the worker with `--worker`) and reports a status table. `.claude/commands/verify.md` (`/verify`) smoke-tests the running stack end-to-end (create → get → redirect → click count → worker redirect → 404 handling); accepts an optional area argument (`redirect`, `ai`, `analytics`, `frontend`) to run a subset.
