import { useState } from 'react'

import { useLocale } from '@/shared/i18n'
import { localize } from '@/shared/i18n/localize'
import type { BoardId } from '@/shared/minic'
import { BOARDS } from './boards'
import { BoardView } from './BoardView'

const ORDER: BoardId[] = ['uno', 'esp32', 'pico']

/** Walk around the boards and find out what each part does. */
export function BoardExplorer() {
  const { locale, t } = useLocale()
  const [boardId, setBoardId] = useState<BoardId>('uno')
  const [selected, setSelected] = useState<string | null>('mcu')
  const board = BOARDS[boardId]
  const part = board.parts.find(({ id }) => id === selected)
  const pin = selected?.startsWith('pin:') ? board.pins[Number(selected.slice(4))] : undefined

  function change(id: BoardId) {
    setBoardId(id)
    setSelected('mcu')
  }

  return (
    <div className="explorer">
      <div className="tabs" role="group" aria-label={t('board.choose')}>
        {ORDER.map((id) => (
          <button key={id} type="button" aria-pressed={id === boardId} onClick={() => change(id)}>
            {BOARDS[id].name}
          </button>
        ))}
      </div>
      <p>{localize(board.summary, locale) as string}</p>
      <BoardView board={boardId} selected={selected} onPick={setSelected} />
      <p className="explorer__help">{t('board.help')}</p>
      <div className="explorer__about" role="status" data-testid="part-about">
        {part ? (
          <>
            <h3>{localize(part.name, locale) as string}</h3>
            <p>{localize(part.about, locale) as string}</p>
          </>
        ) : null}
        {pin ? (
          <>
            <h3>{t('board.pin', { name: pin.label })}</h3>
            <p>{pin.gpio === undefined ? t('board.pinPower') : t('board.pinGpio', { n: pin.gpio })}</p>
          </>
        ) : null}
      </div>
      <ul className="explorer__parts">
        {board.parts.map(({ id, name }) => (
          <li key={id}>
            <button type="button" aria-pressed={id === selected} onClick={() => setSelected(id)}>
              {localize(name, locale) as string}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
