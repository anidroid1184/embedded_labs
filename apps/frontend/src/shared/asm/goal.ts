import { RAM_BASE } from './assemble'
import { leds } from './cpu'
import type { Cpu, Program } from './types'

/** What the program must leave behind. */
export type AsmGoal = {
  regs?: Record<string, number>
  /** By label or address. 32-bit words. */
  memory?: Record<string, number>
  leds?: number
}

export type GoalCheck = { name: string; expected: number; actual: number; ok: boolean }

const REGISTERS: Record<string, number> = { sp: 13, lr: 14, pc: 15 }

export function checkGoal(goal: AsmGoal, program: Program, cpu: Cpu): GoalCheck[] {
  const check = (name: string, expected: number, actual: number): GoalCheck => ({
    name,
    expected: expected >>> 0,
    actual: actual >>> 0,
    ok: expected >>> 0 === actual >>> 0,
  })
  const word = (place: string) => {
    const start = (program.labels[place] ?? Number(place)) - RAM_BASE
    return cpu.ram.slice(start, start + 4).reduce((sum, byte, i) => sum + byte * 2 ** (8 * i), 0)
  }
  return [
    ...Object.entries(goal.regs ?? {}).map(([name, value]) =>
      check(name, value, cpu.regs[REGISTERS[name] ?? Number(name.slice(1))]),
    ),
    ...Object.entries(goal.memory ?? {}).map(([place, value]) => check(place, value, word(place))),
    ...(goal.leds === undefined ? [] : [check('LEDs', goal.leds, leds(cpu))]),
  ]
}
