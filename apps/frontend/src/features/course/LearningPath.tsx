import { Fragment, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'

import { useLocale } from '@/shared/i18n'
import type { Unit } from './types'
import { completedKeys, lessonState, type LessonState } from '@/features/game/progress'
import type { CompletedStep } from '@/features/student/types'
import { Mascot } from '@/features/game/Mascot'
import { PixelArt } from '@/features/game/PixelArt'
import { Signal } from '@/features/game/Signal'
import { bossSprite } from '@/features/game/sprites'
import { UnitLinks } from './UnitLinks'
import { UnitRegister } from './UnitRegister'

type LearningPathProps = { units: Unit[]; progress: CompletedStep[]; nextSlug?: string }

/** Horizontal position of each lesson, in pixels. The pattern repeats. */
const OFFSETS = [0, 48, 96, 48]
const NODE = 64
const GAP = 64

const stageId = (firstUnit: Unit) => `stage-${firstUnit.slug}`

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

type LessonNodeProps = { state: LessonState; isNext: boolean; unit: Unit }

function LessonNode({ state, isNext, unit }: LessonNodeProps) {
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
        {lesson.kind === 'test' ? <PixelArt sprite={bossSprite(unit.slug)} /> : complete ? 1 : 0}
        <span
          className="path-node__fill"
          style={{ '--fill': `${(done / total) * 100}%` } as CSSProperties}
        />
      </span>
      <span className="path-node__text">
        <strong>
          {lesson.kind === 'test' ? t('boss.node', { name: unit.boss }) : lesson.title}
        </strong>
        <span>
          {isNext ? <em>{t('path.state.next')}</em> : null}
          {status}
          {complete ? <Signal level={state.signal} /> : null}
        </span>
      </span>
      {isNext ? <Mascot /> : null}
    </Link>
  )
}

export function LearningPath({ units, progress, nextSlug }: LearningPathProps) {
  const { t } = useLocale()
  const completed = completedKeys(progress)
  const stages = [...new Set(units.map(({ stage }) => stage))]

  return (
    <div className="path">
      <nav className="path-stages" aria-label={t('path.stages')}>
        {units
          .filter((unit, index) => unit.stage !== units[index - 1]?.stage)
          .map((unit, index) => (
            <button
              key={unit.slug}
              type="button"
              onClick={() => {
                const heading = document.getElementById(stageId(unit))
                heading?.scrollIntoView()
                heading?.focus({ preventScroll: true })
              }}
            >
              <span aria-hidden="true">{index + 1}</span> {unit.stage}
            </button>
          ))}
      </nav>
      {units.map((unit, unitIndex) => {
        const states = unit.lessons.map((lesson) => lessonState(lesson, completed))
        const done = states.filter((state) => state.complete).length
        const summary = t('path.progress', { done, total: states.length })
        const startsStage = unit.stage !== units[unitIndex - 1]?.stage
        return (
          <Fragment key={unit.slug}>
            {startsStage ? (
              <h3 className="path-stage" id={stageId(unit)} tabIndex={-1}>
                <span>{t('path.stage', { n: stages.indexOf(unit.stage) + 1 })}</span> {unit.stage}
              </h3>
            ) : null}
            <section
              className={`path-unit${done === states.length ? ' is-done' : ''}`}
              aria-labelledby={`unit-${unit.slug}`}
            >
              <header className="path-unit__card">
                <p className="path-unit__number">{t('path.unit', { n: unitIndex + 1 })}</p>
                <h4 id={`unit-${unit.slug}`}>{unit.title}</h4>
                <p>{unit.summary}</p>
                <UnitRegister bits={states.map((state) => state.complete)} label={summary} />
                <UnitLinks links={unit.links} />
              </header>
              <ol className="path-unit__lessons">
                {states.map((state, index) => (
                  <li key={state.lesson.slug}>
                    <div style={{ marginLeft: offsetAt(index) }}>
                      <LessonNode
                        state={state}
                        isNext={state.lesson.slug === nextSlug}
                        unit={unit}
                      />
                    </div>
                    {index < states.length - 1 ? (
                      <Trace from={offsetAt(index)} to={offsetAt(index + 1)} on={state.complete} />
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          </Fragment>
        )
      })}
    </div>
  )
}
