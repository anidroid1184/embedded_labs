import { useMemo, useState } from 'react'

import { CodeRunner } from '@/features/lab/CodeRunner'
import { GoalList } from '@/features/lab/GoalList'
import type { DebugTask } from '@/features/course/types'
import { useLocale } from '@/shared/i18n'
import { checkProgram } from '@/shared/minic'
import { shuffled } from '@/shared/shuffle'
import type { AnswerProps } from './answer'
import { applyFix } from './applyFix'

type Found = 'looking' | 'wrong-line' | 'line' | 'wrong-fix' | 'fixed'

/** A program with a bug: find the line with the debugger, then choose the repair. */
export function DebugStep({ task, onSolved, onMiss }: AnswerProps & { task: DebugTask }) {
  const { t } = useLocale()
  const [found, setFound] = useState<Found>('looking')
  const [misses, setMisses] = useState(0)
  const [source, setSource] = useState(task.source)
  const [fixes] = useState(() => shuffled(task.fixes))
  const result = useMemo(() => checkProgram({ ...task, source }), [task, source])
  const lineFound = found !== 'looking' && found !== 'wrong-line'

  function miss(next: Found) {
    setFound(next)
    setMisses(misses + 1)
    onMiss()
  }

  function repair(fix: string) {
    const repaired = applyFix(task, fix)
    setSource(repaired)
    if (checkProgram({ ...task, source: repaired }).ok) {
      setFound('fixed')
      onSolved(misses + 1)
    } else {
      miss('wrong-fix')
    }
  }

  return (
    <div className="lab-step">
      <h3>{found === 'fixed' ? t('debug.after') : t('debug.symptom')}</h3>
      {result.error ? (
        <p className="feedback--wrong">
          {t('lab.line', { n: result.error.line })}{' '}
          {t(`c.error.${result.error.code}`, { detail: result.error.detail })}
        </p>
      ) : (
        <GoalList rows={result.checks} />
      )}
      <CodeRunner
        key={source}
        source={source}
        board={task.board}
        inputs={task.inputs}
        lineActions={
          lineFound
            ? undefined
            : (line, clear) => (
                <button
                  type="button"
                  className="is-accuse"
                  data-testid="accuse"
                  onClick={() => {
                    clear()
                    if (line === task.line) setFound('line')
                    else miss('wrong-line')
                  }}
                >
                  {t('debug.accuse')}
                </button>
              )
        }
      />
      <div className="feedback" role="status">
        {found === 'looking' ? <p>{t('debug.look')}</p> : null}
        {found === 'wrong-line' ? <p className="feedback--wrong">{t('debug.wrongLine')}</p> : null}
        {found === 'line' ? <p className="feedback--right">{t('debug.line', { n: task.line })}</p> : null}
        {found === 'wrong-fix' ? <p className="feedback--wrong">{t('debug.wrongFix')}</p> : null}
        {found === 'fixed' ? (
          <p className="feedback--right">
            <strong>{t('debug.fixed')}</strong> {task.explanation}
          </p>
        ) : null}
      </div>
      {lineFound && found !== 'fixed' ? (
        <ul className="order__pool" aria-label={t('debug.fixes')}>
          {fixes.map((fix) => (
            <li key={fix}>
              <button type="button" onClick={() => repair(fix)} data-testid="fix">
                {fix.trim()}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
