import { beforeEach, describe, expect, it } from 'vitest'

import { browserRepository } from './browserRepository'
import { emptyStudent, fromBackup, toBackup } from './data'
import type { CompletedStep, Round } from './types'

const done = (lessonSlug: string, stepId: string, date = new Date()): CompletedStep => ({
  lessonSlug,
  stepId,
  attempts: 1,
  completedAt: date.toISOString(),
})

describe('browser repository', () => {
  beforeEach(() => localStorage.clear())

  it('keeps the first date of a step and its best attempt', async () => {
    await browserRepository.completeStep({ lessonSlug: 'a', stepId: '1', attempts: 3 })
    const [first] = (await browserRepository.load()).progress
    await browserRepository.completeStep({ lessonSlug: 'a', stepId: '1', attempts: 1 })
    const items = await browserRepository.completeStep({ lessonSlug: 'a', stepId: '1', attempts: 2 })
    expect(items).toEqual([{ ...first, attempts: 1 }])
  })

  it('saves a round once, even when it is sent twice', async () => {
    const round: Round = { game: 'hex', score: 7, playedAt: '2026-01-05T10:00:00.000Z' }
    await browserRepository.addRounds([round])
    await browserRepository.addRounds([round, { ...round, playedAt: '2026-01-04T10:00:00.000Z' }])
    const { rounds } = await browserRepository.load()
    expect(rounds.map((item) => item.playedAt.slice(0, 10))).toEqual(['2026-01-04', '2026-01-05'])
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
      rounds: [{ game: 'bits' as const, score: 12, playedAt: '2026-01-05T10:00:00.000Z' }],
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
      rounds: [{ game: 'chess', score: 1, playedAt: '2026-01-05' }, { game: 'ops', score: 9999, playedAt: '2026-01-05' }],
    })
    const data = fromBackup(text)
    expect(data?.profile.avatar).toBe('green')
    expect(data?.progress.map((item) => item.attempts)).toEqual([1])
    expect(data?.rounds.map((round) => round.score)).toEqual([200])
  })
})
