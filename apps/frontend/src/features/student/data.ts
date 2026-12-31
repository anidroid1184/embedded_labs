import { AVATARS, NAME_MAX_LENGTH, type CompletedStep, type Profile, type StudentData } from './types'

const BACKUP_VERSION = 1

export const emptyProfile = (): Profile => ({ displayName: '', avatar: 'green', locale: 'en' })

export const emptyStudent = (): StudentData => ({ profile: emptyProfile(), progress: [] })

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

export function parseProgress(value: unknown): CompletedStep[] {
  if (!Array.isArray(value)) return []
  const items = value.flatMap((raw): CompletedStep[] => {
    if (!isObject(raw)) return []
    const { lessonSlug, stepId, attempts, completedAt } = raw
    if (typeof lessonSlug !== 'string' || typeof stepId !== 'string') return []
    const time = typeof completedAt === 'string' ? Date.parse(completedAt) : Number.NaN
    if (Number.isNaN(time)) return []
    return [
      {
        lessonSlug,
        stepId,
        attempts: Number.isInteger(attempts) && Number(attempts) >= 1 ? Number(attempts) : 1,
        completedAt: new Date(Math.min(time, Date.now())).toISOString(),
      },
    ]
  })
  return mergeProgress([], items)
}

/** The first time a step was completed is the one that counts. */
export function mergeProgress(saved: CompletedStep[], added: CompletedStep[]): CompletedStep[] {
  const byStep = new Map(saved.map((item) => [`${item.lessonSlug}/${item.stepId}`, item]))
  for (const item of added) {
    const key = `${item.lessonSlug}/${item.stepId}`
    if (!byStep.has(key)) byStep.set(key, item)
  }
  return [...byStep.values()]
}

export const toBackup = (data: StudentData): string =>
  JSON.stringify({ app: 'embedded-labs', version: BACKUP_VERSION, ...data })

/** Returns null when the text is not one of our backups. */
export function fromBackup(text: string): StudentData | null {
  try {
    const raw: unknown = JSON.parse(text)
    if (!isObject(raw) || raw.app !== 'embedded-labs' || raw.version !== BACKUP_VERSION) return null
    return { profile: parseProfile(raw.profile), progress: parseProgress(raw.progress) }
  } catch {
    return null
  }
}
