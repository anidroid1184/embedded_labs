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

## Student data

Only completed steps are stored, with their date and number of attempts. XP, streaks and finished
lessons are calculated from them.

In the web app every screen uses one interface, `StudentRepository`
(`apps/frontend/src/lib/student/types.ts`), with two implementations:

- `browserRepository` saves in `localStorage`. It is what GitHub Pages uses.
- `apiRepository` saves in the API. The first time, it uploads what was in the browser.

## Adding sign-in

Today a student is identified only by the id in the `X-Guest-Id` header, kept in their browser.
Whoever has that id can read and change that profile, so this is not ready for a public server.

1. Fill in `src/auth` with the chosen method.
2. Check the token in `get_current_student` (`src/students/dependencies.py`). Every private route
   already goes through it.
3. Send the token in `request` (`apps/frontend/src/lib/student/apiRepository.ts`).

## Interface texts

Buttons and labels are in `apps/frontend/src/i18n/messages/`, one file per language. TypeScript
fails if a text is missing in one of them.
