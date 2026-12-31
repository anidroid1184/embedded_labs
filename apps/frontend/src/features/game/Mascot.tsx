import type { Avatar } from '@/features/student/types'
import { useStudent } from '@/features/student/context'

export type Mood = 'idle' | 'happy' | 'sad'

const COLORS: Record<Avatar, string> = {
  green: 'var(--primary)',
  cyan: 'var(--cyan)',
  amber: 'var(--amber)',
  red: '#ff6b6b',
}

const MOUTHS: Record<Mood, string> = {
  idle: 'M27 37h10',
  happy: 'M25 35v3h14v-3',
  sad: 'M26 39v-3h12v3',
}

/** Nibble, a chip with four pins on each side. It wears the student's color. */
export function Mascot({ mood = 'idle', className = '' }: { mood?: Mood; className?: string }) {
  const { profile } = useStudent()
  return (
    <svg
      className={`mascot mascot--${mood} ${className}`}
      viewBox="0 0 64 64"
      style={{ color: COLORS[profile.avatar] }}
      aria-hidden="true"
    >
      <g className="mascot__body">
        <path
          className="mascot__pins"
          d="M4 17h9M4 25h9M4 33h9M4 41h9M51 17h9M51 25h9M51 33h9M51 41h9"
        />
        <rect className="mascot__chip" x="13" y="8" width="38" height="42" rx="4" />
        <path className="mascot__notch" d="M27 8a5 5 0 0 0 10 0" />
        <g className="mascot__eyes">
          <rect x="20" y="20" width="9" height="10" />
          <rect x="35" y="20" width="9" height="10" />
        </g>
        <g className="mascot__pupils">
          <rect x="24" y="23" width="4" height="5" />
          <rect x="39" y="23" width="4" height="5" />
        </g>
        <path className="mascot__mouth" d={MOUTHS[mood]} />
      </g>
      <path className="mascot__feet" d="M24 50v7h-5M40 50v7h5" />
    </svg>
  )
}
