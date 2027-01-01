import { useMemo, useState, type ReactNode } from 'react'

import { useLocale } from '@/shared/i18n'
import { BoardView } from '@/features/board/BoardView'
import type { PinLevel } from '@/features/board/scene'
import { BOARD_RULES, CError, checkProgram, type BoardId, type CGoal, type InputEvent } from '@/shared/minic'
import { CodeEditor } from './CodeEditor'
import { CodeView } from './CodeView'
import { GoalList, type GoalRow } from './GoalList'
import { useMachine } from './useMachine'

type CodeRunnerProps = {
  source: string
  onSourceChange?: (source: string) => void
  board?: BoardId
  inputs?: InputEvent[]
  runMs?: number
  goal?: CGoal
  onResult?: (ok: boolean) => void
  /** Extra buttons for the line the student has selected. */
  lineActions?: (line: number, clear: () => void) => ReactNode
}

const KEYS = [';', '.', '->', '{', '}', '(', ')', '=', '<', '>', '&', '|', '!', '#', '"']

/** A C program with a debugger: breakpoints, variables, and a board if it has one. */
export function CodeRunner(props: CodeRunnerProps) {
  const { source, onSourceChange, board, inputs, runMs, goal, onResult, lineActions } = props
  const { t } = useLocale()
  const [breakpoints, setBreakpoints] = useState<ReadonlySet<number>>(new Set())
  const [selected, setSelected] = useState<number | null>(null)
  const [rows, setRows] = useState<GoalRow[] | null>(null)
  const [checkError, setCheckError] = useState<CError | null>(null)
  const machine = useMachine({ source, board, inputs, breakpoints })
  const { status, pins } = machine
  const error = machine.error ?? checkError

  // A new list only when a level changes, so the 3D view redraws only then
  const levelsKey = pins
    .filter(({ mode }) => mode === 'output')
    .map(({ gpio, level }) => `${gpio}:${level}`)
    .join()
  const levels = useMemo(
    () => (levelsKey ? levelsKey.split(',').map((pair) => pair.split(':').map(Number) as PinLevel) : []),
    [levelsKey],
  )

  const sensors = pins.filter(({ mode }) => mode === 'input' || mode === 'pullup' || mode === 'analog')
  const isEditing = onSourceChange !== undefined && status === 'idle' && rows === null
  const analogMax = board ? BOARD_RULES[board].analogMax : 1023

  function toggleBreakpoint(line: number) {
    const next = new Set(breakpoints)
    if (!next.delete(line)) next.add(line)
    setBreakpoints(next)
  }

  function check() {
    if (!goal) return
    machine.reset()
    const result = checkProgram({ source, board, inputs, goal, runMs })
    setCheckError(result.error ?? null)
    setRows(result.error ? null : result.checks)
    onResult?.(result.ok)
  }

  function edit() {
    machine.reset()
    setRows(null)
    setCheckError(null)
    setSelected(null)
  }

  return (
    <div className="runner">
      <div className="runner__code">
        {isEditing ? (
          <CodeEditor value={source} onChange={onSourceChange} keys={KEYS} errorLine={error?.line} />
        ) : (
          <CodeView
            source={source}
            current={status === 'running' && board ? null : machine.line}
            error={error?.line}
            selected={selected}
            breakpoints={breakpoints}
            onLine={(line) => setSelected(line === selected ? null : line)}
          />
        )}
        {selected !== null && !isEditing ? (
          <div className="line-actions">
            <span>{t('lab.line', { n: selected })}</span>
            <button type="button" onClick={() => toggleBreakpoint(selected)} data-testid="toggle-stop">
              {breakpoints.has(selected) ? t('lab.removeStop') : t('lab.addStop')}
            </button>
            {lineActions?.(selected, () => setSelected(null))}
          </div>
        ) : null}
        <div className="controls">
          {goal && onSourceChange ? (
            <button type="button" className="is-main" onClick={check} data-testid="code-check">
              {t('challenge.check')}
            </button>
          ) : null}
          {status === 'running' ? (
            <button type="button" onClick={machine.pause}>
              {t('lab.pause')}
            </button>
          ) : (
            <button type="button" disabled={status === 'ended'} onClick={machine.play} data-testid="code-run">
              {status === 'paused' ? t('lab.continue') : t('lab.run')}
            </button>
          )}
          <button
            type="button"
            disabled={status === 'ended' || status === 'running'}
            onClick={machine.step}
            data-testid="code-step"
          >
            {t('lab.step')}
          </button>
          <button type="button" disabled={status === 'idle' && !rows} onClick={edit} data-testid="code-reset">
            {onSourceChange ? t('lab.edit') : t('player.reset')}
          </button>
        </div>
        <div className="feedback" role="status">
          {error ? (
            <p className="feedback--wrong" data-testid="code-error">
              {t('lab.line', { n: error.line })} {t(`c.error.${error.code}`, { detail: error.detail })}
            </p>
          ) : null}
          {status === 'ended' ? <p>{t('lab.ended')}</p> : null}
        </div>
        {rows ? <GoalList rows={rows} /> : null}
      </div>

      <div className="runner__state">
        {board ? <BoardView board={board} levels={levels} /> : null}
        {sensors.length > 0 ? (
          <div className="sensors">
            {sensors.map(({ gpio, mode }) =>
              mode === 'analog' ? (
                <label key={gpio}>
                  {t('lab.sensor', { n: gpio })}
                  <input
                    type="range"
                    min={0}
                    max={analogMax}
                    defaultValue={0}
                    onChange={(event) => machine.setInput(gpio, Number(event.target.value))}
                  />
                </label>
              ) : (
                <button
                  key={gpio}
                  type="button"
                  onPointerDown={() => machine.setInput(gpio, mode === 'pullup' ? 0 : 1)}
                  onPointerUp={() => machine.setInput(gpio, mode === 'pullup' ? 1 : 0)}
                  onPointerLeave={() => machine.setInput(gpio, mode === 'pullup' ? 1 : 0)}
                  onKeyDown={(event) => event.key === ' ' && machine.setInput(gpio, mode === 'pullup' ? 0 : 1)}
                  onKeyUp={(event) => event.key === ' ' && machine.setInput(gpio, mode === 'pullup' ? 1 : 0)}
                >
                  {t('lab.button', { n: gpio })}
                </button>
              ),
            )}
          </div>
        ) : null}
        <h4>{t('lab.variables')}</h4>
        {machine.frames.length === 0 ? <p className="runner__empty">{t('lab.noVariables')}</p> : null}
        {machine.frames.map((frame, index) => (
          <dl key={index} className="variables" data-testid="variables">
            <div className="variables__frame">{frame.name || t('lab.globals')}</div>
            {frame.variables.map((variable, position) => (
              <div key={position} className={variable.changed && status === 'paused' ? 'is-changed' : undefined}>
                <dt>
                  {variable.name} <span>{variable.type}</span>
                </dt>
                <dd>{variable.value}</dd>
              </div>
            ))}
          </dl>
        ))}
        {machine.output ? (
          <>
            <h4>{t('lab.output')}</h4>
            <pre className="serial" data-testid="serial">
              {machine.output}
            </pre>
          </>
        ) : null}
      </div>
    </div>
  )
}
