import { useEffect, useRef, useState } from 'react'

import { useLocale } from '@/shared/i18n'
import type { LessonDetail, LessonStep } from '@/features/course/types'
import { completedKeys } from '@/features/game/progress'
import { useStudent } from '@/features/student/context'
import { BitPlayer } from '@/features/lesson/steps/BitPlayer'
import { ChallengeStep } from '@/features/lesson/steps/ChallengeStep'
import { LessonDone } from './LessonDone'
import { QuizStep } from '@/features/lesson/steps/QuizStep'
import { StepExtras } from '@/features/lesson/steps/StepExtras'

const needsAnswer = (step: LessonStep) => step.kind === 'quiz' || step.kind === 'challenge'

export function LessonPlayer({ lesson }: { lesson: LessonDetail }) {
  const { t } = useLocale()
  const { progress, completeStep, failed } = useStudent()
  const completed = completedKeys(progress)
  const isDone = (step: LessonStep) => completed.has(`${lesson.slug}/${step.id}`)

  // Come back to where the student left off
  const [stepIndex, setStepIndex] = useState(() => {
    const pending = lesson.steps.findIndex((step) => !isDone(step))
    return pending === -1 ? 0 : pending
  })
  const [finished, setFinished] = useState(false)
  const [saving, setSaving] = useState(false)

  const heading = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    heading.current?.focus()
  }, [stepIndex])

  const step = lesson.steps[stepIndex]
  const isLast = stepIndex === lesson.steps.length - 1
  const blocked = needsAnswer(step) && !isDone(step)

  async function save(attempts: number) {
    if (isDone(step)) return true
    setSaving(true)
    const saved = await completeStep({ lessonSlug: lesson.slug, stepId: step.id, attempts })
    setSaving(false)
    return saved
  }

  async function next() {
    if (!(await save(1))) return
    if (!isLast) {
      setStepIndex(stepIndex + 1)
      return
    }
    // Steps can be opened in any order, so some may still be pending
    const pending = lesson.steps.findIndex((item) => item !== step && !isDone(item))
    if (pending === -1) setFinished(true)
    else setStepIndex(pending)
  }

  if (finished) return <LessonDone lesson={lesson} />

  return (
    <div className="player">
      <aside className="player__rail">
        <p className="eyebrow">{lesson.kind === 'test' ? t('player.test') : t('player.lesson')}</p>
        <h1>{lesson.title}</h1>
        <p className="player__summary">{lesson.summary}</p>
        <ol className="step-list" aria-label={t('player.steps')}>
          {lesson.steps.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                className={`step-list__item${index === stepIndex ? ' is-active' : ''}${isDone(item) ? ' is-done' : ''}`}
                aria-current={index === stepIndex ? 'step' : undefined}
                onClick={() => setStepIndex(index)}
                data-testid={`step-nav-${item.id}`}
              >
                <span className="step-list__bit" aria-hidden="true">
                  {isDone(item) ? 1 : 0}
                </span>
                <span className="step-list__title">{item.title}</span>
                {isDone(item) ? <span className="visually-hidden">{t('player.done')}</span> : null}
              </button>
            </li>
          ))}
        </ol>
      </aside>

      <main className="player__stage">
        <header className="player__stage-header">
          <p className="player__position" data-testid="step-position">
            {t('player.position', { n: stepIndex + 1, total: lesson.steps.length })}
          </p>
          <h2 ref={heading} tabIndex={-1}>
            {step.title}
          </h2>
          <p>{step.narration}</p>
        </header>

        <StepExtras step={step} />
        {step.kind === 'bit_op' || step.kind === 'mask' ? (
          <BitPlayer key={step.id} visual={step.visual} />
        ) : null}
        {step.kind === 'quiz' ? (
          <QuizStep key={step.id} quiz={step.quiz} onSolved={save} />
        ) : null}
        {step.kind === 'challenge' ? (
          <ChallengeStep key={step.id} challenge={step.challenge} onSolved={save} />
        ) : null}
        {step.tip ? (
          <p className="step-tip">
            <strong>{t('player.tip')}</strong> {step.tip}
          </p>
        ) : null}

        {failed ? (
          <p className="error" role="alert">
            {t('player.saveError')}
          </p>
        ) : null}

        <footer className="player__nav">
          <button
            type="button"
            className="btn btn--ghost"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex(stepIndex - 1)}
          >
            {t('player.prev')}
          </button>
          {blocked ? <p>{t('player.solveFirst')}</p> : null}
          <button
            type="button"
            className="btn btn--primary"
            disabled={blocked || saving}
            onClick={() => void next()}
            data-testid="btn-next"
          >
            {isLast ? t('player.finish') : t('player.next')}
          </button>
        </footer>
      </main>
    </div>
  )
}
