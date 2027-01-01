import type { LessonStep, StepTable } from '@/features/course/types'
import { Experiment } from '@/features/explore/Experiment'
import { useLocale } from '@/shared/i18n'
import { RegisterView } from './RegisterView'

function Table({ table }: { table: StepTable }) {
  return (
    <div className="step-table" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {table.columns.map((column, index) => (
              <th key={index} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, index) => (
                <td key={index}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** More detail and where to check it, closed until the student asks for it. */
function DeepDive({ step: { more, sources } }: { step: LessonStep }) {
  const { t } = useLocale()
  if (!more && !sources) return null
  return (
    <details className="deep-dive">
      <summary>{t('player.more')}</summary>
      {more?.split('\n\n').map((text) => <p key={text}>{text}</p>)}
      {sources ? (
        <ul>
          {sources.map(({ title, url, lang }) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noreferrer">
                {title}
              </a>{' '}
              <span>({t(`links.${lang}`)})</span>
            </li>
          ))}
        </ul>
      ) : null}
    </details>
  )
}

/** The parts any kind of step can carry. */
export function StepExtras({ step }: { step: LessonStep }) {
  return (
    <>
      {step.register ? <RegisterView register={step.register} /> : null}
      {step.table ? <Table table={step.table} /> : null}
      {step.code ? (
        <pre className="step-code" tabIndex={0}>
          <code>{step.code.source}</code>
        </pre>
      ) : null}
      {step.experiment ? <Experiment key={step.id} id={step.experiment} /> : null}
      <DeepDive key={`${step.id}-more`} step={step} />
    </>
  )
}
