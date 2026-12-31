import type { CSSProperties } from 'react'

type MeterProps = { value: number; max: number; label: string; tone?: 'primary' | 'cyan' | 'danger' }

export function Meter({ value, max, label, tone = 'primary' }: MeterProps) {
  return (
    <span
      className={`meter meter--${tone}`}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      style={{ '--fill': `${(value / max) * 100}%` } as CSSProperties}
    />
  )
}
