import { useState } from 'react'

import { useLocale } from '@/shared/i18n'
import { shuffled } from '@/shared/shuffle'
import type { Match } from '@/features/course/types'
import type { AnswerProps } from './answer'

type Side = 'left' | 'right'
type Pick = { side: Side; pair: number }

/** Tap one card on each side. A pair stays together once it is right. */
export function MatchStep({ match, onSolved, onMiss }: AnswerProps & { match: Match }) {
  const { t } = useLocale()
  const [rightOrder] = useState(() => shuffled(match.pairs.map((_, index) => index)))
  const [paired, setPaired] = useState<number[]>([])
  const [picked, setPicked] = useState<Pick | null>(null)
  const [wrong, setWrong] = useState<Pick[]>([])
  const [misses, setMisses] = useState(0)
  const solved = paired.length === match.pairs.length

  function pick(side: Side, pair: number) {
    if (paired.includes(pair)) return
    setWrong([])
    if (!picked || picked.side === side) {
      const again = picked?.side === side && picked.pair === pair
      setPicked(again ? null : { side, pair })
      return
    }
    setPicked(null)
    if (picked.pair !== pair) {
      setWrong([picked, { side, pair }])
      setMisses(misses + 1)
      onMiss()
      return
    }
    setPaired([...paired, pair])
    if (paired.length + 1 === match.pairs.length) onSolved(misses + 1)
  }

  const card = (side: Side, pair: number) => {
    const is = (item: Pick) => item.side === side && item.pair === pair
    const place = paired.indexOf(pair)
    let state = ''
    if (picked && is(picked)) state = 'is-picked'
    if (wrong.some(is)) state = 'is-wrong'
    if (place >= 0) state = 'is-right'
    return (
      <li key={pair}>
        <button
          type="button"
          className={state}
          aria-pressed={picked !== null && is(picked)}
          aria-disabled={place >= 0}
          onClick={() => pick(side, pair)}
          data-testid={`${side}-${pair}`}
        >
          {match.pairs[pair][side]}
          {place >= 0 ? (
            <span className="match__number">
              <span className="visually-hidden">{t('match.pair')} </span>
              {place + 1}
            </span>
          ) : null}
        </button>
      </li>
    )
  }

  return (
    <div>
      <div className="match">
        <ul aria-label={t('match.left')}>{match.pairs.map((_, pair) => card('left', pair))}</ul>
        <ul aria-label={t('match.right')}>{rightOrder.map((pair) => card('right', pair))}</ul>
      </div>
      <div className="feedback" role="status">
        {solved ? (
          <p className="feedback--right">
            <strong>{t('match.done')}</strong>
          </p>
        ) : wrong.length > 0 ? (
          <p className="feedback--wrong">{t('match.wrong')}</p>
        ) : null}
      </div>
    </div>
  )
}
