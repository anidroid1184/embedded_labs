import type { LessonSummary, Unit } from '@/features/course/types'
import type { CompletedStep } from '@/features/student/types'

export const XP_PER_STEP = 10
export const XP_PER_LESSON = 20

const stepKey = (lessonSlug: string, stepId: string) => `${lessonSlug}/${stepId}`

export const completedKeys = (progress: CompletedStep[]) =>
  new Set(progress.map((item) => stepKey(item.lessonSlug, item.stepId)))

export type LessonState = { lesson: LessonSummary; done: number; total: number; complete: boolean }

export function lessonState(lesson: LessonSummary, completed: Set<string>): LessonState {
  const done = lesson.stepIds.filter((id) => completed.has(stepKey(lesson.slug, id))).length
  return { lesson, done, total: lesson.stepIds.length, complete: done === lesson.stepIds.length }
}

/** Everything is derived from the completed steps, so it can never go out of sync. */
export function courseStats(units: Unit[], progress: CompletedStep[]) {
  const completed = completedKeys(progress)
  const lessons = units.flatMap((unit) => unit.lessons).map((item) => lessonState(item, completed))
  const steps = lessons.reduce((sum, state) => sum + state.done, 0)
  const lessonsDone = lessons.filter((state) => state.complete).length
  return {
    steps,
    lessonsDone,
    lessonsTotal: lessons.length,
    xp: steps * XP_PER_STEP + lessonsDone * XP_PER_LESSON,
    next: lessons.find((state) => !state.complete)?.lesson,
  }
}

/** Local calendar day, as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function daysBefore(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - days)
}

const activeDays = (progress: CompletedStep[]) =>
  new Set(progress.map((item) => dayKey(new Date(item.completedAt))))

/** Days in a row. Today not being done yet does not break it. */
export function streak(progress: CompletedStep[], today = new Date()): number {
  const days = activeDays(progress)
  let offset = days.has(dayKey(today)) ? 0 : 1
  let count = 0
  while (days.has(dayKey(daysBefore(today, offset)))) {
    count += 1
    offset += 1
  }
  return count
}

/** The last days, oldest first. */
export function recentDays(progress: CompletedStep[], length: number, today = new Date()) {
  const days = activeDays(progress)
  return Array.from({ length }, (_, index) => {
    const date = daysBefore(today, length - 1 - index)
    return { date, active: days.has(dayKey(date)) }
  })
}
