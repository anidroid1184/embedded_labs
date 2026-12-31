import { useState } from 'react'

import { useLocale } from '@/shared/i18n'
import type { GameProps } from './ArcadeRound'
import type { ChoiceQuestion } from './questions'

type ChoiceGameProps = GameProps & { make: (right: number) => ChoiceQuestion }

/** Four answers. A wrong one shows the right one until the next tap. */
export function ChoiceGame({ make, onRight, onWrong }: ChoiceGameProps) {
  const { t } = useLocale()
  const [solved, setSolved] = useState(0)
  const [question, setQuestion] = useState(() => make(0))
  const [missed, setMissed] = useState<number | null>(null)

  function choose(index: number) {
    if (missed !== null) return
    if (index !== question.answer) {
      onWrong()
      setMissed(index)
      return
    }
    onRight()
    setSolved(solved + 1)
    setQuestion(make(solved + 1))
  }

  function skip() {
    setMissed(null)
    setQuestion(make(solved))
  }

  return (
    <div className="arcade-game">
      <p className="arcade-game__prompt" data-testid="arcade-prompt">
        {question.prompt}
      </p>
      <div className="arcade-game__choices">
        {question.choices.map((choice, index) => {
          let state: string | undefined
          if (missed === index) state = 'is-wrong'
          if (missed !== null && index === question.answer) state = 'is-right'
          return (
            <button
              key={index}
              type="button"
              className={state}
              aria-disabled={missed !== null}
              onClick={() => choose(index)}
            >
              {choice}
            </button>
          )
        })}
      </div>
      <div className="arcade-game__after" role="status">
        {missed !== null ? (
          <>
            <p>{t('arcade.was', { answer: question.choices[question.answer] })}</p>
            <button type="button" className="btn btn--primary" onClick={skip}>
              {t('player.next')}
            </button>
          </>
        ) : null}
      </div>
    </div>
  )
}
