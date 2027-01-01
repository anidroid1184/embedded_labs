import type { LessonStep } from '@/features/course/types'

/** Steps with a right answer. The others are only read or watched. */
const GRADED = new Set<LessonStep['kind']>([
  'quiz', 'challenge', 'match', 'order', 'asm', 'code', 'debug', 'board',
])

export const needsAnswer = (step: LessonStep) => GRADED.has(step.kind)
