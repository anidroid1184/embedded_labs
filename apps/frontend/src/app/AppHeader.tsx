import { Link, NavLink } from 'react-router-dom'

import { useLocale } from '@/shared/i18n'
import { useCourse } from '@/features/course/useCourse'
import { courseStats, streak } from '@/features/game/progress'
import { useStudent } from '@/features/student/context'
import { Avatar } from '@/features/student/Avatar'
import { LanguageToggle } from '@/shared/i18n/LanguageToggle'

export function AppHeader() {
  const { t } = useLocale()
  const { profile, progress } = useStudent()
  const { units } = useCourse()
  const days = streak(progress)

  return (
    <header className="app-header">
      <div className="app-header__inner">
        <Link to="/" className="app-header__brand">
          {t('brand.name')}
        </Link>
        <nav className="app-header__nav" aria-label={t('nav.main')}>
          <NavLink to="/" end>
            {t('nav.path')}
          </NavLink>
          <NavLink to="/profile" className="app-header__profile" data-testid="nav-profile">
            <Avatar profile={profile} />
            <span>{profile.displayName || t('nav.profile')}</span>
          </NavLink>
        </nav>
        <p className="app-header__stats">
          <span data-testid="xp">{t('nav.xp', { n: courseStats(units, progress).xp })}</span>
          {days > 1 ? <span>{t('nav.streak', { n: days })}</span> : null}
        </p>
        <LanguageToggle />
      </div>
    </header>
  )
}
