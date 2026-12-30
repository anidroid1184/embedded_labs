import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'

import { useLocale } from '../../i18n'
import type { Unit } from '../../lib/course/types'
import { completedKeys, lessonState, type LessonState } from '../../lib/student/stats'
import type { CompletedStep } from '../../lib/student/types'
import { UnitRegister } from './UnitRegister'

type LearningPathProps = { units: Unit[]; progress: CompletedStep[]; nextSlug?: string }

/** Horizontal position of each lesson, in pixels. The pattern repeats. */
const OFFSETS = [0, 48, 96, 48]
const NODE = 64
const GAP = 64

const offsetAt = (index: number) => OFFSETS[index % OFFSETS.length]

/** A circuit trace: straight, 45 degrees, straight. */
function Trace({ from, to, on }: { from: number; to: number; on: boolean }) {
  const start = from + NODE / 2
  const end = to + NODE / 2
  const straight = (GAP - Math.abs(end - start)) / 2
  return (
    <svg
      className={`path-trace${on ? ' is-on' : ''}`}
      width={NODE + Math.max(...OFFSETS)}
      height={GAP}
      aria-hidden="true"
    >
      <path d={`M${start} 0V${straight}L${end} ${GAP - straight}V${GAP}`} />
    </svg>
  )
}

function LessonNode({ state, isNext }: { state: LessonState; isNext: boolean }) {
  const { t } = useLocale()
  const { lesson, done, total, complete } = state

  let status = t('path.minutes', { n: lesson.minutes })
  if (done > 0) status = t('path.state.started', { done, total })
  if (complete) status = t('path.state.done')

  const className = [
    'path-node',
    complete ? 'is-done' : '',
    isNext ? 'is-next' : '',
    lesson.kind === 'test' ? 'is-test' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Link to={`/lessons/${lesson.slug}`} className={className} data-testid={`node-${lesson.slug}`}>
      <span className="path-node__bit" aria-hidden="true">
        {complete ? 1 : 0}
        <span
          className="path-node__fill"
          style={{ '--fill': `${(done / total) * 100}%` } as CSSProperties}
        />
      </span>
      <span className="path-node__text">
        <strong>{lesson.title}</strong>
        <span>
          {isNext ? <em>{t('path.state.next')}</em> : null}
          {status}
        </span>
      </span>
    </Link>
  )
}

export function LearningPath({ units, progress, nextSlug }: LearningPathProps) {
  const { t } = useLocale()
  const completed = completedKeys(progress)

  return (
    <div className="path">
      {units.map((unit, unitIndex) => {
        const states = unit.lessons.map((lesson) => lessonState(lesson, completed))
        const done = states.filter((state) => state.complete).length
        const summary = t('path.progress', { done, total: states.length })
        return (
          <section
            key={unit.slug}
            className={`path-unit${done === states.length ? ' is-done' : ''}`}
            aria-labelledby={`unit-${unit.slug}`}
          >
            <header className="path-unit__card">
              <p className="path-unit__number">{t('path.unit', { n: unitIndex + 1 })}</p>
              <h3 id={`unit-${unit.slug}`}>{unit.title}</h3>
              <p>{unit.summary}</p>
              <UnitRegister bits={states.map((state) => state.complete)} label={summary} />
            </header>
            <ol className="path-unit__lessons">
              {states.map((state, index) => (
                <li key={state.lesson.slug}>
                  <div style={{ marginLeft: offsetAt(index) }}>
                    <LessonNode state={state} isNext={state.lesson.slug === nextSlug} />
                  </div>
                  {index < states.length - 1 ? (
                    <Trace from={offsetAt(index)} to={offsetAt(index + 1)} on={state.complete} />
                  ) : null}
                </li>
              ))}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
