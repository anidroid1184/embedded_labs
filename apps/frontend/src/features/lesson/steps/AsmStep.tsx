import { useState } from 'react'

import { AsmRunner } from '@/features/lab/AsmRunner'
import type { AsmTask } from '@/features/course/types'
import type { AnswerProps } from './answer'
import { Help } from './Help'

type AsmStepProps = Partial<AnswerProps> & { task: AsmTask }

/** Assembly to watch, or to complete when the task has a goal. */
export function AsmStep({ task, onSolved, onMiss }: AsmStepProps) {
  const [source, setSource] = useState(task.source)
  const [attempts, setAttempts] = useState(0)
  const [solved, setSolved] = useState(false)

  function result(ok: boolean) {
    if (solved) return
    setAttempts(attempts + 1)
    setSolved(ok)
    if (ok) onSolved?.(attempts + 1)
    else onMiss?.()
  }

  return (
    <div className="lab-step">
      <AsmRunner
        source={source}
        onSourceChange={task.goal ? setSource : undefined}
        input={task.input}
        goal={task.goal}
        onResult={result}
      />
      {task.goal ? (
        <Help
          {...task}
          attempts={attempts}
          solved={solved}
          changed={source !== task.source}
          onRestart={() => setSource(task.source)}
        />
      ) : null}
    </div>
  )
}
