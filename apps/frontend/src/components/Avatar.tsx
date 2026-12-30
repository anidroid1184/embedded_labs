import type { Profile } from '../lib/student/types'

type AvatarProps = { profile: Profile; large?: boolean }

/** A bit in the student's color, with their initial. */
export function Avatar({ profile, large = false }: AvatarProps) {
  const initial = [...profile.displayName][0]?.toUpperCase() ?? '1'
  return (
    <span
      className={`avatar avatar--${profile.avatar}${large ? ' avatar--large' : ''}`}
      aria-hidden="true"
    >
      {initial}
    </span>
  )
}
