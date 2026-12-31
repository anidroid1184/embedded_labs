import { useMemo } from 'react'

import { useCourse } from '@/features/course/useCourse'
import { useStudent } from '@/features/student/context'
import { badges } from './badges'
import { levelFor } from './levels'
import { todayMissions } from './missions'
import { courseStats, streak } from './progress'

/** The student's game, worked out from what they have done. */
export function useGame() {
  const { units } = useCourse()
  const { progress, rounds } = useStudent()
  return useMemo(() => {
    const stats = courseStats(units, progress, rounds)
    return {
      units,
      stats,
      level: levelFor(stats.xp),
      streak: streak(progress, rounds),
      missions: todayMissions(units, progress, rounds),
      badges: badges(units, progress, rounds),
    }
  }, [units, progress, rounds])
}
