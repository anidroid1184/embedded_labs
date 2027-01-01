import { useLocale } from '@/shared/i18n'

export type GoalRow = { name: string; expected: string; actual: string; ok: boolean }

/** What was asked for next to what the program did. */
export function GoalList({ rows }: { rows: GoalRow[] }) {
  const { t } = useLocale()
  return (
    <table className="goal-list" data-testid="goal-list">
      <thead>
        <tr>
          <th scope="col">{t('lab.check')}</th>
          <th scope="col">{t('lab.expected')}</th>
          <th scope="col">{t('lab.actual')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.name} className={row.ok ? 'is-ok' : 'is-off'}>
            <th scope="row">{row.name}</th>
            <td>{row.expected}</td>
            <td>
              {row.actual}
              <span className="visually-hidden"> {row.ok ? t('quiz.right') : t('lab.different')}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
