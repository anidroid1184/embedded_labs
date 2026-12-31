import { toBitArray } from '@/shared/bit-engine'
import type { Sprite } from './sprites'

type PixelArtProps = { sprite: Sprite; className?: string }

/** Draws a sprite: every 1 is a pixel, in the current text color. */
export function PixelArt({ sprite, className = '' }: PixelArtProps) {
  return (
    <svg className={`pixel-art ${className}`} viewBox="0 0 8 8" aria-hidden="true">
      {sprite.flatMap((row, y) =>
        toBitArray(row, 8).map((bit, x) =>
          bit ? <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" /> : null,
        ),
      )}
    </svg>
  )
}
