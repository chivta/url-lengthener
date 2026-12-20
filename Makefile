.PHONY: dev test lint build migrate

dev:
	docker-compose up

test:
	cd api && go test ./...
	cd frontend && npm test

lint:
	cd api && golangci-lint run
	cd frontend && npm run lint

build:
	docker-compose build

migrate:
	cd api && go run ./cmd/server/main.go
