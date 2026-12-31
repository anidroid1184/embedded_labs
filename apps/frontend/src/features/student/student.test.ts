import { beforeEach, describe, expect, it } from 'vitest'

import type { Unit } from '@/features/course/types'
import { browserRepository } from './browserRepository'
import { emptyStudent, fromBackup, toBackup } from './data'
import { courseStats, recentDays, streak } from '@/features/game/progress'
import type { CompletedStep } from './types'

const done = (lessonSlug: string, stepId: string, date = new Date()): CompletedStep => ({
  lessonSlug,
  stepId,
  attempts: 1,
  completedAt: date.toISOString(),
})

const lesson = (slug: string, stepIds: string[]) => ({
  id: slug,
  slug,
  kind: 'lesson' as const,
  minutes: 1,
  title: slug,
  summary: '',
  stepIds,
})

const units: Unit[] = [
  { slug: 'u', title: '', summary: '', lessons: [lesson('a', ['1', '2']), lesson('b', ['1'])] },
]

describe('stats', () => {
  it('derives XP and the next lesson, ignoring steps that no longer exist', () => {
    const stats = courseStats(units, [done('a', '1'), done('a', '2'), done('a', 'gone')])
    expect(stats).toMatchObject({ steps: 2, lessonsDone: 1, lessonsTotal: 2, xp: 40 })
    expect(stats.next?.slug).toBe('b')
  })

  it('has no next lesson at the end', () => {
    expect(courseStats(units, [done('a', '1'), done('a', '2'), done('b', '1')]).next).toBeUndefined()
  })

  it('counts the streak across a month and keeps it until today ends', () => {
    const today = new Date(2026, 2, 2, 8)
    const days = [new Date(2026, 1, 27, 23), new Date(2026, 1, 28, 1), new Date(2026, 2, 1, 12)]
    const progress = days.map((date, index) => done('a', String(index), date))
    expect(streak(progress, today)).toBe(3)
    expect(streak(progress, new Date(2026, 2, 3))).toBe(0)
    expect(recentDays(progress, 4, today).map((day) => day.active)).toEqual([true, true, true, false])
  })
})

describe('browser repository', () => {
  beforeEach(() => localStorage.clear())

  it('keeps the first completion of a step', async () => {
    await browserRepository.completeStep({ lessonSlug: 'a', stepId: '1', attempts: 3 })
    const items = await browserRepository.completeStep({ lessonSlug: 'a', stepId: '1', attempts: 1 })
    expect(items).toHaveLength(1)
    expect(items[0].attempts).toBe(3)
  })

  it('converts the progress saved by v0.2', async () => {
    const old = [
      { lessonSlug: 'bitwise-basics', stepId: 'step-and', completed: true },
      { lessonSlug: 'bitwise-basics', stepId: 'step-or', completed: false },
    ]
    localStorage.setItem('embedded_labs_progress', JSON.stringify(old))
    const { progress } = await browserRepository.load()
    expect(progress.map((item) => item.stepId)).toEqual(['step-and'])
  })

  it('starts empty when the saved data is damaged', async () => {
    localStorage.setItem('embedded_labs_student', '{broken')
    expect(await browserRepository.load()).toEqual(emptyStudent())
  })
})

describe('backup', () => {
  it('goes out and back', () => {
    const data = {
      profile: { displayName: 'Ada', avatar: 'cyan' as const, locale: 'es' as const },
      progress: [done('a', '1')],
    }
    expect(fromBackup(toBackup(data))).toEqual(data)
  })

  it('refuses other texts and drops broken items', () => {
    expect(fromBackup('hello')).toBeNull()
    expect(fromBackup('{"app":"other"}')).toBeNull()
    const text = JSON.stringify({
      app: 'embedded-labs',
      version: 1,
      profile: { avatar: 'plaid' },
      progress: [{ lessonSlug: 'a' }, null, { ...done('a', '1'), attempts: -4 }],
    })
    const data = fromBackup(text)
    expect(data?.profile.avatar).toBe('green')
    expect(data?.progress.map((item) => item.attempts)).toEqual([1])
  })
})
