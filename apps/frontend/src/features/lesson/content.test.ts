import { describe, expect, it } from 'vitest'

import { BOARDS } from '@/features/board/boards'
import type { LessonStep } from '@/features/course/types'
import { bossSprite } from '@/features/game/sprites'
import { assemble, boot, checkGoal, run, type AsmGoal } from '@/shared/asm'
import { checkProgram } from '@/shared/minic'
import { applyFix } from './steps/applyFix'

const files = import.meta.glob<{ steps?: LessonStep[] }>('../../../../../content/units/*/*.json', {
  eager: true,
  import: 'default',
})

const steps = Object.entries(files).flatMap(([file, { steps: list = [] }]) =>
  list.map((step) => ({ name: `${file.split('/units/')[1]} ${step.id}`, step })),
)

function runAsm(source: string, input = 0) {
  const program = assemble(source)
  return { program, ...run(program, boot(program, input)) }
}

function asmPasses(source: string, goal: AsmGoal, input?: number): boolean {
  const { program, cpu, end } = runAsm(source, input)
  return end === 'halted' && checkGoal(goal, program, cpu).every(({ ok }) => ok)
}

/** Every exercise that runs must be possible, and must not come already solved. */
describe('exercises in the lessons', () => {
  for (const { name, step } of steps) {
    if (step.kind === 'asm_run') {
      it(`${name} runs`, () => void runAsm(step.asm.source, step.asm.input))
    }
    if (step.kind === 'asm') {
      const { source, solution, goal, input } = step.asm
      it(`${name} has a solution`, () => {
        expect(asmPasses(solution!, goal!, input)).toBe(true)
        let solved = false
        try {
          solved = asmPasses(source, goal!, input)
        } catch {
          // an unfinished program may not assemble
        }
        expect(solved).toBe(false)
      })
    }
    if (step.kind === 'code_run') {
      it(`${name} runs`, () => expect(checkProgram({ ...step.program, goal: {} }).error).toBeUndefined())
    }
    if (step.kind === 'code') {
      const { goal, solution, ...task } = step.program
      it(`${name} has a solution`, () => {
        const solved = checkProgram({ ...task, goal: goal!, source: solution! })
        expect(solved.error).toBeUndefined()
        expect(solved.checks.filter(({ ok }) => !ok)).toEqual([])
        expect(checkProgram({ ...task, goal: goal! }).ok).toBe(false)
      })
    }
    if (step.kind === 'debug') {
      const { debug } = step
      it(`${name} has one repair`, () => {
        expect(checkProgram(debug).ok).toBe(false)
        const good = debug.fixes.filter((fix) => checkProgram({ ...debug, source: applyFix(debug, fix) }).ok)
        expect(good).toHaveLength(1)
      })
    }
    if (step.kind === 'board') {
      it(`${name} points to a part`, () => {
        expect(BOARDS[step.board.board].parts.map(({ id }) => id)).toContain(step.board.part)
      })
    }
  }
})

it('every unit has its own boss', () => {
  const folders = new Set(Object.keys(files).map((file) => file.split('/units/')[1].split('/')[0]))
  const slugs = [...folders].map((folder) => folder.slice(3))
  expect(new Set(slugs.map(bossSprite)).size).toBe(slugs.length)
})
