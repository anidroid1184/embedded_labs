import { ProfileData } from '../components/ProfileData'
import { ProfileForm } from '../components/ProfileForm'
import { UnitRegister } from '../components/path/UnitRegister'
import { useLocale } from '../i18n'
import { useCourse } from '../lib/course/useCourse'
import { completedKeys, courseStats, lessonState, recentDays, streak } from '../lib/student/stats'
import { useStudent } from '../student/context'

const ACTIVITY_DAYS = 16

export function ProfilePage() {
  const { locale, t } = useLocale()
  const { profile, progress, ready, failed } = useStudent()
  const { units } = useCourse()

  if (!ready) return null

  const stats = courseStats(units, progress)
  const completed = completedKeys(progress)
  const formatDay = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' })
  const figures = [
    [t('stats.xp'), stats.xp],
    [t('stats.streak'), streak(progress)],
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
        <h2 id="stats-title">{t('stats.title')}</h2>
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
          {recentDays(progress, ACTIVITY_DAYS).map(({ date, active }) => {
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

      <ProfileData />
    </main>
  )
}
