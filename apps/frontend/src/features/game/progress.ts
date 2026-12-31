import type { LessonSummary, Unit } from '@/features/course/types'
import type { ArcadeGame, CompletedStep, Round } from '@/features/student/types'
import { dayKey, daysBefore } from './days'
import { missionsDone } from './missions'

export const XP_PER_STEP = 10
/** Extra for an exercise solved without a single mistake. */
export const XP_FIRST_TRY = 5
export const XP_PER_LESSON = 20
export const XP_PER_MISSION = 15

const stepKey = (lessonSlug: string, stepId: string) => `${lessonSlug}/${stepId}`

/** Tries each completed step took, by "lesson/step". */
export const completedKeys = (progress: CompletedStep[]) =>
  new Map(progress.map((item) => [stepKey(item.lessonSlug, item.stepId), item.attempts]))

export type Signal = 0 | 1 | 2 | 3

export type LessonState = {
  lesson: LessonSummary
  done: number
  total: number
  complete: boolean
  firstTry: number
  /** 3 when every exercise was right the first time, 2 from half of them, 0 until it is complete. */
  signal: Signal
}

export function lessonState(lesson: LessonSummary, completed: Map<string, number>): LessonState {
  const attempts = (id: string) => completed.get(stepKey(lesson.slug, id))
  const done = lesson.stepIds.filter((id) => attempts(id) !== undefined).length
  const firstTry = lesson.gradedIds.filter((id) => attempts(id) === 1).length
  const total = lesson.stepIds.length
  const complete = done === total

  let signal: Signal = 0
  if (complete) {
    if (firstTry === lesson.gradedIds.length) signal = 3
    else signal = firstTry * 2 >= lesson.gradedIds.length ? 2 : 1
  }
  return { lesson, done, total, complete, firstTry, signal }
}

/** Only the best round of each game counts each day, so repeating a game is for fun. */
export function arcadeXp(rounds: Round[]): number {
  const best = new Map<string, number>()
  for (const { game, score, playedAt } of rounds) {
    const key = `${dayKey(new Date(playedAt))}/${game}`
    best.set(key, Math.max(best.get(key) ?? 0, score))
  }
  return [...best.values()].reduce((sum, score) => sum + score, 0)
}

export const bestScore = (rounds: Round[], game?: ArcadeGame): number =>
  Math.max(0, ...rounds.filter((round) => !game || round.game === game).map(({ score }) => score))

/** Everything is derived from the completed steps and rounds, so it can never go out of sync. */
export function courseStats(units: Unit[], progress: CompletedStep[], rounds: Round[] = []) {
  const completed = completedKeys(progress)
  const lessons = units.flatMap((unit) => unit.lessons).map((item) => lessonState(item, completed))
  const steps = lessons.reduce((sum, state) => sum + state.done, 0)
  const firstTry = lessons.reduce((sum, state) => sum + state.firstTry, 0)
  const lessonsDone = lessons.filter((state) => state.complete).length
  return {
    lessons,
    steps,
    lessonsDone,
    lessonsTotal: lessons.length,
    xp:
      steps * XP_PER_STEP +
      firstTry * XP_FIRST_TRY +
      lessonsDone * XP_PER_LESSON +
      missionsDone(units, progress, rounds) * XP_PER_MISSION +
      arcadeXp(rounds),
    next: lessons.find((state) => !state.complete)?.lesson,
  }
}

const activeDays = (progress: CompletedStep[], rounds: Round[]) =>
  new Set([
    ...progress.map((item) => dayKey(new Date(item.completedAt))),
    ...rounds.map((item) => dayKey(new Date(item.playedAt))),
  ])

function daysInARow(days: Set<string>, last: Date): number {
  let count = 0
  while (days.has(dayKey(daysBefore(last, count)))) count += 1
  return count
}

/** Days in a row. Today not being done yet does not break it. */
export function streak(progress: CompletedStep[], rounds: Round[] = [], today = new Date()): number {
  const days = activeDays(progress, rounds)
  return daysInARow(days, days.has(dayKey(today)) ? today : daysBefore(today, 1))
}

export function bestStreak(progress: CompletedStep[], rounds: Round[]): number {
  const days = activeDays(progress, rounds)
  return Math.max(0, ...[...days].map((day) => daysInARow(days, new Date(`${day}T12:00`))))
}

/** The last days, oldest first. */
export function recentDays(
  progress: CompletedStep[],
  rounds: Round[],
  length: number,
  today = new Date(),
) {
  const days = activeDays(progress, rounds)
  return Array.from({ length }, (_, index) => {
    const date = daysBefore(today, length - 1 - index)
    return { date, active: days.has(dayKey(date)) }
  })
}
