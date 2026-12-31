import { ApiError, requestJson } from '@/shared/api'
import { clearBrowserData, readBrowserData } from './browserRepository'
import { emptyStudent, parseProfile } from './data'
import type { CompletedStep, Profile, StudentRepository } from './types'

const STUDENT_ID_KEY = 'embedded_labs_guest_id'

function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  return requestJson<T>(`/api/v1${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Guest-Id': localStorage.getItem(STUDENT_ID_KEY) ?? '',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

type ProgressResponse = { items: CompletedStep[] }

/** Sends what was saved in this browser before the server was available. */
async function uploadBrowserData(): Promise<void> {
  const { progress } = readBrowserData()
  if (progress.length > 0) {
    await request('POST', '/progress/import', { items: progress })
  }
  clearBrowserData()
}

async function createStudent(profile: Profile): Promise<void> {
  const { id } = await request<{ id: string }>('POST', '/students', profile)
  localStorage.setItem(STUDENT_ID_KEY, id)
  await uploadBrowserData()
}

let creating: Promise<void> | undefined

/** Visitors get a row in the database only when they have something to save. */
async function ensureStudent(profile = readBrowserData().profile): Promise<void> {
  if (localStorage.getItem(STUDENT_ID_KEY)) return
  creating ??= createStudent(profile).finally(() => {
    creating = undefined
  })
  await creating
}

export const apiRepository: StudentRepository = {
  async load() {
    if (!localStorage.getItem(STUDENT_ID_KEY)) {
      const saved = readBrowserData()
      if (saved.progress.length === 0) return saved
      await ensureStudent()
    }
    try {
      const profile = parseProfile(await request('GET', '/students/me'))
      await uploadBrowserData()
      const { items } = await request<ProgressResponse>('GET', '/progress')
      return { profile, progress: items }
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error
      localStorage.removeItem(STUDENT_ID_KEY) // the server no longer knows this student
      return emptyStudent()
    }
  },
  async saveProfile(profile) {
    await ensureStudent(profile)
    return parseProfile(await request('PUT', '/students/me', profile))
  },
  async completeStep(step) {
    await ensureStudent()
    return (await request<ProgressResponse>('PUT', '/progress', step)).items
  },
  async importProgress(items) {
    await ensureStudent()
    return (await request<ProgressResponse>('POST', '/progress/import', { items })).items
  },
  async remove() {
    if (localStorage.getItem(STUDENT_ID_KEY)) await request('DELETE', '/students/me')
    localStorage.removeItem(STUDENT_ID_KEY)
    clearBrowserData()
  },
}
