import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'

import { useLocale } from '@/shared/i18n'
import { playSound } from '@/shared/sound'
import type { LessonDetail } from '@/features/course/types'
import { UnitRegister } from '@/features/course/UnitRegister'
import { Confetti } from '@/features/game/Confetti'
import { Mascot } from '@/features/game/Mascot'
import { Meter } from '@/features/game/Meter'
import { completedKeys, courseStats, lessonState } from '@/features/game/progress'
import { Signal } from '@/features/game/Signal'
import { useGame } from '@/features/game/useGame'
import { useStudent } from '@/features/student/context'
import type { CompletedStep } from '@/features/student/types'

type LessonDoneProps = { lesson: LessonDetail; startProgress: CompletedStep[] }

export function LessonDone({ lesson, startProgress }: LessonDoneProps) {
  const { t } = useLocale()
  const { progress, rounds } = useStudent()
  const { units, stats, level } = useGame()
  const { next } = stats
  const completed = completedKeys(progress)
  const unit = units.find((item) => item.lessons.some(({ slug }) => slug === lesson.slug))
  const states = unit?.lessons.map((item) => lessonState(item, completed)) ?? []
  const bits = states.map((state) => state.complete)
  const signal = states.find((state) => state.lesson.slug === lesson.slug)?.signal ?? 0
  const gained = stats.xp - courseStats(units, startProgress, rounds).xp

  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
    playSound('done')
  }, [])

  return (
    <main className="lesson-done" data-testid="lesson-done">
      <Confetti />
      <Mascot mood="happy" />
      <h1 ref={heading} tabIndex={-1}>
        {lesson.kind === 'test' && unit ? t('done.boss', { name: unit.boss }) : t('done.title')}
      </h1>
      <Signal level={signal} large />
      <p>{signal === 3 ? t('done.perfect') : t('done.improve')}</p>
      <p className="lesson-done__xp">
        {gained > 0 ? <strong>{t('done.gained', { n: gained })}</strong> : null}
        <span>{t('level.name', { n: level.number, name: level.name })}</span>
      </p>
      <Meter value={Math.round(level.fill * 100)} max={100} label={t('level.progress')} />
      {unit ? (
        <div className="lesson-done__unit">
          <span>{unit.title}</span>
          <UnitRegister
            bits={bits}
            label={t('path.progress', { done: bits.filter(Boolean).length, total: bits.length })}
          />
        </div>
      ) : null}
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
