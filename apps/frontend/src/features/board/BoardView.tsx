import { useEffect, useRef, useState, type PointerEvent } from 'react'

import { useLocale } from '@/shared/i18n'
import { BOARDS } from './boards'
import type { BoardId } from '@/shared/minic'
import type { BoardScene, PinLevel } from './scene'

type BoardViewProps = {
  board: BoardId
  /** The output pins, in the order the program set them up. */
  levels?: PinLevel[]
  selected?: string | null
  onPick?: (id: string) => void
}

const NO_LEVELS: PinLevel[] = []
/** A finger that moves less than this is a tap, not a turn. */
const TAP = 8

/** The board in 3D. Drag sideways to turn it. The 3D library loads only when a board is shown. */
export function BoardView({ board, levels = NO_LEVELS, selected = null, onPick }: BoardViewProps) {
  const { t } = useLocale()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [scene, setScene] = useState<BoardScene | null>(null)
  const [failed, setFailed] = useState(false)
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    let created: BoardScene | undefined
    let cancelled = false
    const observer = new ResizeObserver(() => created?.resize())
    import('./scene')
      .then(async ({ createScene }) => {
        await document.fonts?.ready
        if (cancelled) return
        created = createScene(element, BOARDS[board])
        observer.observe(element)
        setScene(created)
        setFailed(false)
      })
      .catch((error: unknown) => {
        console.error(error)
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
      observer.disconnect()
      created?.dispose()
      setScene(null)
    }
  }, [board])

  useEffect(() => scene?.select(selected), [scene, selected])
  useEffect(() => scene?.light(levels), [scene, levels])

  function start(event: PointerEvent) {
    drag.current = { x: event.clientX, y: event.clientY, moved: 0 }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function move(event: PointerEvent) {
    const from = drag.current
    if (!from) return
    const dx = event.clientX - from.x
    const dy = event.clientY - from.y
    drag.current = { x: event.clientX, y: event.clientY, moved: from.moved + Math.abs(dx) + Math.abs(dy) }
    if (drag.current.moved > TAP) scene?.turn(dx * 0.008, dy * 0.006)
  }

  function end(event: PointerEvent<HTMLCanvasElement>) {
    const from = drag.current
    drag.current = null
    if (!from || from.moved > TAP || !scene || !onPick) return
    const box = event.currentTarget.getBoundingClientRect()
    const id = scene.pick(event.clientX - box.left, event.clientY - box.top)
    if (id) onPick(id)
  }

  if (failed) return <p className="board-view__failed">{t('board.failed')}</p>

  return (
    <div className="board-view">
      <canvas
        key={board}
        ref={canvas}
        role="img"
        aria-label={t('board.label', { name: BOARDS[board].name })}
        data-ready={scene !== null}
        data-testid="board-canvas"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={() => (drag.current = null)}
      />
      <div className="board-view__tools">
        <button type="button" onClick={() => scene?.view('top')}>
          {t('board.top')}
        </button>
        <button type="button" onClick={() => scene?.view('side')}>
          {t('board.side')}
        </button>
        <button type="button" aria-label={t('board.closer')} onClick={() => scene?.zoom(0.82)}>
          +
        </button>
        <button type="button" aria-label={t('board.farther')} onClick={() => scene?.zoom(1.22)}>
          −
        </button>
      </div>
    </div>
  )
}
