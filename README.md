# Embedded Labs

**Open it here:** https://anidroid1184.github.io/embedded_labs/

**Open-source side project** — a visual lab for learning low-level programming: from the first bit to C, Arduino, ARM assembly, an RTOS, the ESP32 and a complete product. With simulators that run in your browser.

> Prototype bootstrapped with AI assistance (Cursor). The goal is learning by building: real infrastructure, a visual frontend, and lesson content you extend yourself.

![Embedded Labs home page](docs/screenshot.jpg)

## Why it exists

Masks, shifts and registers are usually taught with static tables, and they are hard to picture. Embedded Labs shows every bit as it changes, so the operation makes sense before you use it on real hardware. It is open so that anyone can learn from it, copy it and add lessons.

## What it does

- **A path of 24 units and 124 short lessons** in seven stages, from "what is a bit" to embedded Linux and a finished thermostat
- **An ARM assembly simulator**: step forwards and backwards, and watch registers, flags, memory, the stack and eight LEDs
- **A C and Arduino simulator with a debugger**: breakpoints, variables, serial output, buttons and knobs
- **43 animated experiments**: move a slider and watch a signal, a stack, a bus, a motor or a scheduler respond
- **Debugging exercises**: a program fails, you step through it, find the faulty line and choose the repair, which is really run
- **3D boards**: turn an Arduino UNO, an ESP32 or a Raspberry Pi Pico, ask what each part does and watch your program light its pins
- **Watch bits transform** step by step: AND, OR, XOR, NOT, masks and shifts
- **Practice in every lesson**: flip real bits, write code, answer, match pairs and put lines in order
- **It plays like a game**: Nibble the chip keeps you company, and there are levels, daily missions, badges, a streak and a bug to defeat at the end of each unit
- **Review**: solved exercises come back days later, sooner if they were hard
- **Glossary**: 127 words in plain language, each linked to its lesson
- **Arcade**: one-minute rounds to get fast at binary, hexadecimal and operators
- **A deeper explanation in every lesson**, with its sources, and a library of chosen links you can filter by language and type. The links are checked every week
- **Spanish and English**, with a language toggle that is remembered
- **Your profile and progress**: in the browser on the published demo, in Postgres when you run the full stack. A backup moves them to another device

**Write and debug a program, and see it on the board**

![A traffic light running on a 3D Arduino UNO](docs/lab.jpg)

**Run ARM assembly one instruction at a time**

![The assembly simulator with its registers, flags and LEDs](docs/assembly.jpg)

**Move things and see what happens**

![An animated experiment in a lesson](docs/experiment.jpg)

**Look up a word**

![The glossary, with a search box and links to the lessons](docs/glossary.jpg)

**Find the bug**

![A debugging exercise: the program should print 25 and walks out of an array](docs/debug.jpg)

**Beat the boss of each unit**

![A unit boss in Embedded Labs](docs/boss.jpg)

### The path

