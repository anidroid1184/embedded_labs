import { useState } from 'react'

import { useLocale } from '@/shared/i18n'
import { shuffled } from '@/shared/shuffle'
import type { Order } from '@/features/course/types'
import type { AnswerProps } from './answer'

/** Tap the lines one by one, from first to last. */
export function OrderStep({ order, onSolved, onMiss }: AnswerProps & { order: Order }) {
  const { t } = useLocale()
  const [pool] = useState(() => shuffled(order.lines.map((_, index) => index)))
  const [placed, setPlaced] = useState(0)
  const [wrong, setWrong] = useState<number | null>(null)
  const [misses, setMisses] = useState(0)
  const solved = placed === order.lines.length

  function choose(line: number) {
    if (line !== placed) {
      setWrong(line)
      setMisses(misses + 1)
      onMiss()
      return
    }
    setWrong(null)
    setPlaced(placed + 1)
    if (placed + 1 === order.lines.length) onSolved(misses + 1)
  }

  return (
    <div className="order">
      <ol className="order__done" aria-label={t('order.done')}>
        {order.lines.map((line, index) => (
          <li key={index} className={index < placed ? 'is-placed' : undefined}>
            {index < placed ? line : <span className="visually-hidden">{t('order.empty')}</span>}
          </li>
        ))}
      </ol>
      {solved ? null : (
        <ul className="order__pool" aria-label={t('order.pool')}>
          {pool
            .filter((line) => line >= placed)
            .map((line) => (
              <li key={line}>
                <button
                  type="button"
                  className={wrong === line ? 'is-wrong' : undefined}
                  onClick={() => choose(line)}
                  data-testid={`line-${line}`}
                >
                  {order.lines[line]}
                </button>
              </li>
            ))}
        </ul>
      )}
      <div className="feedback" role="status">
        {solved ? (
          <p className="feedback--right">
            <strong>{t('quiz.right')}</strong> {order.explanation}
          </p>
        ) : wrong !== null ? (
          <p className="feedback--wrong">{t('order.wrong', { n: placed + 1 })}</p>
        ) : null}
      </div>
    </div>
  )
}
