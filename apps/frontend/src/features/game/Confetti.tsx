import type { CSSProperties } from 'react'

const BITS = 28

/** Bits raining over the page. Hidden when the system asks for less motion. */
export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: BITS }, (_, index) => (
        <span
          key={index}
          style={
            {
              left: `${(index * 37) % 100}%`,
              '--delay': `${(index * 71) % 600}ms`,
              '--turn': `${((index * 53) % 360) - 180}deg`,
            } as CSSProperties
          }
        >
          {index % 3 === 0 ? 0 : 1}
        </span>
      ))}
    </div>
  )
}
