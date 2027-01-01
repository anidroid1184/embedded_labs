import { beforeEach, describe, expect, it } from 'vitest'

import type { Unit } from '@/features/course/types'
import type { CompletedStep } from '@/features/student/types'
import { nextReview, readReviews, reviewQueue, saveReview } from './review'

const NOW = Date.parse('2027-01-20T12:00:00Z')
const ago = (days: number) => new Date(NOW - days * 86_400_000).toISOString()
const units = [{ lessons: [{ slug: 'a', title: 'A', gradedIds: ['hard', 'easy'], stepIds: ['read', 'hard', 'easy'] }] }] as unknown as Unit[]
const done = (stepId: string, attempts: number, days: number): CompletedStep => ({ lessonSlug: 'a', stepId, attempts, completedAt: ago(days) })
const due = (progress: CompletedStep[], reviews = {}) => reviewQueue(units, progress, reviews, NOW).filter((item) => item.isDue).map(({ stepId }) => stepId)

describe('review', () => {
  beforeEach(() => localStorage.clear())

  it('brings back first what took more tries, and never what is only read', () => {
    expect(due([done('read', 1, 30), done('easy', 1, 2), done('hard', 3, 2)])).toEqual(['hard'])
    expect(due([done('easy', 1, 5), done('hard', 3, 5)])).toEqual(['hard', 'easy'])
  })

  it('waits longer after each right answer and starts over after a miss', () => {
    const progress = [done('hard', 2, 60)]
    const once = nextReview(undefined, 1, new Date(NOW - 6 * 86_400_000))
    expect(due(progress, { 'a/hard': once })).toEqual([])
    expect(due(progress, { 'a/hard': { ...once, at: ago(8) } })).toEqual(['hard'])
    expect(nextReview(nextReview(once, 1), 1).level).toBe(3)
    expect(nextReview(once, 2).level).toBe(0)
  })

  it('remembers the dates, and survives damaged data', () => {
    saveReview('a/hard', 1)
    expect(readReviews()['a/hard'].level).toBe(1)
    localStorage.setItem('embedded_labs_reviews', '{"a/hard":{"level":"x"}}')
    expect(readReviews()).toEqual({})
  })
})
