# Embedded Labs

**Open it here:** https://anidroid1184.github.io/embedded_labs/

**Open-source side project** — a visual lab for learning low-level programming: from the first bit to registers, interrupts, drivers, an RTOS and a complete device.

> Prototype bootstrapped with AI assistance (Cursor). The goal is learning by building: real infrastructure, a visual frontend, and lesson content you extend yourself.

![Embedded Labs home page](docs/screenshot.jpg)

## Why it exists

Masks, shifts and registers are usually taught with static tables, and they are hard to picture. Embedded Labs shows every bit as it changes, so the operation makes sense before you use it on real hardware. It is open so that anyone can learn from it, copy it and add lessons.

## What it does

- **A path of 12 units and 64 short lessons**, from "what is a bit" to a finished thermostat
- **Watch bits transform** step by step: AND, OR, XOR, NOT, masks and shifts
- **Practice in every lesson**: flip real bits, answer, match pairs and put code in order
- **It plays like a game**: Nibble the chip keeps you company, and there are levels, daily missions, badges, a streak and a bug to defeat at the end of each unit
- **Arcade**: one-minute rounds to get fast at binary, hexadecimal and operators
- **Spanish and English**, with a language toggle that is remembered
- **Your profile and progress**: in the browser on the published demo, in Postgres when you run the full stack. A backup moves them to another device

![A unit boss in Embedded Labs](docs/boss.jpg)

### The path

| | Unit | You learn |
|---|---|---|
| 1 | Bits and numbers | Binary, hexadecimal, negative numbers |
| 2 | Bitwise operations | Operators, masks, shifts and their traps |
| 3 | Changing bits | Set, clear, toggle and read bits and fields |
| 4 | Registers and memory | Memory-mapped registers, `volatile`, Flash and RAM |
| 5 | Pins and time | Inputs, outputs, debounce, timers, PWM, ADC |
| 6 | Interrupts and communication | Interrupts, UART, SPI, I2C |
| 7 | Well-organized firmware | State machines, ring buffers, watchdog |
| 8 | Drivers and sensors | Write a driver, read a sensor, CRC, save settings |
| 9 | Power and clocks | Clock tree, sleep modes, battery life, DMA |
| 10 | Real-time systems | Tasks, priorities, mutexes, queues |
| 11 | Startup and debugging | Before `main()`, memory use, HardFault, tools |
| 12 | Final project | A thermostat, from the idea to failing safely |

## How it is made

| Layer | Tech | Where |
|------|------|------|
| Frontend | Vite, React, TypeScript | `apps/frontend` |
| Backend | Python, FastAPI, SQLModel, Alembic | `apps/backend` |
| Database | Postgres | `docker-compose.yml` |
| Lessons | Bilingual JSON, checked with JSON Schema | `content/units` |

The web app is organized by feature:

```
apps/frontend/src/
├── app/                 # routes and header
├── features/
│   ├── course/          # home and learning path
│   ├── lesson/          # lesson player, one component per kind of step
│   ├── game/            # XP, levels, missions, badges, mascot
│   ├── arcade/          # one-minute games
│   └── student/         # profile, and where the data is saved
├── shared/              # bit engine, languages, sound
└── styles/
```

The published demo is the static frontend with the lessons bundled, so it needs no server. More detail in [docs/project-architecture.md](docs/project-architecture.md).

## Status

v0.4, in progress. The path is complete and playable. The lessons have not been reviewed by an embedded engineer yet: if you find a mistake, please open an issue.

## Install and run

```bash
git clone https://github.com/anidroid1184/embedded_labs.git
cd embedded_labs
```

### Option 1: only the web app

The same thing as the published demo, with no backend. Needs Node.js 22 or later and [pnpm](https://pnpm.io) 10.

```bash
cd apps/frontend
pnpm install
VITE_STATIC_MODE=true pnpm dev
```

Open http://localhost:5173.

### Option 2: the full stack with Docker

```bash
cp .env.example .env
docker compose up --build
```

- Web: http://localhost:5173
- API: http://localhost:8080/health
- Postgres (host): `localhost:15433`

### Option 3: full stack for development

Needs Docker, Node.js 22 or later, pnpm 10, Python 3.12 or later and [uv](https://docs.astral.sh/uv/). Copy `.env.example` to `.env` first.

```bash
# Terminal 1: database
docker compose up -d postgres

# Terminal 2: API (creates the tables and loads the lessons)
make api-dev

# Terminal 3: web
cd apps/frontend && pnpm install && pnpm dev
```

## Tests

```bash
make test            # API and web
make check-content   # every lesson, in both languages
```

End-to-end tests, in a real browser:

```bash
cd apps/frontend
pnpm exec playwright install chromium
pnpm e2e
```

## Add a lesson

Lessons are JSON files, so you do not need to touch the code.

1. Copy a lesson in `content/units/` and rename it with the next number.
2. Give it a new `id` and `slug`, and write every text in Spanish and English.
3. Run `make check-content`. It lists each problem with its file and step.

The kinds of steps and everything a lesson can hold are in [content/README.md](content/README.md).

## Publish your own copy

1. Fork this repository and enable workflows in its **Actions** tab.
2. In **Settings > Pages**, set the source to **GitHub Actions**.
3. If you renamed the repository, change `VITE_BASE_URL` in `.github/workflows/deploy-pages.yml` to `/your-repo-name/`.
4. In `apps/frontend/index.html`, change the addresses used when the page is shared.
5. Push to `main`, or run the workflow by hand.

## Security / credentials

- **Never commit `.env`** (gitignored). Only `.env.example` is tracked, with local placeholders (`changeme`).
- Copy `cp .env.example .env` before `docker compose up`.
- Compose **requires** `POSTGRES_*` from `.env` (no silent default passwords in YAML).
- CI runs **Gitleaks** on every push/PR (`.github/workflows/secret-scan.yml`).
- GitHub Pages deploy is static-only: no DB URL or API secrets in the frontend build.

If you ever push a real secret by mistake: rotate it immediately and scrub git history.

## Roadmap

- [ ] **Better design**: keep improving how the lessons look and feel
- [ ] **A web service with sign-up**, so each student has an account. The API already stores profiles; it still needs sign-in and a place to run
- [ ] **Progress tracking per student**, across devices and learning projects
- [ ] Review of the lessons by someone with embedded experience
- [ ] More lessons and more arcade games

Not planned yet: a Docker sandbox for assembly or kernel code, and WASM.

## License

MIT — use it, fork it, learn with it.

## Contributing

Issues and PRs welcome. This is a side project in progress: prioritize clarity, tests, and playable lessons.
