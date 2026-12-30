import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'

import { useLocale } from '../../i18n'
import type { LessonDetail } from '../../lib/course/types'
import { useCourse } from '../../lib/course/useCourse'
import { completedKeys, courseStats, lessonState } from '../../lib/student/stats'
import { useStudent } from '../../student/context'
import { UnitRegister } from '../path/UnitRegister'

export function LessonDone({ lesson }: { lesson: LessonDetail }) {
  const { t } = useLocale()
  const { progress } = useStudent()
  const { units } = useCourse()
  const { next, xp } = courseStats(units, progress)
  const completed = completedKeys(progress)
  const unit = units.find((item) => item.lessons.some(({ slug }) => slug === lesson.slug))
  const bits = unit?.lessons.map((item) => lessonState(item, completed).complete) ?? []

  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <main className="lesson-done" data-testid="lesson-done">
      <h1 ref={heading} tabIndex={-1}>
        {lesson.kind === 'test' ? t('done.testTitle') : t('done.title')}
      </h1>
      <p>{t('done.body')}</p>
      {unit ? (
        <div className="lesson-done__unit">
          <span>{unit.title}</span>
          <UnitRegister
            bits={bits}
            label={t('path.progress', { done: bits.filter(Boolean).length, total: bits.length })}
          />
        </div>
      ) : null}
      <p className="lesson-done__xp">{t('done.xp', { n: xp })}</p>
      <div className="home__actions">
        {next ? (
          <Link className="btn btn--primary" to={`/lessons/${next.slug}`} data-testid="next-lesson">
            {t('done.next', { title: next.title })}
          </Link>
        ) : units.length > 0 ? (
          <p>{t('done.course')}</p>
        ) : null}
        <Link className="btn btn--ghost" to="/">
          {t('done.path')}
        </Link>
      </div>
    </main>
  )
}
