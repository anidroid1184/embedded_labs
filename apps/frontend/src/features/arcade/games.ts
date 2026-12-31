import type { ArcadeGame } from '@/features/student/types'

/** Each game opens after the lesson that teaches it. */
export const GAMES: Array<{ id: ArcadeGame; lesson: string }> = [
  { id: 'bits', lesson: 'bits-and-bytes' },
  { id: 'hex', lesson: 'number-bases' },
  { id: 'ops', lesson: 'bitwise-basics' },
]

export const ROUND_SECONDS = 60
export const MAX_SCORE = 200
/** From this many in a row, every answer is worth double. */
export const DOUBLE_FROM = 5
