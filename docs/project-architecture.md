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
| `features/student` | Profile, and where the data is saved |
| `shared` | Bit engine, languages, sound, API client |

Imports use `@/`, which is `src/`.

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
