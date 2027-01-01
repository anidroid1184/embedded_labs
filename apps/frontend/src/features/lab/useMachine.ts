import { useCallback, useEffect, useRef, useState } from 'react'

import { CError, Machine, parse, type BoardId, type FrameView, type InputEvent, type Pin } from '@/shared/minic'

export type MachineStatus = 'idle' | 'running' | 'paused' | 'ended' | 'error'

export type PinView = { gpio: number; mode: Pin['mode']; level: number }

export type Snapshot = {
  status: MachineStatus
  line: number | null
  frames: FrameView[]
  output: string
  pins: PinView[]
  time: number
  error: CError | null
}

const EMPTY: Snapshot = { status: 'idle', line: null, frames: [], output: '', pins: [], time: 0, error: null }
const EVENTS_PER_FRAME = 4000

type Options = { source: string; board?: BoardId; inputs?: InputEvent[]; breakpoints: ReadonlySet<number> }

/** Runs a C program in the page: in real time, or one line at a time. */
export function useMachine({ source, board, inputs, breakpoints }: Options) {
  const machine = useRef<Machine | null>(null)
  const frame = useRef(0)
  const [snapshot, setSnapshot] = useState<Snapshot>(EMPTY)

  const show = useCallback((status: MachineStatus, error: CError | null = null) => {
    const current = machine.current
    if (!current) {
      setSnapshot({ ...EMPTY, status, error, line: error?.line ?? null })
      return
    }
    setSnapshot({
      status,
      error,
      line: status === 'ended' ? null : current.line,
      frames: current.view(),
      output: current.output,
      pins: [...current.pins].map(([gpio, { mode, level }]) => ({ gpio, mode, level })),
      time: current.time,
    })
  }, [])

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
  }, [])

  useEffect(() => stop, [stop])

  /** Runs the action on the machine, starting one if needed. */
  const attempt = (action: (current: Machine) => void) => {
    stop()
    try {
      machine.current ??= new Machine(parse(source), board, inputs)
      action(machine.current)
    } catch (error) {
      if (!(error instanceof CError)) throw error
      show('error', error)
    }
  }

  const step = () =>
    attempt((current) => {
      for (;;) {
        const event = current.next()
        if (event.kind === 'wait') continue
        show(event.kind === 'end' ? 'ended' : 'paused')
        return
      }
    })

  const play = () =>
    attempt((current) => {
      const offset = performance.now() - current.time
      const tick = (now: number) => {
        attempt(() => {
          // Without a board there is nothing to watch in real time
          const until = board ? now - offset : Infinity
          for (let i = 0; i < EVENTS_PER_FRAME && current.time <= until; i += 1) {
            const event = current.next()
            if (event.kind === 'end') return show('ended')
            if (event.kind === 'line' && breakpoints.has(event.line)) return show('paused')
          }
          show('running')
          frame.current = requestAnimationFrame(tick)
        })
      }
      show('running')
      frame.current = requestAnimationFrame(tick)
    })

  const pause = () => {
    stop()
    show('paused')
  }

  const reset = useCallback(() => {
    stop()
    machine.current = null
    setSnapshot(EMPTY)
  }, [stop])

  const setInput = (pin: number, value: number) => machine.current?.setInput(pin, value)

  return { ...snapshot, step, play, pause, reset, setInput }
}
