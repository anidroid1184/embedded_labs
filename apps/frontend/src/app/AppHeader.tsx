import { Link, NavLink } from 'react-router-dom'

import { useLocale } from '@/shared/i18n'
import { useGame } from '@/features/game/useGame'
import { useStudent } from '@/features/student/context'
import { Avatar } from '@/features/student/Avatar'
import { LanguageToggle } from '@/shared/i18n/LanguageToggle'
import { SoundToggle } from './SoundToggle'

export function AppHeader() {
  const { t } = useLocale()
  const { profile } = useStudent()
  const { stats, level, streak } = useGame()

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
          <NavLink to="/lab">{t('nav.lab')}</NavLink>
          <NavLink to="/arcade">{t('nav.arcade')}</NavLink>
          <NavLink to="/profile" className="app-header__profile" data-testid="nav-profile">
            <Avatar profile={profile} />
            <span>{profile.displayName || t('nav.profile')}</span>
          </NavLink>
        </nav>
        <p className="app-header__stats">
          <span data-testid="xp">{t('nav.xp', { n: stats.xp })}</span>
          <span>{level.name}</span>
          {streak > 1 ? <span>{t('nav.streak', { n: streak })}</span> : null}
        </p>
        <SoundToggle />
        <LanguageToggle />
      </div>
    </header>
  )
}
