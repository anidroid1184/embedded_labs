import type { CSSProperties } from 'react'

import { usePrefersReducedMotion } from '@/shared/usePrefersReducedMotion'
import { useLocale } from '@/shared/i18n'
import type { BitFrame } from '@/shared/bit-engine'
import { BitRow } from './BitRow'

type BitCanvasProps = {
  bitWidth: number
  frame: BitFrame
  frameIndex: number
  frameCount: number
}

export function BitCanvas({
  bitWidth,
  frame,
  frameIndex,
  frameCount,
}: BitCanvasProps) {
  const { t } = useLocale()
  const reduceMotion = usePrefersReducedMotion()
  const animKey = `${frame.kind}-${frameIndex}-${frame.label}`

  return (
    <section
      className={`bit-canvas bit-canvas--${frame.motion}`}
      aria-live="polite"
    >
      <header className="bit-canvas__header">
        <div>
          <p className="bit-canvas__kicker">{t('canvas.kicker')}</p>
          <p className="bit-canvas__label">{frame.label}</p>
        </div>
        <p className="bit-canvas__progress" data-testid="frame-indicator">
          {t('canvas.frame')} {frameIndex + 1}/{frameCount}
        </p>
      </header>
      <div
        className="bit-canvas__track"
        style={{ '--bits': bitWidth } as CSSProperties}
        aria-hidden="true"
      >
        {Array.from({ length: bitWidth }, (_, i) => (
          <span key={i} className="bit-canvas__tick">
            {bitWidth - 1 - i}
          </span>
        ))}
      </div>
      <div className="bit-canvas__rows">
        {frame.rows.map((row) => (
          <BitRow
            key={`${animKey}-${row.name}`}
            name={row.name}
            value={row.value}
            bitWidth={bitWidth}
            highlight={row.highlight}
            fromValue={row.fromValue}
            roles={row.roles}
            motion={frame.motion}
            shiftBy={frame.shiftBy}
            animKey={animKey}
            reduceMotion={reduceMotion}
          />
        ))}
      </div>
    </section>
  )
}
