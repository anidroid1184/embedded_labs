import { useState } from 'react'

import { useLocale } from '@/shared/i18n'
import type { Quiz } from '@/features/course/types'
import type { AnswerProps } from './answer'

type QuizStepProps = AnswerProps & { quiz: Quiz }

export function QuizStep({ quiz, onSolved, onMiss }: QuizStepProps) {
  const { t } = useLocale()
  const [tried, setTried] = useState<number[]>([])
  const solved = tried.includes(quiz.answer)

  function choose(index: number) {
    if (solved || tried.includes(index)) return
    setTried([...tried, index])
    if (index === quiz.answer) onSolved(tried.length + 1)
    else onMiss()
  }

  return (
    <div className="quiz">
      <ul className="quiz__choices" aria-label={t('quiz.label')}>
        {quiz.choices.map((choice, index) => {
          const isRight = tried.includes(index) && index === quiz.answer
          const isWrong = tried.includes(index) && index !== quiz.answer
          return (
            <li key={index}>
              <button
                type="button"
                className={isRight ? 'is-right' : isWrong ? 'is-wrong' : undefined}
                aria-disabled={solved || isWrong}
                onClick={() => choose(index)}
                data-testid={`choice-${index}`}
              >
                <span className="quiz__key" aria-hidden="true">
                  {index}
                </span>
                {choice}
              </button>
            </li>
          )
        })}
      </ul>
      <div className="feedback" role="status">
        {solved ? (
          <p className="feedback--right">
            <strong>{t('quiz.right')}</strong> {quiz.explanation}
          </p>
        ) : tried.length > 0 ? (
          <p className="feedback--wrong">{t('quiz.wrong')}</p>
        ) : null}
      </div>
    </div>
  )
}
