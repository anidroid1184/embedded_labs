import { useState, type CSSProperties } from 'react'

import { useLocale } from '@/shared/i18n'
import { formatHex, toBitArray } from '@/shared/bit-engine'
import type { Challenge } from '@/features/course/types'
import type { AnswerProps } from './answer'

type ChallengeStepProps = AnswerProps & { challenge: Challenge }

type Result = 'none' | 'wrong' | 'right'

export function ChallengeStep({ challenge, onSolved, onMiss }: ChallengeStepProps) {
  const { t } = useLocale()
  const { bitWidth, start, target, hint, leds } = challenge
  const [value, setValue] = useState(start)
  const [attempts, setAttempts] = useState(0)
  const [result, setResult] = useState<Result>('none')

  const bits = toBitArray(value, bitWidth)
  const different = toBitArray(value ^ target, bitWidth).filter((bit) => bit === 1).length

  function change(next: number) {
    setValue(next)
    setResult('none')
  }

  function check() {
    setAttempts(attempts + 1)
    setResult(different === 0 ? 'right' : 'wrong')
    if (different === 0) onSolved(attempts + 1)
    else onMiss()
  }

  return (
    <div className="challenge" style={{ '--bits': bitWidth } as CSSProperties}>
      <header className="challenge__header">
        <span>{t('challenge.kicker')}</span>
        <output aria-label={t('challenge.value')} data-testid="challenge-value">
          {formatHex(value, bitWidth)} = {value}
        </output>
      </header>
      <div className="register__bits">
        {bits.map((bit, index) => {
          const position = bitWidth - 1 - index
          return (
            <span key={position} className="register__cell">
              {leds ? <span className={`led${bit ? ' is-on' : ''}`} aria-hidden="true" /> : null}
              <span className="register__index" aria-hidden="true">
                {position}
              </span>
              <button
                type="button"
                className={`bit-cell ${bit ? 'bit-cell--on' : 'bit-cell--off'}`}
                aria-label={t('challenge.bit', { n: position })}
                aria-pressed={bit === 1}
                disabled={result === 'right'}
                onClick={() => change(value ^ (1 << position))}
                data-testid={`bit-${position}`}
              >
                {bit}
              </button>
            </span>
          )
        })}
      </div>
      <div className="controls">
        <button
          type="button"
          onClick={check}
          disabled={result === 'right'}
          data-testid="btn-check"
        >
          {t('challenge.check')}
        </button>
        <button
          type="button"
          onClick={() => change(start)}
          disabled={value === start || result === 'right'}
        >
          {t('challenge.reset')}
        </button>
      </div>
      <div className="feedback" role="status">
        {result === 'right' ? (
          <p className="feedback--right">
            <strong>{t('challenge.right', { value: formatHex(value, bitWidth) })}</strong>
          </p>
        ) : null}
        {result === 'wrong' ? (
          <p className="feedback--wrong">
            {different === 1 ? t('challenge.wrongOne') : t('challenge.wrong', { n: different })}
          </p>
        ) : null}
      </div>
      <details className="hint">
        <summary>{t('challenge.hint')}</summary>
        <p>{hint}</p>
      </details>
    </div>
  )
}
