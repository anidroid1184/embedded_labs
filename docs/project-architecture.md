# Architecture

```
content/            lessons as data, in Spanish and English (see content/README.md)
apps/frontend/      React app
apps/backend/       FastAPI service with Postgres
```

## Content

`content/units/` is the only source of the lessons. It is checked against the JSON Schemas in
`content/schema/` every time the web app is built, so a broken lesson cannot be published.

- The web app copies it to `public/content/` when there is no server (GitHub Pages).
- The API copies it into Postgres each time it starts. A lesson removed from `content/` leaves
  the path, but its row stays because student progress points to it.

## Backend

Each module in `apps/backend/src/` has its own `router`, `schemas`, `models` and `service`.

| Module | Does |
|---|---|
| `lessons` | Units, lessons and steps |
| `students` | The profile, and who is making the request |
| `progress` | The steps each student has completed |
| `arcade` | The arcade rounds each student has played |
| `health` | Is the service alive, can it reach the database |

Alembic owns the tables: after changing a model, run
`uv run alembic revision --autogenerate -m "what changed"`.

| Endpoint (`/api/v1`) | Does |
|---|---|
| `GET /course` | The learning path |
| `GET /lessons/{slug}` | A lesson with its steps |
| `POST /students` | Creates a student and returns their id |
| `GET`, `PUT`, `DELETE /students/me` | Reads, edits or deletes the profile |
| `GET`, `PUT /progress` | Reads progress, completes a step |
| `POST /progress/import` | Adds progress that was saved in the browser |
| `GET`, `POST /arcade/rounds` | Reads and adds arcade rounds |

## Web app

`apps/frontend/src/` is grouped by feature. A feature holds its screens, logic and tests.

| Folder | Holds |
|---|---|
| `app` | Routes and header |
| `features/course` | Home, learning path, loading of the course |
| `features/lesson` | The lesson player. Each kind of step is one component in `steps/` |
| `features/game` | XP, levels, missions, badges, mascot. No storage of its own |
| `features/arcade` | The one-minute games. `questions.ts` makes the questions |
| `features/lab` | The simulators on screen, used by the `/lab` page and by the lessons |
| `features/explore` | The animated experiments. `catalog.ts` lists them, `models.ts` has their calculations and `widgets/` draws them |
| `features/review` | Which solved exercises come back, and when |
| `features/glossary` | The glossary page, and the words of each lesson |
| `features/board` | The 3D boards. `boards.ts` has their parts and pins in millimeters, `scene.ts` draws them |
| `features/student` | Profile, and where the data is saved |
| `shared` | Bit engine, `asm`, `minic`, languages, sound, API client |

Imports use `@/`, which is `src/`.

## Simulators

Both run in the browser, have no dependencies and know nothing about React.

| Folder | Does |
|---|---|
| `shared/asm` | Assembles ARM Cortex-M code and runs it. Each `step` returns a new processor, so going back is keeping the old ones |
| `shared/minic` | Parses C and runs it line by line, with the basic Arduino functions, pins and a virtual clock |

An error carries a code, a line and a detail. The words are in the interface texts (`asm.error.*`,
`c.error.*`). `checkGoal` and `checkProgram` compare what a program left behind with what the lesson
asked for: registers, memory, LEDs, output, variables, pins or a blink.

`features/lesson/content.test.ts` runs every exercise in `content/`: the solution must pass, the
starting code must not, and a debugging step must have exactly one repair that works.

To add a board, describe it in `boards.ts` and add its rules to `BOARD_RULES` in `shared/minic/machine.ts`.

## Experiments

An experiment is a small drawing the student can change: a slider, a button, a goal to reach. They are
loaded only when one is shown. To add one, put its id and title in `catalog.ts`, its component in
`widgets/`, and name it in the `experiment` field of a step. Their texts sit beside the drawing, in
both languages, because they make no sense apart from it. They stop moving on their own when the
system asks for reduced motion.

## Student data

Only facts are stored: the completed steps, with their first date and best number of attempts, and
the arcade rounds. Everything in the game is calculated from them in `features/game`, so rules can
change without a migration.

| Rule | Where |
|---|---|
| 10 XP per step, 5 more if right on the first try, 20 per lesson, 15 per mission | `progress.ts` |
| Arcade: the best round of each game counts once a day | `progress.ts` |
| Signal, 1 to 3: how many exercises were right on the first try | `progress.ts` |
| Levels, each at twice the XP of the one before | `levels.ts` |
| Three missions a day, chosen by the date | `missions.ts` |
| Badges, and the bugs of each unit, drawn as 8 bytes | `badges.ts`, `sprites.ts` |

In the web app every screen uses one interface, `StudentRepository`
(`apps/frontend/src/features/student/types.ts`), with two implementations:

- `browserRepository` saves in `localStorage`. It is what GitHub Pages uses.
- `apiRepository` saves in the API. The first time, it uploads what was in the browser.

The review dates (`features/review/review.ts`) are the exception: they are kept only in the browser,
because losing them costs nothing. They move each exercise away after every right answer.

## Adding sign-in

Today a student is identified only by the id in the `X-Guest-Id` header, kept in their browser.
Whoever has that id can read and change that profile, so this is not ready for a public server.

1. Create `src/auth` with the chosen method.
2. Check the token in `get_current_student` (`src/students/dependencies.py`). Every private route
   already goes through it.
3. Send the token in `request` (`apps/frontend/src/features/student/apiRepository.ts`).

## Interface texts

Buttons and labels are in `apps/frontend/src/shared/i18n/messages/`, one file per language. TypeScript
fails if a text is missing in one of them.