| | Unit | You learn |
|---|---|---|
| | **Digital basics** | |
| 1 | Bits and numbers | Binary, hexadecimal, negative numbers |
| 2 | Bitwise operations | Operators, masks, shifts and their traps |
| 3 | Changing specific bits | Set, clear, toggle and read bits and fields |
| 4 | Just enough electronics | Ohm's law, LEDs, dividers, pull-ups, transistors |
| | **C and Arduino** | |
| 5 | C for microcontrollers | Sized types, pointers, arrays, structs, the toolchain |
| 6 | Arduino, inside out | The board, digital and analog pins, serial, `millis()`, registers underneath |
| 7 | Registers and memory | Memory-mapped registers, `volatile`, Flash and RAM |
| 8 | Pins and time | Inputs, outputs, debounce, timers, PWM, ADC |
| | **Inside the processor** | |
| 9 | Assembly from scratch | Registers, flags, branches and loops in ARM |
| 10 | Assembly in practice | Memory, stack, functions, GPIO, reading the compiler |
| 11 | Startup and debugging | Before `main()`, memory use, HardFault, tools |
| | **Talking to the world** | |
| 12 | Interrupts and communication | Interrupts, UART, SPI, I2C |
| 13 | Drivers and sensors | Write a driver, read a sensor, CRC, save settings |
| 14 | Motors and control | H bridge, servos, steppers, PID |
| | **Professional firmware** | |
| 15 | Well-organized firmware | State machines, ring buffers, watchdog |
| 16 | Power and clocks | Clock tree, sleep modes, battery life, DMA |
| 17 | Real-time systems | Tasks, priorities, mutexes, queues |
| 18 | Testing and quality | Unit tests, fakes, static analysis, releases |
| | **Connected** | |
| 19 | ESP32 | Pins, peripherals, two cores, deep sleep |
| 20 | Networks and IoT | Wi-Fi, HTTP, MQTT, Bluetooth, data formats |
| 21 | Security and updates | Threats, buffer overflows, cryptography, OTA |
| | **From prototype to product** | |
| 22 | From breadboard to board | Schematic, layout, first power-on, manufacturing |
| 23 | Embedded Linux | Boot chain, device tree, `/dev`, Buildroot and Yocto |
| 24 | Final project: a thermostat | A thermostat, from the idea to failing safely |

## How it is made

| Layer | Tech | Where |
|------|------|------|
| Frontend | Vite, React, TypeScript | `apps/frontend` |
| Backend | Python, FastAPI, SQLModel, Alembic | `apps/backend` |
| Database | Postgres | `docker-compose.yml` |
| Simulators | Written for this project in TypeScript, no server needed | `apps/frontend/src/shared/asm`, `shared/minic` |
| 3D boards | three.js, loaded only when a board is shown | `apps/frontend/src/features/board` |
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
│   ├── lab/             # the simulators on screen: editor, debugger, registers
│   ├── explore/         # the animated experiments
│   ├── review/          # exercises that come back
│   ├── glossary/        # the words of the course
│   ├── board/           # the 3D boards (three.js)
│   └── student/         # profile, and where the data is saved
├── shared/              # bit engine, ARM simulator, C interpreter, languages, sound
└── styles/
```

The published demo is the static frontend with the lessons bundled, so it needs no server. More detail in [docs/project-architecture.md](docs/project-architecture.md).

## Status

v0.6, in progress. The path is complete and playable. The lessons have not been reviewed by an embedded engineer yet: if you find a mistake, please open an issue.

The simulators are for learning, not exact copies of a chip. The assembly one covers the common ARM Cortex-M instructions. The C one covers most of the language, with `struct` and interrupts but without `union`, bit fields or function pointers, and the basic Arduino functions. Both explain in words what went wrong and on which line.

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

cd apps/frontend && pnpm check:links   # opens every link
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
- CI runs **Gitleaks** on every push/PR (`.github/workflows/quality.yml`).
- GitHub Pages deploy is static-only: no DB URL or API secrets in the frontend build.

If you ever push a real secret by mistake: rotate it immediately and scrub git history.

## Roadmap

- [ ] **Better design**: keep improving how the lessons look and feel
- [ ] **A web service with sign-up**, so each student has an account. The API already stores profiles; it still needs sign-in and a place to run
- [ ] **Progress tracking per student**, across devices and learning projects
- [ ] Review of the lessons by someone with embedded experience
- [ ] More lessons and more arcade games
- [ ] More boards, and a wiring view for the circuits

Not planned yet: a Docker sandbox for kernel code, and WASM.

## License

MIT — use it, fork it, learn with it.

## Contributing

Every change goes through a pull request with automatic checks: commit messages, versions, secrets, vulnerable packages and code analysis. [CONTRIBUTING.md](CONTRIBUTING.md) explains the rules and [SECURITY.md](SECURITY.md) how to report a vulnerability.

Issues and PRs welcome. This is a side project in progress: prioritize clarity, tests, and playable lessons.
