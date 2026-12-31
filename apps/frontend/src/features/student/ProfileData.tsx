import { useId, useState } from 'react'

import { useLocale } from '@/shared/i18n'
import type { MessageKey } from '@/shared/i18n/messages/en'
import { fromBackup, toBackup } from './data'
import { useStudent } from './context'

/** Backup, restore and delete. */
export function ProfileData() {
  const { t } = useLocale()
  const { profile, progress, rounds, backend, restore, remove } = useStudent()
  const [pasted, setPasted] = useState('')
  const [showBackup, setShowBackup] = useState(false)
  const [asking, setAsking] = useState(false)
  const [message, setMessage] = useState<MessageKey | null>(null)
  const id = useId()
  const backup = toBackup({ profile, progress, rounds })

  async function copy() {
    try {
      await navigator.clipboard.writeText(backup)
      setMessage('data.copied')
    } catch {
      setShowBackup(true)
      setMessage('data.copyFailed')
    }
  }

  async function restorePasted() {
    const data = fromBackup(pasted)
    if (!data) {
      setMessage('data.invalid')
      return
    }
    if (await restore(data)) {
      setPasted('')
      setMessage('data.restored')
    }
  }

  async function removeAll() {
    if (await remove()) {
      setAsking(false)
      setShowBackup(false)
      setMessage('data.removed')
    }
  }

  return (
    <section className="panel" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{t('data.title')}</h2>
      <p>{backend === 'api' ? t('data.api') : t('data.browser')}</p>
      <div className="controls">
        <button type="button" onClick={() => void copy()}>
          {t('data.copy')}
        </button>
        <button type="button" className="is-danger" onClick={() => setAsking(true)}>
          {t('data.remove')}
        </button>
      </div>
      {asking ? (
        <div className="confirm" role="alert">
          <p>{t('data.removeAsk')}</p>
          <div className="controls">
            <button type="button" className="is-danger" onClick={() => void removeAll()}>
              {t('data.removeYes')}
            </button>
            <button type="button" onClick={() => setAsking(false)}>
              {t('data.cancel')}
            </button>
          </div>
        </div>
      ) : null}
      {showBackup ? (
        <label className="field">
          <span>{t('data.backup')}</span>
          <textarea readOnly rows={3} value={backup} onFocus={(event) => event.target.select()} />
        </label>
      ) : null}
      <label className="field">
        <span>{t('data.paste')}</span>
        <textarea
          rows={3}
          value={pasted}
          onChange={(event) => setPasted(event.target.value)}
          data-testid="backup-input"
        />
      </label>
      <div className="controls">
        <button
          type="button"
          disabled={pasted.trim() === ''}
          onClick={() => void restorePasted()}
          data-testid="btn-restore"
        >
          {t('data.restore')}
        </button>
      </div>
      <p role="status">{message ? t(message) : null}</p>
    </section>
  )
}
