import { useEffect, useMemo, useState } from 'react'

import { usePrefersReducedMotion } from '@/shared/usePrefersReducedMotion'
import { useLocale } from '@/shared/i18n'
import type { MessageKey } from '@/shared/i18n/messages/en'
import { buildAnimation, type BitVisual } from '@/shared/bit-engine'
import { BitCanvas } from './BitCanvas'

const PLAY_STEP_MS = 850

export function BitPlayer({ visual }: { visual: BitVisual }) {
  const { t } = useLocale()
  const reduceMotion = usePrefersReducedMotion()
  const [frameIndex, setFrameIndex] = useState(0)
  const [playing, setPlaying] = useState(false)

  const animation = useMemo(
    () => buildAnimation(visual, (key, vars) => t(key as MessageKey, vars)),
    [visual, t],
  )
  const lastFrame = animation.frames.length - 1

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(
      () => {
        setFrameIndex((current) => Math.min(current + 1, lastFrame))
        if (frameIndex + 1 >= lastFrame) setPlaying(false)
      },
      reduceMotion ? 0 : PLAY_STEP_MS,
    )
    return () => window.clearTimeout(timer)
  }, [playing, frameIndex, lastFrame, reduceMotion])

  function show(index: number, play = false) {
    setFrameIndex(index)
    setPlaying(play)
  }

  return (
    <>
      <BitCanvas
        bitWidth={animation.bitWidth}
        frame={animation.frames[frameIndex]}
        frameIndex={frameIndex}
        frameCount={animation.frames.length}
      />
      <div className="controls">
        <button
          type="button"
          onClick={() => show(frameIndex === lastFrame ? 0 : frameIndex, true)}
          data-testid="btn-play"
          className={playing ? 'is-playing' : undefined}
        >
          {playing ? t('player.playing') : t('player.play')}
        </button>
        <button
          type="button"
          onClick={() => show(frameIndex + 1)}
          disabled={frameIndex === lastFrame}
          data-testid="btn-step"
        >
          {t('player.step')}
        </button>
        <button
          type="button"
          onClick={() => show(0)}
          disabled={frameIndex === 0}
          data-testid="btn-reset"
        >
          {t('player.reset')}
        </button>
      </div>
    </>
  )
}
