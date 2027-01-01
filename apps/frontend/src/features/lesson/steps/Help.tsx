import { useLocale } from '@/shared/i18n'

type HelpProps = {
  hint?: string
  solution?: string
  attempts: number
  solved: boolean
  changed: boolean
  onRestart: () => void
}

/** Tries before the solution can be opened. */
const TRIES = 3

export function Help({ hint, solution, attempts, solved, changed, onRestart }: HelpProps) {
  const { t } = useLocale()
  return (
    <>
      {solved ? (
        <p className="feedback--right" role="status">
          <strong>{t('code.right')}</strong>
        </p>
      ) : null}
      {hint ? (
        <details className="hint">
          <summary>{t('challenge.hint')}</summary>
          <p>{hint}</p>
        </details>
      ) : null}
      {solution && (solved || attempts >= TRIES) ? (
        <details className="hint" data-testid="solution">
          <summary>{t('code.solution')}</summary>
          <pre>
            <code>{solution}</code>
          </pre>
        </details>
      ) : null}
      {changed && !solved ? (
        <button type="button" className="link-button" onClick={onRestart}>
          {t('code.restart')}
        </button>
      ) : null}
    </>
  )
}
