# Embedded Labs

**Open it here:** https://anidroid1184.github.io/embedded_labs/

**Open-source side project** — a visual lab for learning low-level programming: bits, masks, shifts, and (later) the path toward embedded systems / the kernel.

> Prototype bootstrapped with AI assistance (Cursor). The goal is learning by building: real infrastructure, a visual frontend, and lesson content you extend yourself.

## What it does

- **Watch bits transform** step by step: AND, OR, XOR, NOT, masks and shifts
- **Step-by-step lessons** in Spanish and English, with a language toggle that is remembered
- **Progress tracking**: in the browser on the published demo, in Postgres when you run the full stack

## How it is made

| Layer | Tech | Where |
|------|------|------|
| Frontend | Vite, React, TypeScript | `apps/web` |
| Backend | Python, FastAPI, SQLAlchemy | `apps/api` |
| Database | Postgres | `docker-compose.yml` |
| Lessons | Bilingual JSON | `content/lessons` |

The published demo is the static frontend with the lessons bundled, so it needs no server. More detail in [docs/project-overview.md](docs/project-overview.md).

## Status

v0.2, in progress. Lesson 1 (bitwise basics) is complete and works as a template. Lesson 2 is a draft.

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
# Terminal 1 — DB
docker compose up -d postgres

# Terminal 2 — API
make api-dev

# Terminal 3 — Web
cd apps/web && pnpm install && pnpm dev
```

## Tests

```bash
make test-api          # pytest (C01–C08, locale C04–C05)
cd apps/web && pnpm test
cd apps/web && pnpm exec playwright install chromium && pnpm e2e
```

## Add a lesson

1. Copy `content/lessons/lesson-02-stub.json` → `lesson-03-....json`
2. Change `id` (UUID), `slug`, bilingual `title`/`summary`/`narration` (`{ "es": "...", "en": "..." }`), `status`, `steps`
3. Restart the API (seed syncs JSON → DB on boot)
4. Supported kinds: `bit_op` · `mask` · `quiz` · `placeholder`

## Security / credentials

- **Never commit `.env`** (gitignored). Only `.env.example` is tracked, with local placeholders (`changeme`).
- Copy `cp .env.example .env` before `docker compose up`.
- Compose **requires** `POSTGRES_*` from `.env` (no silent default passwords in YAML).
- CI runs **Gitleaks** on every push/PR (`.github/workflows/secret-scan.yml`).
- GitHub Pages deploy is static-only: no DB URL or API secrets in the frontend build.

If you ever push a real secret by mistake: rotate it immediately and scrub git history.

## Out of scope (v0.2)

- Docker sandbox for asm/kernel
- User authentication
- WASM

## License

MIT — use it, fork it, learn with it.

## Contributing

Issues and PRs welcome. This is a side project in progress: prioritize clarity, tests, and playable lessons.
