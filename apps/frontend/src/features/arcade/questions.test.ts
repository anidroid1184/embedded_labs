import { expect, it } from 'vitest'

import { hexQuestion, nextTarget, opsQuestion } from './questions'

const ROUNDS = 300

it('hex questions have four different choices and the right one', () => {
  for (let i = 0; i < ROUNDS; i += 1) {
    const { prompt, choices, answer } = hexQuestion(i % 10)
    expect(new Set(choices).size).toBe(4)
    expect(Number(choices[answer])).toBe(Number.parseInt(prompt.replace(' ', ''), 2))
  }
})

it('operator questions agree with the arithmetic', () => {
  const apply: Record<string, (a: number, b: number) => number> = {
    '&': (a, b) => a & b,
    '|': (a, b) => a | b,
    '^': (a, b) => a ^ b,
    '<<': (a, b) => a << b,
    '>>': (a, b) => a >> b,
  }
  for (let i = 0; i < ROUNDS; i += 1) {
    const { prompt, choices, answer } = opsQuestion(i % 10)
    const [a, symbol, b] = prompt.split(' ')
    const value = symbol
      ? apply[symbol](Number.parseInt(a, 2), symbol.length === 2 ? Number(b) : Number.parseInt(b, 2))
      : ~Number.parseInt(a.slice(1), 2)
    expect(Number.parseInt(choices[answer], 2)).toBe(value & 0xf)
  }
})

it('never asks for the number already on the register', () => {
  for (let i = 0; i < ROUNDS; i += 1) {
    const target = nextTarget(i % 10, 3)
    expect(target).not.toBe(3)
    expect(target).toBeGreaterThan(0)
    expect(target).toBeLessThan(256)
  }
})
