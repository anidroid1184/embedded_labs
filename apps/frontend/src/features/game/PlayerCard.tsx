import { useLocale } from '@/shared/i18n'
import { useStudent } from '@/features/student/context'
import { Mascot } from './Mascot'
import { Meter } from './Meter'
import { MissionList } from './MissionList'
import { useGame } from './useGame'

/** Level, streak and today's missions. */
export function PlayerCard() {
  const { t } = useLocale()
  const { profile } = useStudent()
  const { stats, level, streak, missions } = useGame()
  const allDone = missions.every((mission) => mission.done)
  const levelText = level.next
    ? t('level.next', { n: level.next.from - stats.xp, name: level.next.name })
    : t('level.top')

  return (
    <section className="player-card" aria-labelledby="player-card-title" data-testid="player-card">
      <header className="player-card__top">
        <Mascot mood={allDone ? 'happy' : 'idle'} />
        <div>
          <h2 id="player-card-title">{profile.displayName || t('profile.anonymous')}</h2>
          <p className="player-card__level">{t('level.name', { n: level.number, name: level.name })}</p>
          <Meter value={Math.round(level.fill * 100)} max={100} label={t('level.progress')} />
          <p className="player-card__next">{levelText}</p>
        </div>
      </header>
      <h3>{t('missions.title')}</h3>
      <MissionList missions={missions} />
      <p className="player-card__streak">
        {streak > 0 ? t(streak === 1 ? 'streak.one' : 'streak.many', { n: streak }) : t('streak.none')}
      </p>
    </section>
  )
}
