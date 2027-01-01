import { useId, useState, type ReactNode } from 'react'

import { GREEN, LINE, line, useSay, type Clock, type Point } from './tools'

type ExploreProps = {
  /** The drawing. */
  children: ReactNode
  controls?: ReactNode
  facts?: Array<[name: string, value: string]>
  /** What is happening now, in words. */
  note: string
  isBad?: boolean
  goal: string
  reached: boolean
  clock?: Clock
}

/** The frame every experiment shares: drawing, controls, numbers, explanation and a goal. */
export function Explore({ children, controls, facts = [], note, isBad, goal, reached, clock }: ExploreProps) {
  const say = useSay()
  const [done, setDone] = useState(false)
  // Once reached, it stays reached while the student keeps playing
  if (reached && !done) setDone(true)

  return (
    <div className="explore" data-testid="explore">
      <div className="explore__stage">{children}</div>
      {controls || clock ? (
        <div className="explore__controls">
          {controls}
          {clock ? (
            <div className="explore__row">
              <Act onClick={clock.toggle}>{clock.playing ? say('Pausar', 'Pause') : say('Animar', 'Play')}</Act>
              {clock.playing ? null : <Act onClick={clock.step}>{say('Avanzar un poco', 'Step forward')}</Act>}
            </div>
          ) : null}
        </div>
      ) : null}
      {facts.length > 0 ? (
        <dl className="explore__facts">
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <p className={`explore__note${isBad ? ' is-bad' : ''}`}>{note}</p>
      <p className={`explore__goal${done ? ' is-done' : ''}`} role="status" data-testid="explore-goal">
        <strong>{done ? say('Logrado', 'Done') : say('Reto', 'Goal')}</strong> {goal}
      </p>
    </div>
  )
}

/** An svg whose units are close to pixels on a phone. */
export function Draw({ height, label, children }: { height: number; label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 340 ${height}`} role="img" aria-label={label}>
      {children}
    </svg>
  )
}

type SliderProps = {
  label: string
  value: number
  min: number
  max: number
  step?: number
  show?: string
  onChange: (value: number) => void
}

export function Slider({ label, value, min, max, step = 1, show, onChange }: SliderProps) {
  const id = useId()
  return (
    <div className="explore__slider">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{show ?? value}</output>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={show}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  )
}

export function Act({ onClick, disabled, on, children }: {
  onClick: () => void
  disabled?: boolean
  on?: boolean
  children: ReactNode
}) {
  return (
    <button type="button" className="explore__act" disabled={disabled} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  )
}

export function Choice<T extends string | number | boolean>({ label, options, value, onChange }: {
  label: string
  options: Array<[value: T, name: string]>
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="explore__row" role="group" aria-label={label}>
      <span>{label}</span>
      {options.map(([option, name]) => (
        <Act key={String(option)} on={option === value} onClick={() => onChange(option)}>
          {name}
        </Act>
      ))}
    </div>
  )
}

export function Row({ children }: { children: ReactNode }) {
  return <div className="explore__row">{children}</div>
}

export function Field({ label, value, max, onChange }: {
  label: string
  value: string
  max: number
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <div className="explore__field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={value}
        maxLength={max}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}

export function Trace({ points, color = GREEN, width = 2.5, dash }: {
  points: Point[]
  color?: string
  width?: number
  dash?: string
}) {
  return (
    <polyline points={line(points)} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinejoin="round" />
  )
}

export function Text({ x, y, children, color = 'var(--ink)', size = 12, anchor = 'start', mono }: {
  x: number
  y: number
  children: ReactNode
  color?: string
  size?: number
  anchor?: 'start' | 'middle' | 'end'
  mono?: boolean
}) {
  return (
    <text x={x} y={y} fill={color} fontSize={size} textAnchor={anchor} className={mono ? 'is-mono' : undefined}>
      {children}
    </text>
  )
}

/** A box with a text in the middle. */
export function Cell({ x, y, w, h = 30, children, color = LINE, fill = 'var(--bg-elevated)', ink, size = 12 }: {
  x: number
  y: number
  w: number
  h?: number
  children?: ReactNode
  color?: string
  fill?: string
  ink?: string
  size?: number
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={4} fill={fill} stroke={color} strokeWidth={1.5} />
      <Text x={x + w / 2} y={y + h / 2 + size * 0.36} anchor="middle" mono size={size} color={ink}>
        {children}
      </Text>
    </g>
  )
}
