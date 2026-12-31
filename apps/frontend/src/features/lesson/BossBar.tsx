import { useLocale } from '@/shared/i18n'
import { Meter } from '@/features/game/Meter'
import { PixelArt } from '@/features/game/PixelArt'
import type { Sprite } from '@/features/game/sprites'

type BossBarProps = { name: string; sprite: Sprite; health: number; total: number }

/** The bug of the unit. Every right answer takes one point of health. */
export function BossBar({ name, sprite, health, total }: BossBarProps) {
  const { t } = useLocale()
  return (
    <div className="boss" data-testid="boss">
      {/* The key repeats the hit animation */}
      <PixelArt key={health} sprite={sprite} className={health < total ? 'is-hit' : ''} />
      <div>
        <p>
          <strong>{name}</strong>
          <span>{t('boss.health', { n: health, total })}</span>
        </p>
        <Meter value={health} max={total} label={t('boss.label', { name })} tone="danger" />
      </div>
    </div>
  )
}
