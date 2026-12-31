import type { LessonStep, StepTable } from '@/features/course/types'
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
    </>
  )
}
