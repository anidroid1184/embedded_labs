import { clearReviews } from '@/features/review/review'
import {
  emptyStudent,
  mergeProgress,
  mergeRounds,
  parseProfile,
  parseProgress,
  parseStudent,
} from './data'
import type { StudentData, StudentRepository } from './types'

const STUDENT_KEY = 'embedded_labs_student'
/** v0.2 saved only a list of { lessonSlug, stepId, completed }. */
const V02_PROGRESS_KEY = 'embedded_labs_progress'

function readV02(): StudentData {
  const saved: unknown = JSON.parse(localStorage.getItem(V02_PROGRESS_KEY) ?? '[]')
  const completedAt = new Date().toISOString()
  const items = Array.isArray(saved) ? saved.filter((item) => item?.completed === true) : []
  return {
    ...emptyStudent(),
    progress: parseProgress(items.map((item) => ({ ...item, completedAt }))),
  }
}

export function readBrowserData(): StudentData {
  try {
    const saved = localStorage.getItem(STUDENT_KEY)
    if (saved === null) return readV02()
    return parseStudent(JSON.parse(saved) as Record<string, unknown>)
  } catch {
    return emptyStudent()
  }
}

export function clearBrowserData(): void {
  localStorage.removeItem(STUDENT_KEY)
  localStorage.removeItem(V02_PROGRESS_KEY)
}

function update(change: (data: StudentData) => StudentData): StudentData {
  // Read again before writing: another tab may have saved something
  const data = change(readBrowserData())
  localStorage.setItem(STUDENT_KEY, JSON.stringify(data))
  return data
}

export const browserRepository: StudentRepository = {
  async load() {
    return readBrowserData()
  },
  async saveProfile(profile) {
    return update((data) => ({ ...data, profile: parseProfile(profile) })).profile
  },
  async completeStep(step) {
    return this.importProgress([{ ...step, completedAt: new Date().toISOString() }])
  },
  async importProgress(items) {
    return update((data) => ({ ...data, progress: mergeProgress(data.progress, items) })).progress
  },
  async addRounds(items) {
    return update((data) => ({ ...data, rounds: mergeRounds(data.rounds, items) })).rounds
  },
  async remove() {
    clearReviews()
    clearBrowserData()
  },
}
