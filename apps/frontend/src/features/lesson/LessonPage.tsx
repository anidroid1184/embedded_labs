import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { LessonPlayer } from './LessonPlayer'
import { useLocale } from '@/shared/i18n'
import { loadLesson } from '@/features/course/source'
import type { LessonDetail } from '@/features/course/types'
import { useStudent } from '@/features/student/context'

export function LessonPage() {
  const { slug = '' } = useParams()
  const { locale, t } = useLocale()
  const { ready } = useStudent()
  const [lesson, setLesson] = useState<LessonDetail | null>(null)
  const [failedSlug, setFailedSlug] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    loadLesson(slug, locale).then(
      (data) => {
        if (cancelled) return
        setLesson(data)
        setFailedSlug(null)
      },
      () => {
        if (!cancelled) setFailedSlug(slug)
      },
    )
    return () => {
      cancelled = true
    }
  }, [slug, locale])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [slug])

  // While a new lesson loads, the previous one is still in state
  const current = lesson?.slug === slug ? lesson : null

  return (
    <div className="page-shell">
      <Link className="back-link" to="/">
        {t('lesson.back')}
      </Link>
      {failedSlug === slug ? (
        <p className="error" role="alert">
          {t('lesson.loadError')}
        </p>
      ) : current && ready ? (
        <LessonPlayer key={slug} lesson={current} />
      ) : (
        <p>{t('lesson.loading')}</p>
      )}
    </div>
  )
}
