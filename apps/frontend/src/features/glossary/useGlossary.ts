import { useEffect, useState } from 'react'

import { loadGlossary } from '@/features/course/source'
import type { Term } from '@/features/course/types'
import { useLocale } from '@/shared/i18n'

/** The words of the course. Empty while they load, or if they could not be loaded. */
export function useGlossary(): Term[] {
  const { locale } = useLocale()
  const [terms, setTerms] = useState<Term[]>([])
  useEffect(() => {
    let isOld = false
    loadGlossary(locale).then(
      (found) => {
        if (!isOld) setTerms(found)
      },
      () => undefined,
    )
    return () => {
      isOld = true
    }
  }, [locale])
  return terms
}
