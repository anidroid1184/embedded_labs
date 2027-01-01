import type { AsmGoal } from '@/shared/asm'
import type { BitVisual } from '@/shared/bit-engine'
import type { ExperimentId } from '@/features/explore/catalog'
import type { BoardId, CGoal, InputEvent } from '@/shared/minic'

/** Mirrors content/schema/lesson.schema.json, with the texts in one language. */
export type LessonKind = 'lesson' | 'test'

export type LessonSummary = {
  id: string
  slug: string
  kind: LessonKind
  minutes: number
  title: string
  summary: string
  stepIds: string[]
  /** The steps with a right answer. */
  gradedIds: string[]
}

export type UnitLink = {
  title: string
  url: string
  kind: 'doc' | 'book' | 'video' | 'tool' | 'course'
  /** Language of the page, whatever the language of the app. */
  lang: 'es' | 'en'
  note: string
}

export type Unit = {
  slug: string
  /** Consecutive units of the same stage are shown together. */
  stage: string
  title: string
  summary: string
  /** The bug that guards the unit test. */
  boss: string
  /** Where to keep reading. */
  links: UnitLink[]
  lessons: LessonSummary[]
}

export type StepTable = { columns: string[]; rows: string[][] }

export type StepRegister = {
  bitWidth: number
  value: number
  fields?: Array<{ name: string; high: number; low: number }>
}

export type Quiz = { choices: string[]; answer: number; explanation: string }

export type Challenge = {
  bitWidth: number
  start: number
  target: number
  hint: string
  leds?: boolean
}

export type Match = { pairs: Array<{ left: string; right: string }> }

/** The lines come in the right order. */
export type Order = { lines: string[]; explanation: string }

type WithHelp = { hint?: string; solution?: string }

/** With a goal the student completes the program. Without it, they watch it run. */
export type AsmTask = WithHelp & { source: string; input?: number; goal?: AsmGoal }

type CProgramSetup = { source: string; board?: BoardId; inputs?: InputEvent[]; runMs?: number }

export type CodeTask = WithHelp & CProgramSetup & { goal?: CGoal }

/** One line is wrong. Only one of the fixes reaches the goal. */
export type DebugTask = CProgramSetup & { goal: CGoal; line: number; fixes: string[]; explanation: string }

export type BoardTask = { board: BoardId; part: string }

export type Source = { title: string; url: string; lang: 'es' | 'en' }

type StepBase = {
  id: string
  title: string
  narration: string
  tip?: string
  code?: { language: 'c'; source: string }
  table?: StepTable
  register?: StepRegister
  experiment?: ExperimentId
  /** Optional reading for whoever wants to go deeper. */
  more?: string
  sources?: Source[]
}

export type LessonStep = StepBase &
  (
    | { kind: 'concept' }
    | { kind: 'bit_op' | 'mask'; visual: BitVisual }
    | { kind: 'quiz'; quiz: Quiz }
    | { kind: 'challenge'; challenge: Challenge }
    | { kind: 'match'; match: Match }
    | { kind: 'order'; order: Order }
    | { kind: 'asm' | 'asm_run'; asm: AsmTask }
    | { kind: 'code' | 'code_run'; program: CodeTask }
    | { kind: 'debug'; debug: DebugTask }
    | { kind: 'board'; board: BoardTask }
  )

export type LessonDetail = Omit<LessonSummary, 'stepIds' | 'gradedIds'> & { steps: LessonStep[] }

export type Term = {
  id: string
  term: string
  meaning: string
  /** Slug of the lesson that teaches it. */
  lesson: string
}
