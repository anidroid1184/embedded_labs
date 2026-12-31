import type { Locale } from '@/shared/i18n'

export const AVATARS = ['green', 'cyan', 'amber', 'red'] as const
export type Avatar = (typeof AVATARS)[number]

export const NAME_MAX_LENGTH = 40

export type Profile = {
  /** Empty until the student chooses one. */
  displayName: string
  avatar: Avatar
  locale: Locale
}

export type CompletedStep = {
  lessonSlug: string
  stepId: string
  /** Tries it took to get it right. 1 for steps that are only read. */
  attempts: number
  /** ISO date */
  completedAt: string
}

export const ARCADE_GAMES = ['bits', 'hex', 'ops'] as const
export type ArcadeGame = (typeof ARCADE_GAMES)[number]

export type Round = {
  game: ArcadeGame
  score: number
  /** ISO date. It also identifies the round. */
  playedAt: string
}

export type StudentData = { profile: Profile; progress: CompletedStep[]; rounds: Round[] }

/**
 * Where a student's data lives. The app only talks to this interface, so a new
 * service means a new implementation and no changes in the screens.
 */
export type StudentRepository = {
  load(): Promise<StudentData>
  saveProfile(profile: Profile): Promise<Profile>
  completeStep(step: Omit<CompletedStep, 'completedAt'>): Promise<CompletedStep[]>
  /** Adds saved progress to the current one. */
  importProgress(items: CompletedStep[]): Promise<CompletedStep[]>
  /** Adds arcade rounds, skipping the ones already saved. */
  addRounds(items: Round[]): Promise<Round[]>
  /** Erases everything. */
  remove(): Promise<void>
}
