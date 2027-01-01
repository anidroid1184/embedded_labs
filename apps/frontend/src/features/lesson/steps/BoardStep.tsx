import { useState } from 'react'

import { BoardView } from '@/features/board/BoardView'
import { BOARDS } from '@/features/board/boards'
import type { BoardTask } from '@/features/course/types'
import { useLocale } from '@/shared/i18n'
import { localize } from '@/shared/i18n/localize'
import type { AnswerProps } from './answer'

/** Find a part on the 3D board. The list of names does the same without 3D. */
export function BoardStep({ task, onSolved, onMiss }: AnswerProps & { task: BoardTask }) {
  const { locale, t } = useLocale()
  const [selected, setSelected] = useState<string | null>(null)
  const [misses, setMisses] = useState(0)
  const { parts } = BOARDS[task.board]
  const solved = selected === task.part
  const part = parts.find(({ id }) => id === selected)

  function pick(id: string) {
    if (solved) return
    setSelected(id)
    if (id === task.part) {
      onSolved(misses + 1)
    } else {
      setMisses(misses + 1)
      onMiss()
    }
  }

  return (
    <div className="lab-step">
      <BoardView board={task.board} selected={selected} onPick={pick} />
      <ul className="explorer__parts" aria-label={t('boardStep.parts')}>
        {parts.map(({ id, name }) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={id === selected}
              disabled={solved && id !== selected}
              onClick={() => pick(id)}
              data-testid={`part-${id}`}
            >
              {localize(name, locale) as string}
            </button>
          </li>
        ))}
      </ul>
      <div className="feedback" role="status">
        {part ? (
          <p className={solved ? 'feedback--right' : 'feedback--wrong'}>
            <strong>{solved ? t('quiz.right') : t('boardStep.wrong', { name: localize(part.name, locale) as string })}</strong>{' '}
            {localize(part.about, locale) as string}
          </p>
        ) : selected ? (
          <p className="feedback--wrong">{t('boardStep.pin')}</p>
        ) : null}
      </div>
    </div>
  )
}
