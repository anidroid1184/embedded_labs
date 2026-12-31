import { useState, type CSSProperties } from 'react'

import { toBitArray } from '@/shared/bit-engine'
import { useLocale } from '@/shared/i18n'
import type { GameProps } from './ArcadeRound'
import { nextTarget } from './questions'

const WIDTH = 8

/** Build the number by tapping bits. It moves on as soon as it matches. */
export function BitsGame({ onRight }: GameProps) {
  const { t } = useLocale()
  const [value, setValue] = useState(0)
  const [solved, setSolved] = useState(0)
  const [target, setTarget] = useState(() => nextTarget(0, 0))

  function flip(position: number) {
    const next = value ^ (1 << position)
    if (next !== target) {
      setValue(next)
      return
    }
    onRight()
    setSolved(solved + 1)
    setTarget(nextTarget(solved + 1, 0))
    setValue(0)
  }

  return (
    <div className="arcade-game">
      <p className="arcade-game__prompt" data-testid="arcade-prompt">
        {target}
      </p>
      <p className="arcade-game__value">{t('arcade.value', { n: value })}</p>
      <div className="register__bits" style={{ '--bits': WIDTH } as CSSProperties}>
        {toBitArray(value, WIDTH).map((bit, index) => {
          const position = WIDTH - 1 - index
          return (
            <span key={position} className="register__cell">
              <span className="register__index" aria-hidden="true">
                {1 << position}
              </span>
              <button
                type="button"
                className={`bit-cell ${bit ? 'bit-cell--on' : 'bit-cell--off'}`}
                aria-label={t('challenge.bit', { n: position })}
                aria-pressed={bit === 1}
                onClick={() => flip(position)}
                data-testid={`bit-${position}`}
              >
                {bit}
              </button>
            </span>
          )
        })}
      </div>
    </div>
  )
}
