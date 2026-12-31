import type { Unit } from '@/features/course/types'
import type { CompletedStep, Round } from '@/features/student/types'
import { dayKey } from './days'

export type MissionKind = 'steps' | 'firstTry' | 'lessons' | 'rounds' | 'points'
type Goal = { kind: MissionKind; goal: number }
export type Mission = Goal & { value: number; done: boolean }

/** One mission of each group a day. The day decides which, the same for everyone. */
const GROUPS: Goal[][] = [
  [
    { kind: 'steps', goal: 6 },
    { kind: 'lessons', goal: 1 },
    { kind: 'steps', goal: 10 },
  ],
  [
    { kind: 'firstTry', goal: 2 },
    { kind: 'firstTry', goal: 4 },
  ],
  [
    { kind: 'rounds', goal: 1 },
    { kind: 'points', goal: 15 },
    { kind: 'rounds', goal: 3 },
  ],
]

const DAY = 86_400_000

const goalsFor = (day: string): Goal[] => {
  const number = Math.floor(Date.parse(day) / DAY)
  return GROUPS.map((group) => group[number % group.length])
}

type Tally = Record<MissionKind, number>
const emptyTally = (): Tally => ({ steps: 0, firstTry: 0, lessons: 0, rounds: 0, points: 0 })

function tallyByDay(units: Unit[], progress: CompletedStep[], rounds: Round[]) {
  const days = new Map<string, Tally>()
  const at = (iso: string) => {
    const key = dayKey(new Date(iso))
    const tally = days.get(key) ?? emptyTally()
    days.set(key, tally)
    return tally
  }

  const saved = new Map(progress.map((item) => [`${item.lessonSlug}/${item.stepId}`, item]))
  for (const lesson of units.flatMap((unit) => unit.lessons)) {
    const items = lesson.stepIds.flatMap((id) => saved.get(`${lesson.slug}/${id}`) ?? [])
    for (const item of items) {
      const tally = at(item.completedAt)
      tally.steps += 1
      if (item.attempts === 1 && lesson.gradedIds.includes(item.stepId)) tally.firstTry += 1
    }
    if (items.length === lesson.stepIds.length) {
      // A lesson belongs to the day of its last step
      at(items.map((item) => item.completedAt).reduce((a, b) => (a > b ? a : b))).lessons += 1
    }
  }
  for (const round of rounds) {
    const tally = at(round.playedAt)
    tally.rounds += 1
    tally.points += round.score
  }
  return days
}

const missionsOf = (day: string, tally: Tally): Mission[] =>
  goalsFor(day).map(({ kind, goal }) => {
    const value = Math.min(tally[kind], goal)
    return { kind, goal, value, done: value === goal }
  })

export function todayMissions(
  units: Unit[],
  progress: CompletedStep[],
  rounds: Round[],
  today = new Date(),
): Mission[] {
  const day = dayKey(today)
  return missionsOf(day, tallyByDay(units, progress, rounds).get(day) ?? emptyTally())
}

/** Missions completed since the first day. */
export function missionsDone(units: Unit[], progress: CompletedStep[], rounds: Round[]): number {
  return [...tallyByDay(units, progress, rounds)]
    .flatMap(([day, tally]) => missionsOf(day, tally))
    .filter((mission) => mission.done).length
}
