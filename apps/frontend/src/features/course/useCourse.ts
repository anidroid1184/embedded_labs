import { useEffect, useState } from 'react'

import { useLocale } from '@/shared/i18n'
import { loadCourse } from './source'
import type { Unit } from './types'

export function useCourse(): { units: Unit[]; failed: boolean } {
  const { locale } = useLocale()
  const [units, setUnits] = useState<Unit[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadCourse(locale).then(
      (course) => {
        if (cancelled) return
        setUnits(course)
        setFailed(false)
      },
      () => {
        if (!cancelled) setFailed(true)
      },
    )
    return () => {
      cancelled = true
    }
  }, [locale])

  return { units, failed }
}
