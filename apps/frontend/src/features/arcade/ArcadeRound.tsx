import { useEffect, useRef, useState } from 'react'

import { useLocale } from '@/shared/i18n'
import { playSound } from '@/shared/sound'
import type { ArcadeGame } from '@/features/student/types'
import { Meter } from '@/features/game/Meter'
import { BitsGame } from './BitsGame'
import { ChoiceGame } from './ChoiceGame'
import { DOUBLE_FROM, MAX_SCORE, ROUND_SECONDS } from './games'
import { hexQuestion, opsQuestion } from './questions'

type ArcadeRoundProps = { game: ArcadeGame; onEnd: (score: number) => void }

export type GameProps = { onRight: () => void; onWrong: () => void }

/** One minute of a game: clock, score and combo. */
export function ArcadeRound({ game, onEnd }: ArcadeRoundProps) {
  const { t } = useLocale()
  const [left, setLeft] = useState(ROUND_SECONDS)
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)

  // The clock reads the latest score without starting again
  const finish = useRef(() => {})
  useEffect(() => {
    finish.current = () => onEnd(score)
  }, [onEnd, score])

  useEffect(() => {
    const end = Date.now() + ROUND_SECONDS * 1000
    const id = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setLeft(seconds)
      if (seconds > 0) return
      window.clearInterval(id)
      finish.current()
    }, 200)
    return () => window.clearInterval(id)
  }, [])

  function right() {
    playSound('right')
    const points = combo + 1 >= DOUBLE_FROM ? 2 : 1
    setCombo(combo + 1)
    setScore(Math.min(MAX_SCORE, score + points))
  }

  function wrong() {
    playSound('wrong')
    setCombo(0)
  }

  return (
    <section className="arcade-round" aria-label={t(`arcade.${game}`)}>
      <header className="arcade-round__hud">
        <span data-testid="arcade-score">{t('arcade.points', { n: score })}</span>
        {combo > 1 ? (
          <span className={`combo${combo >= DOUBLE_FROM ? ' is-hot' : ''}`} key={combo}>
            {t(combo >= DOUBLE_FROM ? 'arcade.double' : 'combo', { n: combo })}
          </span>
        ) : null}
        <span className={left <= 10 ? 'is-late' : undefined}>{t('arcade.seconds', { n: left })}</span>
      </header>
      <Meter
        value={left}
        max={ROUND_SECONDS}
        label={t('arcade.time')}
        tone={left <= 10 ? 'danger' : 'cyan'}
      />
      {game === 'bits' ? <BitsGame onRight={right} onWrong={wrong} /> : null}
      {game === 'hex' ? <ChoiceGame make={hexQuestion} onRight={right} onWrong={wrong} /> : null}
      {game === 'ops' ? <ChoiceGame make={opsQuestion} onRight={right} onWrong={wrong} /> : null}
    </section>
  )
}
