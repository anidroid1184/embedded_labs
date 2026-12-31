import { applyOperator, formatHex, toBitArray, type BitOperator } from '@/shared/bit-engine'
import { shuffled } from '@/shared/shuffle'

/** Pure question makers. `right` is how many the student has solved: it sets the difficulty. */
const below = (limit: number) => Math.floor(Math.random() * limit)

const binary = (value: number, width: number) => toBitArray(value, width).join('')

export type ChoiceQuestion = { prompt: string; choices: string[]; answer: number }

function withChoices(prompt: string, right: string, make: () => string): ChoiceQuestion {
  const options = new Set([right])
  while (options.size < 4) options.add(make())
  const choices = shuffled([...options])
  return { prompt, choices, answer: choices.indexOf(right) }
}

/** A number to build. Never the one already on the register. */
export function nextTarget(right: number, current: number): number {
  const limit = right < 4 ? 16 : right < 8 ? 64 : 256
  let target = current
  while (target === current) target = 1 + below(limit - 1)
  return target
}

export function hexQuestion(right: number): ChoiceQuestion {
  const width = right < 5 ? 4 : 8
  const value = below(2 ** width)
  // Wrong answers are one or two bits away, so guessing does not work
  const near = () => formatHex(value ^ (1 << below(width)) ^ (below(2) << below(width)), width)
  return withChoices(binary(value, width).replace(/(.{4})(?=.)/, '$1 '), formatHex(value, width), near)
}

const SYMBOLS: Record<BitOperator, string> = {
  AND: '&',
  OR: '|',
  XOR: '^',
  NOT: '~',
  SHL: '<<',
  SHR: '>>',
}

export function opsQuestion(right: number): ChoiceQuestion {
  const operators: BitOperator[] = right < 4 ? ['AND', 'OR'] : ['AND', 'OR', 'XOR', 'NOT', 'SHL', 'SHR']
  const operator = operators[below(operators.length)]
  const isShift = operator === 'SHL' || operator === 'SHR'
  const a = 1 + below(15)
  const b = isShift ? 1 + below(3) : 1 + below(15)
  const result = applyOperator(operator, a, b, 4)
  const symbol = SYMBOLS[operator]
  const prompt =
    operator === 'NOT'
      ? `~${binary(a, 4)}`
      : `${binary(a, 4)} ${symbol} ${isShift ? b : binary(b, 4)}`
  return withChoices(prompt, binary(result, 4), () => binary(below(16), 4))
}
