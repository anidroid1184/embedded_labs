import type { BitVisual } from '@/shared/bit-engine'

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

export type Unit = {
  slug: string
  title: string
  summary: string
  /** The bug that guards the unit test. */
  boss: string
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

type StepBase = {
  id: string
  title: string
  narration: string
  tip?: string
  code?: { language: 'c'; source: string }
  table?: StepTable
  register?: StepRegister
}

export type LessonStep = StepBase &
  (
    | { kind: 'concept' }
    | { kind: 'bit_op' | 'mask'; visual: BitVisual }
    | { kind: 'quiz'; quiz: Quiz }
    | { kind: 'challenge'; challenge: Challenge }
    | { kind: 'match'; match: Match }
    | { kind: 'order'; order: Order }
  )

export type LessonDetail = Omit<LessonSummary, 'stepIds' | 'gradedIds'> & { steps: LessonStep[] }
