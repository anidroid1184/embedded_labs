.PHONY: up down logs migrate api-dev web-dev test test-api test-web check-content

ifneq (,$(wildcard .env))
include .env
export
endif

# .env files from v0.2 still carry a path that only exists inside Docker
export CONTENT_DIR := ../../content

up:
	@test -f .env || (echo "Missing .env — run: cp .env.example .env" && exit 1)
	docker compose up --build -d

down:
	docker compose down

logs:
	docker compose logs -f

migrate:
	@test -n "$(DATABASE_URL)" || (echo "Missing DATABASE_URL — copy .env.example to .env" && exit 1)
	cd apps/backend && uv run alembic upgrade head

api-dev: migrate
	cd apps/backend && uv run uvicorn src.main:app --reload --host 0.0.0.0 --port 8080

web-dev:
	cd apps/frontend && pnpm dev

check-content:
	cd apps/frontend && pnpm check:content

test: test-api test-web

test-api:
	cd apps/backend && uv run pytest -q

test-web:
	cd apps/frontend && pnpm test
