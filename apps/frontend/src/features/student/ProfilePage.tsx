import { ProfileData } from './ProfileData'
import { ProfileForm } from './ProfileForm'
import { UnitRegister } from '@/features/course/UnitRegister'
import { useLocale } from '@/shared/i18n'
import { BadgeList } from '@/features/game/BadgeList'
import { Meter } from '@/features/game/Meter'
import { useGame } from '@/features/game/useGame'
import { completedKeys, lessonState, recentDays } from '@/features/game/progress'
import { useStudent } from './context'

const ACTIVITY_DAYS = 16

export function ProfilePage() {
  const { locale, t } = useLocale()
  const { profile, progress, rounds, ready, failed } = useStudent()
  const { units, stats, level, streak, badges } = useGame()

  if (!ready) return null

  const completed = completedKeys(progress)
  const formatDay = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' })
  const figures = [
    [t('stats.xp'), stats.xp],
    [t('stats.streak'), streak],
    [t('stats.lessons'), `${stats.lessonsDone}/${stats.lessonsTotal}`],
    [t('stats.steps'), stats.steps],
  ]

  return (
    <main className="page-shell profile">
      <h1>{t('profile.title')}</h1>
      {failed ? (
        <p className="error" role="alert">
          {t('player.saveError')}
        </p>
      ) : null}
      {/* The key resets the form after restoring or deleting */}
      <ProfileForm key={`${profile.displayName}/${profile.avatar}`} />

      <section className="panel" aria-labelledby="stats-title">
        <h2 id="stats-title">{t('level.name', { n: level.number, name: level.name })}</h2>
        <Meter value={Math.round(level.fill * 100)} max={100} label={t('level.progress')} />
        <p className="profile__next">
          {level.next
            ? t('level.next', { n: level.next.from - stats.xp, name: level.next.name })
            : t('level.top')}
        </p>
        <dl className="figures">
          {figures.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <h3>{t('activity.title')}</h3>
        <p>{t('activity.sub')}</p>
        <ol className="activity">
          {recentDays(progress, rounds, ACTIVITY_DAYS).map(({ date, active }) => {
            const label = `${formatDay.format(date)}: ${active ? t('activity.on') : t('activity.off')}`
            return (
              <li key={date.getTime()} className={active ? 'is-on' : undefined} title={label}>
                <span aria-hidden="true">{active ? 1 : 0}</span>
                <span className="visually-hidden">{label}</span>
              </li>
            )
          })}
        </ol>
        <h3>{t('units.title')}</h3>
        <ul className="unit-list">
          {units.map((unit) => {
            const bits = unit.lessons.map((lesson) => lessonState(lesson, completed).complete)
            const label = t('path.progress', {
              done: bits.filter(Boolean).length,
              total: bits.length,
            })
            return (
              <li key={unit.slug}>
                <span>{unit.title}</span>
                <UnitRegister bits={bits} label={label} />
              </li>
            )
          })}
        </ul>
      </section>

      <section className="panel" aria-labelledby="badges-title">
        <h2 id="badges-title">{t('badges.title')}</h2>
        <p>
          {t('badges.sub', {
            n: badges.filter((badge) => badge.earned).length,
            total: badges.length,
          })}
        </p>
        <BadgeList badges={badges} />
      </section>

      <ProfileData />
    </main>
  )
}
