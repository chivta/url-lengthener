# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# URL lengthener

Learning project covering Go, React+Vite, Kubernetes (homelab k3s + Flux), and Claude AI.

## Monorepo layout

```
api/          Go service (gin, pgx/v5, golang-migrate)
frontend/     React + Vite + TypeScript
k8s/          Kubernetes manifests (kustomize) — Flux target, image tags pinned by CD
.github/      CI (test/lint) and CD (build images, update manifests) workflows
```

## Quick start

```bash
cp .env.example .env          # Zitadel client/project ids; api/frontend/db vars are set in docker-compose.yaml
make dev                      # docker-compose up: postgres + redis + api (air) + frontend (vite)
```

Per `docker-compose.yaml`, the dev API listens on **8084** (not 8080) and postgres on **5433** (not 5432) — `PORT`/`PGPORT` are overridden from their defaults for local dev. The README and some inline docs say 8080/5432; trust `docker-compose.yaml` over prose.

- API: http://localhost:8084
- Frontend: http://localhost:5173 (Vite proxies `/api` to `http://api:<PORT>`, the compose service name — only resolves when running through `docker-compose`, not a bare `vite` process on the host)

## Key architectural decisions

**Slug format** — up to 8192 bytes (8KB, the "lengthener" bit), `[0-9A-Za-z\-_.~]`, `crypto/rand` (`api/internal/service/slug.go`). Custom slug if provided, otherwise randomly generated. Auto-retry once on conflict when no custom slug given. Identity/lookup is keyed on `sha256(slug)` (stored as `slug_hash`, unique-indexed) rather than the raw string — Postgres btree index entries cap at ~2.7KB so a fixed-size digest is the only thing that can be indexed regardless of slug length.

**Click counting** — the Go API increments postgres `click_count` asynchronously (fire-and-forget goroutine) on every redirect.

**Redirect path** — `GET /api/v1/r/:slug` on the Go API (`svc.Resolve`, 302, records the click; an unknown slug 302s to the SPA's `/not-found` page). In production the ingress sends `/api/*` to the API and everything else to the SPA, so short links `/:slug` hit the SPA's `RedirectPage`, which does `window.location.replace('/api/v1/r/' + slug)`.

**Redis** — `REDIS_URL` is a required env var and the API pings it on startup (`server.Run`), but nothing currently reads or writes through it. There's no cache-layer code yet despite the global style guide's caching conventions.

**Metrics** — `GET /metrics` (promhttp). `metricsMiddleware` (`api/internal/handler/metrics.go`) records `http_requests_total{method,path,status}`, `http_request_duration_seconds{method,path}` and `http_requests_in_flight`, with `path` = gin's `c.FullPath()` (slugs are up to 8KB) and `/health`, `/metrics` skipped; `urls_created_total` and `redirects_total` are incremented in `urlHandler`.

**Migrations** — `golang-migrate` with `embed.FS`. Run automatically on `server.Run()` before the HTTP listener starts.

**Interfaces at consumer** — `URLRepository`, `ClickRepository`, `URLService` interfaces are defined in `api/internal/domain/interfaces.go` (consumed by the service/handler layers), not in the packages that implement them.

**Slug length selection** — `POST /api/v1/urls` accepts an optional `slug_length`, ignored when `custom_slug` is set. There's no fixed minimum: the floor is `len(originalURL)` — a lengthener can't hand back something shorter than what you put in (`urlService.Shorten` in `api/internal/service/url_service.go`). An omitted `slug_length` defaults to `max(DefaultSlugLength, len(originalURL))` (`DefaultSlugLength` = 1024); an explicit value below the floor returns `slug_length_too_short` (422) — "this is a lengthener, not a shortener." The ceiling is still the fixed `MaxSlugLength` = 8192 (a real Postgres/KV-key-size constraint, not a joke). The frontend slider (`frontend/src/components/SlugLengthSlider.tsx`) computes the same floor from the URL textbox's live length (`slugFloor` in `URLForm.tsx`), lets the native range input drag below it on purpose, then clamps and shows the same joke with the actual floor value before ever hitting the API. `frontend/src/components/MessengerFitList.tsx` shows, live, whether `PRODUCTION_BASE_URL.length + slugLength` (`frontend/src/constants/slug.ts`, `messengerLimits.ts`) would fit/split/get-rejected across ~20 platform+context combinations (post, comment, DM, status, etc.) for common messengers/social networks — note X and Mastodon posts are marked "unaffected" because those two specifically replace any link with their own fixed-length short link before counting characters (Threads deliberately does not, despite being a similar-looking platform, so it's marked `rejects` instead of `wrapped`).

