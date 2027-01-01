import { describe, expect, it } from 'vitest'

import type { Unit } from '@/features/course/types'
import type { CompletedStep, Round } from '@/features/student/types'
import { badges } from './badges'
import { levelFor } from './levels'
import { todayMissions } from './missions'
import { arcadeXp, bestStreak, completedKeys, courseStats, lessonState, recentDays, streak } from './progress'

const TODAY = new Date(2026, 0, 5, 12)

const done = (lessonSlug: string, stepId: string, attempts = 1, date = TODAY): CompletedStep => ({
  lessonSlug,
  stepId,
  attempts,
  completedAt: date.toISOString(),
})

const round = (game: Round['game'], score: number, date = TODAY): Round => ({
  game,
  score,
  playedAt: date.toISOString(),
})

const lesson = (slug: string, stepIds: string[], gradedIds: string[], kind: 'lesson' | 'test' = 'lesson') => ({
  id: slug,
  slug,
  kind,
  minutes: 1,
  title: slug,
  summary: '',
  stepIds,
  gradedIds,
})

const units: Unit[] = [
  {
    slug: 'u',
    title: '',
    summary: '',
    stage: 'Basics',
    links: [],
    boss: '',
    lessons: [lesson('a', ['1', '2', '3'], ['2', '3']), lesson('b', ['1'], ['1'], 'test')],
  },
]

describe('stats', () => {
  it('derives XP and the next lesson, ignoring steps that no longer exist', () => {
    // 3 steps, one exercise right on the first try, one lesson. No mission is complete
    const progress = [done('a', '1'), done('a', '2'), done('a', '3', 2), done('a', 'gone')]
    const stats = courseStats(units, progress)
    const missions = todayMissions(units, progress, [], TODAY).filter((item) => item.done).length
    expect(stats).toMatchObject({ steps: 3, lessonsDone: 1, lessonsTotal: 2 })
    expect(stats.xp).toBe(30 + 5 + 20 + missions * 15)
    expect(stats.next?.slug).toBe('b')
  })

  it('gives the signal of a lesson from the first tries', () => {
    const signal = (...attempts: number[]) => {
      const progress = attempts.map((n, index) => done('a', String(index + 1), n))
      return lessonState(units[0].lessons[0], completedKeys(progress)).signal
    }
    expect([signal(1, 1), signal(1, 3, 2), signal(1, 1, 2), signal(1, 1, 1)]).toEqual([0, 1, 2, 3])
  })

  it('counts the streak across a month and keeps it until today ends', () => {
    const today = new Date(2026, 2, 2, 8)
    const days = [new Date(2026, 1, 27, 23), new Date(2026, 1, 28, 1), new Date(2026, 2, 1, 12)]
    const progress = days.map((date, index) => done('a', String(index), 1, date))
    expect(streak(progress, [], today)).toBe(3)
    expect(streak(progress, [round('bits', 1, today)], today)).toBe(4)
    expect(streak(progress, [], new Date(2026, 2, 3))).toBe(0)
    expect(bestStreak(progress, [])).toBe(3)
    expect(recentDays(progress, [], 4, today).map((day) => day.active)).toEqual([true, true, true, false])
  })
})

describe('arcade', () => {
  it('turns only the best round of each game and day into XP', () => {
    const yesterday = new Date(2026, 0, 4)
    const rounds = [round('bits', 4), round('bits', 9), round('hex', 3), round('bits', 5, yesterday)]
    expect(arcadeXp(rounds)).toBe(9 + 3 + 5)
  })
})

describe('levels', () => {
  it('doubles the XP needed for each level', () => {
    expect(levelFor(127)).toMatchObject({ number: 1, name: 'Bit' })
    expect(levelFor(128)).toMatchObject({ number: 2, name: 'Nibble', fill: 0 })
    expect(levelFor(384).fill).toBe(0.5)
    expect(levelFor(99_999)).toMatchObject({ next: undefined, fill: 1 })
  })
})

describe('missions', () => {
  it('has one of each group every day and never goes past the goal', () => {
    const progress = [1, 2, 3].map((id) => done('a', String(id)))
    let completed = 0
    for (let day = 0; day < 6; day += 1) {
      const today = new Date(2026, 0, 5 + day, 12)
      const list = todayMissions(
        units,
        [1, 2, 3].map((id) => done('a', String(id), 1, today)),
        [round('ops', 50, today)],
        today,
      )
      expect(list).toHaveLength(3)
      for (const mission of list) expect(mission.value).toBeLessThanOrEqual(mission.goal)
      completed += list.filter((mission) => mission.done).length
    }
    // The lesson (2 days), 2 first tries (3), one round (2) and 15 points (2)
    expect(completed).toBe(9)
    const tomorrow = new Date(2026, 0, 6)
    expect(todayMissions(units, progress, [], tomorrow).every((item) => item.value === 0)).toBe(true)
  })
})

describe('badges', () => {
  it('are earned from what the student did', () => {
    const earned = (progress: CompletedStep[], rounds: Round[] = []) =>
      badges(units, progress, rounds).filter((badge) => badge.earned).map((badge) => badge.id)
    expect(earned([])).toEqual([])
    expect(earned([done('b', '1')], [round('bits', 20)])).toEqual(['firstStep', 'signal1', 'boss1', 'bosses', 'arcade16'])
    expect(earned([done('a', '1', 1, new Date(2026, 0, 5, 2))])).toContain('night')
  })
})
