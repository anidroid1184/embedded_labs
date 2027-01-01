import { useState } from 'react'

import { CodeRunner } from '@/features/lab/CodeRunner'
import type { CodeTask } from '@/features/course/types'
import type { AnswerProps } from './answer'
import { Help } from './Help'

type CodeStepProps = Partial<AnswerProps> & { task: CodeTask }

/** C to watch, or to complete when the task has a goal. */
export function CodeStep({ task, onSolved, onMiss }: CodeStepProps) {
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
      <CodeRunner
        source={source}
        onSourceChange={task.goal ? setSource : undefined}
        board={task.board}
        inputs={task.inputs}
        runMs={task.runMs}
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
