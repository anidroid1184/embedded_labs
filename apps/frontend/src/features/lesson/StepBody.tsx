import type { LessonStep } from '@/features/course/types'
import { AsmStep } from '@/features/lesson/steps/AsmStep'
import { BitPlayer } from '@/features/lesson/steps/BitPlayer'
import { BoardStep } from '@/features/lesson/steps/BoardStep'
import { ChallengeStep } from '@/features/lesson/steps/ChallengeStep'
import { CodeStep } from '@/features/lesson/steps/CodeStep'
import { DebugStep } from '@/features/lesson/steps/DebugStep'
import { MatchStep } from '@/features/lesson/steps/MatchStep'
import { OrderStep } from '@/features/lesson/steps/OrderStep'
import { QuizStep } from '@/features/lesson/steps/QuizStep'
import { StepExtras } from '@/features/lesson/steps/StepExtras'

type StepBodyProps = {
  step: LessonStep
  onSolved: (attempts: number) => void
  onMiss: () => void
}

/** What the student sees and does in a step, whatever its kind. */
export function StepBody({ step, ...answer }: StepBodyProps) {
  return (
    <>
      <StepExtras step={step} />
      {step.kind === 'bit_op' || step.kind === 'mask' ? (
        <BitPlayer key={step.id} visual={step.visual} />
      ) : null}
      {step.kind === 'quiz' ? (
        <QuizStep key={step.id} quiz={step.quiz} {...answer} />
      ) : null}
      {step.kind === 'challenge' ? (
        <ChallengeStep key={step.id} challenge={step.challenge} {...answer} />
      ) : null}
      {step.kind === 'match' ? (
        <MatchStep key={step.id} match={step.match} {...answer} />
      ) : null}
      {step.kind === 'order' ? (
        <OrderStep key={step.id} order={step.order} {...answer} />
      ) : null}
      {step.kind === 'asm_run' ? <AsmStep key={step.id} task={step.asm} /> : null}
      {step.kind === 'asm' ? <AsmStep key={step.id} task={step.asm} {...answer} /> : null}
      {step.kind === 'code_run' ? <CodeStep key={step.id} task={step.program} /> : null}
      {step.kind === 'code' ? <CodeStep key={step.id} task={step.program} {...answer} /> : null}
      {step.kind === 'debug' ? <DebugStep key={step.id} task={step.debug} {...answer} /> : null}
      {step.kind === 'board' ? <BoardStep key={step.id} task={step.board} {...answer} /> : null}
    </>
  )
}
