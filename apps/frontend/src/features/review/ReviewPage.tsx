import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { loadLesson } from '@/features/course/source'
import type { LessonStep } from '@/features/course/types'
import { useCourse } from '@/features/course/useCourse'
import { Mascot } from '@/features/game/Mascot'
import { StepBody } from '@/features/lesson/StepBody'
import { useStudent } from '@/features/student/context'
import { useLocale } from '@/shared/i18n'
import { playSound } from '@/shared/sound'
import { readReviews, reviewQueue, saveReview, type ReviewItem } from './review'

const ROUND = 8

function ReviewExercise({ item, onDone }: { item: ReviewItem; onDone: (attempts: number) => void }) {
  const { locale, t } = useLocale()
  const [step, setStep] = useState<LessonStep | null>(null)
  const [failed, setFailed] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    let isOld = false
    loadLesson(item.lessonSlug, locale).then(
      (lesson) => {
        if (!isOld) setStep(lesson.steps.find(({ id }) => id === item.stepId) ?? null)
      },
      () => {
        if (!isOld) setFailed(true)
      },
    )
    return () => {
      isOld = true
    }
  }, [item, locale])

  const isReady = step !== null
  useEffect(() => {
    if (isReady) heading.current?.focus()
  }, [isReady])

  if (failed) {
    return (
      <p className="error" role="alert">
        {t('lesson.loadError')}
      </p>
    )
  }
  if (!step) return <p>{t('lesson.loading')}</p>
  return (
    <>
      <h2 ref={heading} tabIndex={-1}>
        {step.title}
      </h2>
      <p>{step.narration}</p>
      <StepBody
        step={step}
        onSolved={(attempts) => {
          playSound('right')
          onDone(attempts)
        }}
        onMiss={() => playSound('wrong')}
      />
    </>
  )
}

export function ReviewPage() {
  const { t } = useLocale()
  const { units } = useCourse()
  const { progress, ready } = useStudent()
  const [round, setRound] = useState<ReviewItem[]>([])
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<number[]>([])

  if (!ready || units.length === 0) return null

  const queue = reviewQueue(units, progress, readReviews())
  const due = queue.filter((item) => item.isDue)
  const item = round[index]
  const isAnswered = results.length > index

  function start() {
    setRound((due.length > 0 ? due : queue).slice(0, ROUND))
    setIndex(0)
    setResults([])
  }

  if (item) {
    return (
      <main className="page-shell review">
        <div className="player__stage">
          <p className="player__position" data-testid="review-position">
            {t('review.position', { n: index + 1, total: round.length })}
          </p>
          <p className="review__from">{t('review.from', { title: item.lessonTitle })}</p>
          <ReviewExercise
            key={item.key}
            item={item}
            onDone={(attempts) => {
              if (isAnswered) return
              saveReview(item.key, attempts)
              setResults([...results, attempts])
            }}
          />
          <footer className="player__nav">
            <Link className="review__lesson" to={`/lessons/${item.lessonSlug}`}>
              {t('review.skip')}
            </Link>
            <button type="button" className="btn btn--primary" disabled={!isAnswered} onClick={() => setIndex(index + 1)} data-testid="review-next">
              {t('review.next')}
            </button>
          </footer>
        </div>
      </main>
    )
  }

  const isOver = round.length > 0
  return (
    <main className="page-shell review">
      <h1>{t('review.title')}</h1>
      <p>{t('review.about')}</p>
      <section className="panel review__card" aria-live="polite">
        <Mascot mood={isOver ? 'happy' : 'idle'} />
        <div>
          {isOver ? (
            <>
              <h2 data-testid="review-done">{t('review.done')}</h2>
              <p>{t('review.score', { n: results.filter((attempts) => attempts === 1).length, total: results.length })}</p>
            </>
          ) : null}
          <p>{queue.length === 0 ? t('review.empty') : due.length > 0 ? t('review.due', { n: due.length }) : t('review.none')}</p>
          {queue.length > 0 ? (
            <button type="button" className="btn btn--primary" onClick={start} data-testid="review-start">
              {due.length > 0 ? t('review.start') : t('review.practice')}
            </button>
          ) : null}
        </div>
      </section>
      <p className="review__note">{t('review.device')}</p>
    </main>
  )
}
