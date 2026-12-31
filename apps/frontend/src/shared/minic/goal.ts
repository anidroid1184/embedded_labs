import { Machine, type BoardId, type InputEvent } from './machine'
import { parse } from './parse'
import { CError } from './types'

/** What the program must do. Every part that is present is checked. */
export type CGoal = {
  /** Everything printed. Spaces at the end of lines do not count. */
  output?: string
  /** Global variables at the end. */
  vars?: Record<string, number>
  /** Level of the pins at the end, from 0 to 255. */
  pins?: Record<string, number>
  /** A pin that goes on and off: time on and time off, in milliseconds. */
  blink?: { pin: number; on: number; off: number }
}

export type CTask = { source: string; board?: BoardId; inputs?: InputEvent[]; goal: CGoal; runMs?: number }

export type CCheck = { name: string; expected: string; actual: string; ok: boolean }

const MAX_EVENTS = 400_000
const DEFAULT_RUN_MS = 3000

const tidy = (text: string) => text.split('\n').map((line) => line.trimEnd()).join('\n').trim()

/** Durations of the periods at that level, without the first and last, which are cut. */
function periods(machine: Machine, pin: number, on: boolean): number[] {
  const changes = machine.pins.get(pin)?.changes ?? []
  return changes.flatMap(({ at, level }, index) =>
    index > 0 && index < changes.length - 1 && level > 0 === on ? [changes[index + 1].at - at] : [],
  )
}

export function checkMachine(goal: CGoal, machine: Machine): CCheck[] {
  const checks: CCheck[] = []
  const add = (name: string, expected: string, actual: string, ok = expected === actual) =>
    checks.push({ name, expected, actual, ok })

  if (goal.output !== undefined) add('Serial', tidy(goal.output), tidy(machine.output))
  for (const [name, value] of Object.entries(goal.vars ?? {})) {
    add(name, String(value), String(machine.global(name) ?? '?'))
  }
  for (const [pin, level] of Object.entries(goal.pins ?? {})) {
    const state = machine.pins.get(Number(pin))
    add(`pin ${pin}`, String(level), String(state?.mode === 'output' ? state.level : 0))
  }
  if (goal.blink) {
    const { pin, on, off } = goal.blink
    for (const [isOn, wanted] of [[true, on], [false, off]] as const) {
      const found = periods(machine, pin, isOn)
      const close = found.length > 0 && found.every((ms) => Math.abs(ms - wanted) <= Math.max(5, wanted * 0.05))
      const odd = found.find((ms) => Math.abs(ms - wanted) > Math.max(5, wanted * 0.05)) ?? found[0]
      add(`pin ${pin} ${isOn ? 'HIGH' : 'LOW'}`, `${wanted} ms`, odd === undefined ? '–' : `${Math.round(odd)} ms`, close)
    }
  }
  return checks
}

export type CResult = { checks: CCheck[]; ok: boolean; error?: CError; machine?: Machine }

/** Runs the whole program without waiting, and compares it with the goal. */
export function checkProgram({ source, board, inputs, goal, runMs = DEFAULT_RUN_MS }: CTask): CResult {
  let machine: Machine | undefined
  try {
    machine = new Machine(parse(source), board, inputs)
    for (let i = 0; i < MAX_EVENTS && machine.time < runMs; i += 1) {
      if (machine.next().kind === 'end') break
    }
    const checks = checkMachine(goal, machine)
    return { checks, ok: checks.every((check) => check.ok), machine }
  } catch (error) {
    if (!(error instanceof CError)) throw error
    return { checks: [], ok: false, error, machine }
  }
}
