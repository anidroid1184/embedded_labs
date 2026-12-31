import { useLocale } from '@/shared/i18n'
import type { MessageKey } from '@/shared/i18n/messages/en'
import type { Mission } from './missions'
import { Meter } from './Meter'
import { XP_PER_MISSION } from './progress'

export function MissionList({ missions }: { missions: Mission[] }) {
  const { t } = useLocale()
  return (
    <ul className="missions">
      {missions.map(({ kind, goal, value, done }) => {
        const key: MessageKey = goal === 1 ? `mission.${kind}.one` : `mission.${kind}`
        const text = t(key, { n: goal })
        return (
          <li key={kind} className={done ? 'is-done' : undefined}>
            <span className="missions__bit" aria-hidden="true">
              {done ? 1 : 0}
            </span>
            <span className="missions__text">{text}</span>
            <span className="missions__xp">
              {done ? t('mission.done') : t('mission.xp', { n: XP_PER_MISSION })}
            </span>
            <Meter value={value} max={goal} label={text} tone="cyan" />
          </li>
        )
      })}
    </ul>
  )
}
