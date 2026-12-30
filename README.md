# Embedded Labs

**Open-source side project** — a visual lab for learning low-level programming: bits, masks, shifts, and (later) the path toward embedded systems / the kernel.

> Prototype bootstrapped with AI assistance (Cursor). The goal is learning by building: real infrastructure, a visual frontend, and lesson content you extend yourself.

## What it is

A visual course where you **watch bits transform** and flip them yourself:

- A learning path of 6 units and 34 lessons, from the first bit to UART, SPI and I2C
- Animations, quizzes and challenges on a live register
- A profile with XP, streaks and backup
- Spanish and English

## Stack (v0.3)

| Layer | Tech |
|------|------|
| Frontend | Vite + React + TypeScript (`apps/frontend`) |
| Backend | FastAPI + SQLModel + Alembic (`apps/backend`) |
| DB | Postgres |
| Content | JSON checked with JSON Schema (`content`) |

How it fits together: [docs/project-architecture.md](docs/project-architecture.md).

## Live demo

GitHub Pages (static frontend, bilingual lessons bundled, progress in `localStorage`):

**https://anidroid1184.github.io/embedded_labs/**

## Quick start

```bash
git clone https://github.com/anidroid1184/embedded_labs.git
cd embedded_labs
cp .env.example .env
docker compose up --build
```

- Web: http://localhost:5173
- API: http://localhost:8080/health
- Postgres (host): `localhost:15433`

## Local development

```bash
docker compose up -d postgres   # 1. database
make api-dev                    # 2. API: applies migrations and starts
make web-dev                    # 3. web (first time: cd apps/frontend && pnpm install)
```

The web app also works alone: without the API it saves your progress in the browser.

## Tests

```bash
make test             # API and web
make check-content    # lessons
cd apps/frontend && pnpm exec playwright install chromium && pnpm e2e
```

## Add a lesson

See [content/README.md](content/README.md).

## Security / credentials

- **Never commit `.env`** (gitignored). Only `.env.example` is tracked, with local placeholders (`changeme`).
- Copy `cp .env.example .env` before `docker compose up`.
- Compose **requires** `POSTGRES_*` from `.env` (no silent default passwords in YAML).
- CI runs **Gitleaks** on every push/PR (`.github/workflows/secret-scan.yml`).
- GitHub Pages deploy is static-only: no DB URL or API secrets in the frontend build.

If you ever push a real secret by mistake: rotate it immediately and scrub git history.

## Out of scope (v0.3)

- Docker sandbox for asm/kernel
- Sign-in with a password (the code is ready for it)
- WASM

## License

MIT — use it, fork it, learn with it.

## Contributing

Issues and PRs welcome. This is a side project in progress: prioritize clarity, tests, and playable lessons.
