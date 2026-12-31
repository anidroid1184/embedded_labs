import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { getBackend, type Backend } from '@/shared/api'
import { apiRepository } from './apiRepository'
import { browserRepository } from './browserRepository'
import { emptyStudent } from './data'
import type { StudentRepository } from './types'
import { StudentContext, type StudentContextValue } from './context'

const repositories: Record<Backend, StudentRepository> = {
  api: apiRepository,
  browser: browserRepository,
}

export function StudentProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(emptyStudent)
  const [backend, setBackend] = useState<Backend>('browser')
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [earnings, setEarnings] = useState(0)

  const run = useCallback(async (action: (repository: StudentRepository) => Promise<void>) => {
    try {
      await action(repositories[await getBackend()])
      setFailed(false)
      return true
    } catch (error) {
      console.error(error)
      setFailed(true)
      return false
    }
  }, [])

  useEffect(() => {
    void getBackend().then(setBackend)
    void run(async (repository) => setData(await repository.load())).then(() => setReady(true))
  }, [run])

  const value = useMemo<StudentContextValue>(
    () => ({
      ...data,
      ready,
      backend,
      failed,
      earnings,
      saveProfile: (profile) =>
        run(async (repository) => {
          const saved = await repository.saveProfile(profile)
          setData((current) => ({ ...current, profile: saved }))
        }),
      completeStep: (step) =>
        run(async (repository) => {
          const progress = await repository.completeStep(step)
          setData((current) => ({ ...current, progress }))
          setEarnings((count) => count + 1)
        }),
      addRound: (round) =>
        run(async (repository) => {
          const rounds = await repository.addRounds([
            { ...round, playedAt: new Date().toISOString() },
          ])
          setData((current) => ({ ...current, rounds }))
          setEarnings((count) => count + 1)
        }),
      restore: (backup) =>
        run(async (repository) => {
          const profile = await repository.saveProfile(backup.profile)
          const progress = await repository.importProgress(backup.progress)
          const rounds = await repository.addRounds(backup.rounds)
          setData({ profile, progress, rounds })
        }),
      remove: () =>
        run(async (repository) => {
          await repository.remove()
          setData(emptyStudent())
        }),
    }),
    [data, ready, backend, failed, earnings, run],
  )

  return <StudentContext.Provider value={value}>{children}</StudentContext.Provider>
}
