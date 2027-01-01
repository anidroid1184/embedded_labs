import { useEffect, useRef, useState } from 'react'

import { useLocale } from '@/shared/i18n'
import type { LessonDetail, LessonStep } from '@/features/course/types'
import { useCourse } from '@/features/course/useCourse'
import { Mascot, type Mood } from '@/features/game/Mascot'
import { completedKeys } from '@/features/game/progress'
import { bossSprite } from '@/features/game/sprites'
import { playSound } from '@/shared/sound'
import { useStudent } from '@/features/student/context'
import { AsmStep } from '@/features/lesson/steps/AsmStep'
import { BitPlayer } from '@/features/lesson/steps/BitPlayer'
import { BoardStep } from '@/features/lesson/steps/BoardStep'
import { ChallengeStep } from '@/features/lesson/steps/ChallengeStep'
import { CodeStep } from '@/features/lesson/steps/CodeStep'
import { DebugStep } from '@/features/lesson/steps/DebugStep'
import { BossBar } from './BossBar'
import { LessonDone } from './LessonDone'
import { MatchStep } from '@/features/lesson/steps/MatchStep'
import { OrderStep } from '@/features/lesson/steps/OrderStep'
import { QuizStep } from '@/features/lesson/steps/QuizStep'
import { StepExtras } from '@/features/lesson/steps/StepExtras'

const GRADED = new Set<LessonStep['kind']>([
  'quiz', 'challenge', 'match', 'order', 'asm', 'code', 'debug', 'board',
])
const needsAnswer = (step: LessonStep) => GRADED.has(step.kind)

export function LessonPlayer({ lesson }: { lesson: LessonDetail }) {
  const { t } = useLocale()
  const { progress, completeStep, failed } = useStudent()
  const { units } = useCourse()
  const completed = completedKeys(progress)
  // What the student had before, to show what this lesson earned
  const [startProgress] = useState(progress)
  const isDone = (step: LessonStep) => completed.has(`${lesson.slug}/${step.id}`)

  // Come back to where the student left off
  const [stepIndex, setStepIndex] = useState(() => {
    const pending = lesson.steps.findIndex((step) => !isDone(step))
    return pending === -1 ? 0 : pending
  })
  const [finished, setFinished] = useState(false)
  const [saving, setSaving] = useState(false)
  const [combo, setCombo] = useState(0)
  const [mood, setMood] = useState<Mood>('idle')
  // A boss keeps its damage between visits, and is back to full health once beaten
  const [hits, setHits] = useState(
    () => new Set(lesson.steps.every(isDone) ? [] : lesson.steps.filter(isDone).map(({ id }) => id)),
  )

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
    const before = completed.get(`${lesson.slug}/${step.id}`)
    if (before !== undefined && before <= attempts) return true
    setSaving(true)
    const saved = await completeStep({ lessonSlug: lesson.slug, stepId: step.id, attempts })
    setSaving(false)
    return saved
  }

  function solved(attempts: number) {
    playSound('right')
    setMood('happy')
    setCombo(attempts === 1 ? combo + 1 : 0)
    setHits(new Set(hits).add(step.id))
    void save(attempts)
  }

  function missed() {
    playSound('wrong')
    setMood('sad')
    setCombo(0)
  }

  function goTo(index: number) {
    setStepIndex(index)
    setMood('idle')
  }

  async function next() {
    if (!isDone(step) && !(await save(1))) return
    if (!isLast) {
      goTo(stepIndex + 1)
      return
    }
    // Steps can be opened in any order, so some may still be pending
    const pending = lesson.steps.findIndex((item) => item !== step && !isDone(item))
    if (pending === -1) setFinished(true)
    else goTo(pending)
  }

  if (finished) return <LessonDone lesson={lesson} startProgress={startProgress} />

  const unit = units.find(({ lessons }) => lessons.some(({ slug }) => slug === lesson.slug))
  const boss = lesson.kind === 'test' ? unit?.boss : undefined
  const answer = { onSolved: solved, onMiss: missed }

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
                onClick={() => goTo(index)}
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
        {boss ? (
          <BossBar
            name={boss}
            sprite={bossSprite(unit!.slug)}
            health={lesson.steps.length - hits.size}
            total={lesson.steps.length}
          />
        ) : null}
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
          <QuizStep key={step.id} quiz={step.quiz} {...answer} />
        ) : null}
        {step.kind === 'challenge' ? (
          <ChallengeStep key={step.id} challenge={step.challenge} {...answer} />
        ) : null}
        {step.kind === 'match' ? (
          <MatchStep key={step.id} match={step.match} {...answer} />
        ) : null}
        {step.kind === 'order' ? (
          <OrderStep key={step.id} order={step.order} {...answer} />
        ) : null}
        {step.kind === 'asm_run' ? <AsmStep key={step.id} task={step.asm} /> : null}
        {step.kind === 'asm' ? <AsmStep key={step.id} task={step.asm} {...answer} /> : null}
        {step.kind === 'code_run' ? <CodeStep key={step.id} task={step.program} /> : null}
        {step.kind === 'code' ? <CodeStep key={step.id} task={step.program} {...answer} /> : null}
        {step.kind === 'debug' ? <DebugStep key={step.id} task={step.debug} {...answer} /> : null}
        {step.kind === 'board' ? <BoardStep key={step.id} task={step.board} {...answer} /> : null}
        {needsAnswer(step) ? (
          <div className="coach">
            <Mascot key={mood} mood={mood} />
            {combo > 1 ? (
              <span className="combo is-hot" key={combo} data-testid="combo">
                {t('combo', { n: combo })}
              </span>
            ) : (
              <span>{t(`coach.${mood}`)}</span>
            )}
          </div>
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
            onClick={() => goTo(stepIndex - 1)}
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