**Management vs redirect** — `GET /api/v1/urls/:slug` calls `svc.Get()` (no click tracking). `GET /api/v1/r/:slug` calls `svc.Resolve()` (fires async click record + increment).

**Auth** — Zitadel at `https://auth.chivtar.dev`. The SPA signs in with OIDC authorization code + PKCE (`frontend/src/lib/zitadelAuth.ts`, constants in `frontend/src/constants/auth.ts`), keeps tokens in localStorage, refreshes via the refresh token, and sends the access token as `Authorization: Bearer`. The API verifies it as a JWT with go-oidc (`authMiddleware` in `api/internal/handler/middleware.go`; issuer = `OIDC_ISSUER`, `aud` must contain `OIDC_AUDIENCE` = the Zitadel project id, which Zitadel adds when the scope `urn:zitadel:iam:org:project:id:<id>:aud` is requested; JWKS refetches are throttled to one per minute). The token's `sub` maps to a local `users` row (`subject` column, find-or-create in `userRepo.GetOrCreateBySubject`) and `user_id` lands in the gin context. `GET /api/v1/auth/me`, `POST /api/v1/urls`, `GET /api/v1/urls` (the caller's links, newest first) and `DELETE /api/v1/urls/:slug` require it — delete only removes the caller's own URL, another user's slug returns 404 like a missing one; `GET /api/v1/urls/:slug` and the `GET /api/v1/r/:slug` redirect stay public — every `urls` row has a mandatory `user_id` FK (`migrations/000004_create_users.up.sql`). Login/register (`prompt=create`) are redirects to Zitadel returning to `/auth/callback` (`AuthCallbackPage`), which exchanges the code and goes back to the path saved in sessionStorage before the redirect (`saveReturnPath`/`consumeReturnPath` in `zitadelAuth.ts`, default `/`); logout is Zitadel `end_session` back to `/`. The frontend needs `VITE_ZITADEL_CLIENT_ID` and `VITE_ZITADEL_PROJECT_ID` (compose passes them from `ZITADEL_CLIENT_ID` / `ZITADEL_PROJECT_ID`).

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

Local dev values for the above are set directly in `docker-compose.yaml`, not `.env` — `.env`/`.env.example` only carry the Zitadel ids (`ZITADEL_CLIENT_ID`, `ZITADEL_PROJECT_ID`).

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

## Deploy

Homelab k3s cluster driven by Flux from `chivta/homelab`, which points at `k8s/` (kustomize, namespace `url-lengthener`, postgres and redis as StatefulSets). Secrets live in `k8s/secrets.enc.yaml` (SOPS/age; edit the gitignored `k8s/secrets.yaml`, then `sops -e k8s/secrets.yaml > k8s/secrets.enc.yaml`). Monitoring manifests are in `k8s/monitoring/`.

## CI/CD

- **CI** (`.github/workflows/ci.yaml`): runs on every push. Three parallel jobs: `test-api`, `test-frontend`, `lint`.
- **CD** (`.github/workflows/cd.yaml`): triggers after CI passes on `main`. Builds only changed components, pushes to `ghcr.io/chivta/url-lengthener/{api,frontend}` tagged with the commit SHA, and pins the tags in `k8s/kustomization.yaml` with a `deploy:` commit.
