import { useLocale } from '@/shared/i18n'
import type { Badge } from './badges'
import { PixelArt } from './PixelArt'

export function BadgeList({ badges }: { badges: Badge[] }) {
  const { t } = useLocale()
  return (
    <ul className="badges">
      {badges.map(({ id, sprite, value, goal, earned }) => (
        <li key={id} className={earned ? 'is-earned' : undefined}>
          <PixelArt sprite={sprite} />
          <div>
            <strong>{t(`badge.${id}`)}</strong>
            <p>{t(`badge.${id}.how`)}</p>
            <span className="badges__state">
              {earned ? t('badge.earned') : t('path.progress', { done: value, total: goal })}
            </span>
          </div>
        </li>
      ))}
    </ul>
  )
}
