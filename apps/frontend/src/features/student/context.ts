import { createContext, useContext } from 'react'

import type { Backend } from '@/shared/api'
import type { CompletedStep, Profile, StudentData } from './types'

export type StudentContextValue = StudentData & {
  ready: boolean
  /** Where the data is being saved. */
  backend: Backend
  /** The last load or save failed. */
  failed: boolean
  /** All of these resolve to false when the data could not be saved. */
  saveProfile: (profile: Profile) => Promise<boolean>
  completeStep: (step: Omit<CompletedStep, 'completedAt'>) => Promise<boolean>
  restore: (data: StudentData) => Promise<boolean>
  remove: () => Promise<boolean>
}

export const StudentContext = createContext<StudentContextValue | null>(null)

export function useStudent(): StudentContextValue {
  const value = useContext(StudentContext)
  if (!value) throw new Error('useStudent must be used within StudentProvider')
  return value
}
