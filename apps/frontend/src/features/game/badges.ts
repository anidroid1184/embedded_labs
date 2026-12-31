import type { Unit } from '@/features/course/types'
import type { CompletedStep, Round } from '@/features/student/types'
import { bestScore, bestStreak, courseStats } from './progress'
import type { Sprite } from './sprites'

const SPRITES = {
  firstStep: [0x18, 0x38, 0x18, 0x18, 0x18, 0x18, 0x7e, 0x00],
  steps64: [0x24, 0xff, 0x42, 0xdb, 0xdb, 0x42, 0xff, 0x24],
  steps256: [0xff, 0x81, 0xbd, 0xa5, 0xa5, 0xbd, 0x81, 0xff],
  signal1: [0x18, 0x3c, 0x3c, 0x7e, 0x7e, 0x24, 0x24, 0x24],
  signal16: [0x18, 0x18, 0xff, 0x7e, 0x3c, 0x7e, 0x66, 0x42],
  streak4: [0x10, 0x18, 0x38, 0x7c, 0x7e, 0x66, 0x7e, 0x3c],
  streak8: [0x1e, 0x3c, 0x78, 0xfe, 0x1c, 0x38, 0x60, 0x40],
  boss1: [0x81, 0x42, 0x24, 0x18, 0x18, 0xa5, 0x42, 0xa1],
  bosses: [0xdb, 0xdb, 0xff, 0x7e, 0x7e, 0x3c, 0x7e, 0x7e],
  arcade16: [0x00, 0x3c, 0x7e, 0xdb, 0x8d, 0xff, 0x66, 0x42],
  arcadeAll: [0x18, 0x3c, 0x18, 0x18, 0x18, 0x7e, 0xff, 0xff],
  night: [0x3c, 0x78, 0xf0, 0xf0, 0xf1, 0x7b, 0x7e, 0x3c],
} satisfies Record<string, Sprite>

export type BadgeId = keyof typeof SPRITES
export type Badge = { id: BadgeId; sprite: Sprite; value: number; goal: number; earned: boolean }

const isNight = (iso: string) => new Date(iso).getHours() < 5

export function badges(units: Unit[], progress: CompletedStep[], rounds: Round[]): Badge[] {
  const { lessons, steps } = courseStats(units, progress, rounds)
  const perfect = lessons.filter((state) => state.signal === 3).length
  const bosses = lessons.filter((state) => state.complete && state.lesson.kind === 'test').length
  const days = bestStreak(progress, rounds)
  const games = new Set(rounds.map((round) => round.game)).size
  const night = progress.some((item) => isNight(item.completedAt)) ? 1 : 0

  const all: Array<[BadgeId, number, number]> = [
    ['firstStep', steps, 1],
    ['steps64', steps, 64],
    ['steps256', steps, 256],
    ['signal1', perfect, 1],
    ['signal16', perfect, 16],
    ['boss1', bosses, 1],
    ['bosses', bosses, units.length || 1],
    ['streak4', days, 4],
    ['streak8', days, 8],
    ['arcade16', bestScore(rounds), 16],
    ['arcadeAll', games, 3],
    ['night', night, 1],
  ]
  return all.map(([id, value, goal]) => ({
    id,
    sprite: SPRITES[id],
    value: Math.min(value, goal),
    goal,
    earned: value >= goal,
  }))
}
