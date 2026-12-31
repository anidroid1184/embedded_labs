import { useLocale } from '@/shared/i18n'
import type { Signal as SignalLevel } from './progress'

/** Up to three LEDs: how clean the lesson was. */
export function Signal({ level, large = false }: { level: SignalLevel; large?: boolean }) {
  const { t } = useLocale()
  return (
    <span
      className={`signal${large ? ' signal--large' : ''}`}
      role="img"
      aria-label={t('signal.label', { n: level })}
    >
      {[1, 2, 3].map((bar) => (
        <span key={bar} className={bar <= level ? 'is-on' : undefined} />
      ))}
    </span>
  )
}
