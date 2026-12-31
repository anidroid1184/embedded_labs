import {
  ARCADE_GAMES,
  AVATARS,
  NAME_MAX_LENGTH,
  type CompletedStep,
  type Profile,
  type Round,
  type StudentData,
} from './types'

const BACKUP_VERSION = 1
const MAX_SCORE = 200

export const emptyProfile = (): Profile => ({ displayName: '', avatar: 'green', locale: 'en' })

export const emptyStudent = (): StudentData => ({
  profile: emptyProfile(),
  progress: [],
  rounds: [],
})

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** Data can come from an old version or a pasted backup, so nothing is trusted. */
export function parseProfile(value: unknown): Profile {
  const raw = isObject(value) ? value : {}
  return {
    displayName:
      typeof raw.displayName === 'string' ? raw.displayName.trim().slice(0, NAME_MAX_LENGTH) : '',
    avatar: AVATARS.find((avatar) => avatar === raw.avatar) ?? 'green',
    locale: raw.locale === 'es' ? 'es' : 'en',
  }
}

/** ISO date, never in the future. */
function parseDate(value: unknown): string | null {
  const time = typeof value === 'string' ? Date.parse(value) : Number.NaN
  return Number.isNaN(time) ? null : new Date(Math.min(time, Date.now())).toISOString()
}

export function parseProgress(value: unknown): CompletedStep[] {
  if (!Array.isArray(value)) return []
  const items = value.flatMap((raw): CompletedStep[] => {
    if (!isObject(raw)) return []
    const { lessonSlug, stepId, attempts, completedAt } = raw
    if (typeof lessonSlug !== 'string' || typeof stepId !== 'string') return []
    const date = parseDate(completedAt)
    if (!date) return []
    return [
      {
        lessonSlug,
        stepId,
        attempts: Number.isInteger(attempts) && Number(attempts) >= 1 ? Number(attempts) : 1,
        completedAt: date,
      },
    ]
  })
  return mergeProgress([], items)
}

/** Backups made before the arcade have no rounds. */
export function parseRounds(value: unknown): Round[] {
  if (!Array.isArray(value)) return []
  const items = value.flatMap((raw): Round[] => {
    if (!isObject(raw)) return []
    const game = ARCADE_GAMES.find((item) => item === raw.game)
    const playedAt = parseDate(raw.playedAt)
    const score = Number(raw.score)
    if (!game || !playedAt || !Number.isInteger(score) || score < 0) return []
    return [{ game, score: Math.min(score, MAX_SCORE), playedAt }]
  })
  return mergeRounds([], items)
}

export function mergeRounds(saved: Round[], added: Round[]): Round[] {
  const byDate = new Map([...added, ...saved].map((round) => [round.playedAt, round]))
  return [...byDate.values()].sort((a, b) => a.playedAt.localeCompare(b.playedAt))
}

/** Keeps the first time a step was completed, and the best attempt. */
export function mergeProgress(saved: CompletedStep[], added: CompletedStep[]): CompletedStep[] {
  const byStep = new Map(saved.map((item) => [`${item.lessonSlug}/${item.stepId}`, item]))
  for (const item of added) {
    const key = `${item.lessonSlug}/${item.stepId}`
    const before = byStep.get(key)
    const attempts = Math.min(item.attempts, before?.attempts ?? item.attempts)
    byStep.set(key, { ...(before ?? item), attempts })
  }
  return [...byStep.values()]
}

export const parseStudent = (raw: Record<string, unknown>): StudentData => ({
  profile: parseProfile(raw.profile),
  progress: parseProgress(raw.progress),
  rounds: parseRounds(raw.rounds),
})

export const toBackup = (data: StudentData): string =>
  JSON.stringify({ app: 'embedded-labs', version: BACKUP_VERSION, ...data })

/** Returns null when the text is not one of our backups. */
export function fromBackup(text: string): StudentData | null {
  try {
    const raw: unknown = JSON.parse(text)
    if (!isObject(raw) || raw.app !== 'embedded-labs' || raw.version !== BACKUP_VERSION) return null
    return parseStudent(raw)
  } catch {
    return null
  }
}
