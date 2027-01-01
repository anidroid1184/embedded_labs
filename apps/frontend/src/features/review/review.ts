import type { Unit } from '@/features/course/types'
import type { CompletedStep } from '@/features/student/types'

/** Days until an exercise comes back, by how many times in a row it was right. */
const INTERVALS = [1, 7, 16, 35, 90]
/** An exercise that was right the first time can wait longer. */
const FIRST_EASY = 4
const DAY = 86_400_000
const STORAGE_KEY = 'embedded_labs_reviews'

export type Review = {
  /** Times in a row it was right at the first try. */
  level: number
  /** ISO date */
  at: string
}
export type Reviews = Record<string, Review>

export type ReviewItem = {
  key: string
  lessonSlug: string
  lessonTitle: string
  stepId: string
  isDue: boolean
}

export const reviewKey = (lessonSlug: string, stepId: string) => `${lessonSlug}/${stepId}`

/** The exercises already solved, the most urgent first. */
export function reviewQueue(units: Unit[], progress: CompletedStep[], reviews: Reviews, now = Date.now()): ReviewItem[] {
  const lessons = new Map(units.flatMap((unit) => unit.lessons).map((lesson) => [lesson.slug, lesson]))
  return progress
    .flatMap(({ lessonSlug, stepId, attempts, completedAt }) => {
      const lesson = lessons.get(lessonSlug)
      if (!lesson?.gradedIds.includes(stepId)) return []
      const key = reviewKey(lessonSlug, stepId)
      const review = reviews[key]
      const wait = review
        ? INTERVALS[Math.min(review.level, INTERVALS.length - 1)]
        : attempts > 1 ? INTERVALS[0] : FIRST_EASY
      const due = Date.parse(review?.at ?? completedAt) + wait * DAY
      return [{ key, lessonSlug, lessonTitle: lesson.title, stepId, isDue: due <= now, due }]
    })
    .sort((a, b) => a.due - b.due)
    .map(({ due: _due, ...item }) => item)
}

/** A miss brings the exercise back tomorrow. */
export const nextReview = (before: Review | undefined, attempts: number, at = new Date()): Review => ({
  level: attempts === 1 ? (before?.level ?? 0) + 1 : 0,
  at: at.toISOString(),
})

export function readReviews(): Reviews {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return {}
    return Object.fromEntries(
      Object.entries(saved as Reviews).filter(
        ([, review]) => Number.isInteger(review?.level) && review.level >= 0 && !Number.isNaN(Date.parse(review.at)),
      ),
    )
  } catch {
    return {}
  }
}

export function saveReview(key: string, attempts: number): void {
  const reviews = readReviews()
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...reviews, [key]: nextReview(reviews[key], attempts) }))
}

export const clearReviews = () => localStorage.removeItem(STORAGE_KEY)
