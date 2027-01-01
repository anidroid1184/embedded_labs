# Course content

Lessons live here as data, apart from the code. The web app and the API both read this folder.

```
content/
├── schema/                     # what a unit and a lesson must contain
│   ├── unit.schema.json
│   └── lesson.schema.json
└── units/
    └── 03-changing-bits/       # the number sets the order of the unit
        ├── unit.json           # stage, title, summary, boss and links
        ├── 01-set-a-bit.json   # the number sets the order of the lesson
        └── 07-test-changing-bits.json
```

## Add a lesson

1. Copy a lesson from the same unit and rename it with the next number.
2. Give it a new `id` (`uuidgen`) and a new `slug`.
3. Write every text in Spanish and English: `{ "es": "...", "en": "..." }`.
4. Run `make check-content`. It lists each problem with its file and step.

Editors such as VS Code read the `$schema` line and complete the fields for you.
Set `"status": "draft"` to keep a lesson out of the learning path.

## Step kinds

| `kind` | What the student does | Needs |
|---|---|---|
| `concept` | Reads an explanation | nothing else |
| `bit_op` | Watches an operation bit by bit | `visual` |
| `mask` | Watches a mask filter a value | `visual` with `value` and `mask` |
| `quiz` | Picks an answer | `quiz` (`answer` counts from 0) |
| `challenge` | Flips bits until they match the target | `challenge` |
| `match` | Joins each text with its pair | `match` with 3 to 6 `pairs` |
| `order` | Taps the lines from first to last | `order` with 3 to 7 `lines`, already in the right order |
| `asm` | Completes an assembly program | `asm` with `source`, `goal`, `hint` and `solution` |
| `code` | Completes a C or Arduino program | `program` with `source`, `goal`, `hint` and `solution` |
| `debug` | Finds the faulty line and chooses the repair | `debug` with `source`, `line`, `fixes`, `goal` and `explanation` |
| `board` | Finds a part on a 3D board | `board` with `board` and `part` |
| `asm_run` | Runs an assembly program step by step | `asm` with `source` |
| `code_run` | Runs a C or Arduino program step by step | `program` with `source` |

`quiz`, `challenge`, `match`, `order`, `asm`, `code`, `debug` and `board` have a right answer: they give
extra XP on the first try, and they are the only ones allowed in a unit test. There, each one takes a point of health from the unit's `boss`.

Any step can also carry `tip`, `code`, `table` and `register`.

## Programs

- A `goal` says what the program must leave behind: `output`, `vars`, `pins` or `blink` in C; `regs`,
  `memory` or `leds` in assembly.
- With `board` (`uno`, `esp32` or `pico`) the board is shown in 3D. Without it, `int` has 16 bits, as on the UNO.
- `inputs` moves the input pins: `{ "at": 100, "pin": 2, "value": 0 }` presses a button after 100 ms.
- `pnpm test` in `apps/frontend` runs every program. It fails if a solution does not pass, if the
  exercise comes already solved, or if a `debug` step does not have exactly one good repair.

## Stages and links

Consecutive units with the same `stage` are shown together. Each unit has at least three `links`:
say the language of the page in `lang`, and in `note`, why it is worth a visit.

## Do not change after publishing

Saved progress points to a lesson's `id` and `slug` and to each step's `id`.
Edit texts freely, and move files to reorder them, but keep those three as they are.
