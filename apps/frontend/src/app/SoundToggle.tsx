import { useLocale } from '@/shared/i18n'
import { useSound } from '@/shared/sound'

export function SoundToggle() {
  const { t } = useLocale()
  const { on, toggle } = useSound()
  return (
    <button
      type="button"
      className={`sound-toggle${on ? ' is-on' : ''}`}
      aria-label={t('sound.label')}
      aria-pressed={on}
      onClick={toggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4z" />
        <path className="sound-toggle__waves" d={on ? 'M16 9v6M20 6v12' : 'M16 9l5 6M21 9l-5 6'} />
      </svg>
    </button>
  )
}
