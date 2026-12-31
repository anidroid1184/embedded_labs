import {
  AsmError,
  type AluOp,
  type Condition,
  type Instruction,
  type Operand,
  type Program,
} from './types'

export const FLASH_BASE = 0x0800_0000
export const RAM_BASE = 0x2000_0000
export const RAM_SIZE = 1024
export const PORT_BASE = 0x4001_0000

const CONDITIONS = new Set<string>([
  'eq', 'ne', 'cs', 'cc', 'mi', 'pl', 'vs', 'vc', 'hi', 'ls', 'ge', 'lt', 'gt', 'le', 'al',
])
const CONDITION_ALIASES: Record<string, Condition> = { hs: 'cs', lo: 'cc' }

const ALU = new Set<string>([
  'add', 'sub', 'rsb', 'mul', 'udiv', 'sdiv', 'and', 'orr', 'eor', 'bic', 'lsl', 'lsr', 'asr',
])

const REGISTER_ALIASES: Record<string, number> = { sp: 13, lr: 14, pc: 15 }
const IGNORED = new Set([
  '.global', '.globl', '.syntax', '.cpu', '.thumb', '.thumb_func', '.text', '.data', '.align', '.section', '.type',
])

type Line = { number: number; name: string; args: string[] }

/** Splits by commas, except inside [ ] { } and quotes. */
function splitArgs(text: string): string[] {
  const args: string[] = []
  let depth = 0
  let quoted = false
  let current = ''
  for (const char of text) {
    if (char === '"') quoted = !quoted
    if (!quoted && '[{'.includes(char)) depth += 1
    if (!quoted && ']}'.includes(char)) depth -= 1
    if (char === ',' && depth === 0 && !quoted) {
      args.push(current.trim())
      current = ''
    } else current += char
  }
  if (current.trim() !== '') args.push(current.trim())
  return args
}

function stripComment(text: string): string {
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '"') quoted = !quoted
    if (quoted) continue
    if (text[i] === '@' || text[i] === ';' || text.startsWith('//', i)) return text.slice(0, i)
  }
  return text
}

export function assemble(source: string): Program {
  const labels: Record<string, number> = {}
  const constants = new Map<string, number>()
  const code: Line[] = []
  const dataLines: Array<Line & { at: number }> = []
  let dataSize = 0

  const define = (name: string, line: number, value: number) => {
    if (name in labels || constants.has(name)) throw new AsmError('duplicate', line, name)
    labels[name] = value
  }

  const literal = (text: string): number | null => {
    const char = /^'(.)'$/.exec(text)
    if (char) return char[1].charCodeAt(0)
    if (!/^-?(0x[0-9a-f]+|0b[01]+|\d+)$/i.test(text)) return null
    return text.startsWith('-') ? -Number(text.slice(1)) : Number(text)
  }

  /** Numbers, names and sums of them. */
  const number = (text: string, line: number): number => {
    const parts = text.replace(/\s+/g, '').match(/[+-]?[^+-]+/g)
    if (!parts) throw new AsmError('number', line, text)
    return parts.reduce((sum, part) => {
      const sign = part.startsWith('-') ? -1 : 1
      const name = part.replace(/^[+-]/, '')
      const shift = /^\(?(\w+)<<(\w+)\)?$/.exec(name)
      if (shift) return sum + sign * (number(shift[1], line) << number(shift[2], line))
      const value = literal(name) ?? constants.get(name) ?? labels[name]
      if (value === undefined) {
        throw new AsmError(/^[a-z_.]\w*$/i.test(name) ? 'label' : 'number', line, name)
      }
      return sum + sign * value
    }, 0)
  }

  // First pass: labels and sizes. Data labels wait until every line is known
  const pendingLabels: Array<{ name: string; line: number }> = []
  source.split('\n').forEach((raw, index) => {
    const line = index + 1
    let text = stripComment(raw).trim()
    for (let match = /^([A-Za-z_.][\w.]*):/.exec(text); match; match = /^([A-Za-z_.][\w.]*):/.exec(text)) {
      pendingLabels.push({ name: match[1], line })
      text = text.slice(match[0].length).trim()
    }
    if (text === '') return
    const [, head, rest] = /^(\S+)\s*(.*)$/.exec(text)!
    const name = head.toLowerCase()
    const args = splitArgs(rest)

    if (name === '.equ' || name === '.set') {
      if (args.length !== 2) throw new AsmError('operands', line, name)
      if (constants.has(args[0])) throw new AsmError('duplicate', line, args[0])
      constants.set(args[0], number(args[1], line))
      return
    }
    if (IGNORED.has(name)) return

    if (name.startsWith('.')) {
      const align = name === '.word' ? 4 : name === '.hword' ? 2 : 1
      dataSize = Math.ceil(dataSize / align) * align
      for (const label of pendingLabels.splice(0)) define(label.name, label.line, RAM_BASE + dataSize)
      dataLines.push({ number: line, name, args, at: dataSize })
      if (name === '.word' || name === '.hword' || name === '.byte') dataSize += args.length * align
      else if (name === '.asciz' || name === '.ascii') {
        const value = /^"(.*)"$/.exec(args[0] ?? '')
        if (!value) throw new AsmError('operands', line, name)
        dataSize += value[1].length + (name === '.asciz' ? 1 : 0)
      } else if (name === '.space' || name === '.skip') dataSize += number(args[0] ?? '', line)
      else throw new AsmError('instruction', line, name)
      if (dataSize > RAM_SIZE / 2) throw new AsmError('range', line, name)
      return
    }
    for (const label of pendingLabels.splice(0)) {
      define(label.name, label.line, FLASH_BASE + code.length * 4)
    }
    code.push({ number: line, name, args })
  })
  for (const label of pendingLabels) define(label.name, label.line, FLASH_BASE + code.length * 4)
  if (code.length === 0) throw new AsmError('empty', 1)

  const data = Array.from({ length: dataSize }, () => 0)
  for (const { name, args, number: line, at } of dataLines) {
    if (name.startsWith('.asci')) {
      const text = args[0].slice(1, -1)
      for (let i = 0; i < text.length; i += 1) data[at + i] = text.charCodeAt(i) & 0xff
      continue
    }
    const size = { '.word': 4, '.hword': 2, '.byte': 1 }[name]
    if (!size) continue
    args.forEach((arg, index) => {
      const value = number(arg, line)
      for (let i = 0; i < size; i += 1) data[at + index * size + i] = (value >>> (8 * i)) & 0xff
    })
  }

  function register(text: string | undefined, line: number): number {
    const name = (text ?? '').toLowerCase()
    const plain = /^r(\d+)$/.exec(name)
    const value = plain ? Number(plain[1]) : REGISTER_ALIASES[name]
    if (value === undefined || value > 15) throw new AsmError('register', line, text ?? '')
    return value
  }

  const isRegister = (text: string) => /^(r\d+|sp|lr|pc)$/i.test(text)

  function operand(text: string | undefined, line: number): Operand {
    if (text === undefined) throw new AsmError('operands', line)
    if (text.startsWith('#')) return { imm: number(text.slice(1), line) }
    if (isRegister(text)) return { reg: register(text, line) }
    // Forgetting the # is the most common slip, so it has its own message
    throw new AsmError(literal(text) === null ? 'register' : 'number', line, text)
  }

  function registerList(text: string | undefined, line: number): number[] {
    const inside = /^\{(.*)\}$/.exec(text ?? '')
    if (!inside) throw new AsmError('operands', line, text ?? '')
    const regs = inside[1].split(',').flatMap((part) => {
      const [first, last] = part.trim().split('-').map((name) => register(name, line))
      if (last === undefined) return [first]
      return Array.from({ length: last - first + 1 }, (_, i) => first + i)
    })
    return [...new Set(regs)].sort((a, b) => a - b)
  }

  function memory(op: 'load' | 'store', size: 1 | 2 | 4, args: string[], line: number): Instruction {
    const rd = register(args[0], line)
    const target = args[1] ?? ''
    if (op === 'load' && size === 4 && target.startsWith('=')) {
      return { op: 'mov', setFlags: false, rd, value: { imm: number(target.slice(1), line) }, line }
    }
    const inside = /^\[(.*)\](!?)$/.exec(target)
    if (!inside) throw new AsmError('operands', line, target)
    const [base, offset, extra] = splitArgs(inside[1])
    if (extra !== undefined || args.length > 3) throw new AsmError('operands', line, target)
    const rn = register(base, line)
    const common = { op, size, rd, rn, line }
    if (args[2] !== undefined) return { ...common, offset: operand(args[2], line), update: 'after' }
    return {
      ...common,
      offset: offset === undefined ? { imm: 0 } : operand(offset, line),
      update: inside[2] ? 'before' : 'none',
    }
  }

  function translate({ name: full, args, number: line }: Line): Instruction {
    const name = full.replace(/\.[wn]$/, '')
    const count = (...allowed: number[]) => {
      if (!allowed.includes(args.length)) throw new AsmError('operands', line, full)
    }
    if (name === 'nop') return { op: 'nop', line }
    if (name === 'wfi' || name === 'bkpt') return { op: 'halt', line }

    const memoryOp = /^(ldr|str)(b|h)?$/.exec(name)
    if (memoryOp) {
      count(2, 3)
      const size = memoryOp[2] === 'b' ? 1 : memoryOp[2] === 'h' ? 2 : 4
      return memory(memoryOp[1] === 'ldr' ? 'load' : 'store', size, args, line)
    }
    if (name === 'push' || name === 'pop') {
      return { op: name, regs: registerList(args.join(','), line), line }
    }
    if (name === 'cmp' || name === 'cmn' || name === 'tst') {
      count(2)
      return { op: name, rn: register(args[0], line), value: operand(args[1], line), line }
    }
    if (name === 'bx' || name === 'blx') {
      count(1)
      return { op: name, rm: register(args[0], line), line }
    }

    const setFlags = name.endsWith('s') && name !== 'bls' && name !== 'bcs' && name !== 'bvs'
    const base = setFlags ? name.slice(0, -1) : name
    if (base === 'mov' || base === 'mvn' || base === 'movw') {
      count(2)
      const value = operand(args[1], line)
      return { op: base === 'mvn' ? 'mvn' : 'mov', setFlags, rd: register(args[0], line), value, line }
    }
    if (ALU.has(base)) {
      count(2, 3)
      const rd = register(args[0], line)
      const rn = args.length === 3 ? register(args[1], line) : rd
      const value = operand(args.at(-1), line)
      return { op: 'alu', alu: base as AluOp, setFlags, rd, rn, value, line }
    }

    const branch = /^b(l?)(\w\w)?$/.exec(name)
    // "bls" and "blt" are conditions, not a call
    const suffix = name.length === 3 ? name.slice(1) : (branch?.[2] ?? 'al')
    const condition = CONDITION_ALIASES[suffix] ?? (CONDITIONS.has(suffix) ? (suffix as Condition) : null)
    if (branch && condition) {
      count(1)
      const target = args[0] === '.' ? FLASH_BASE + code.findIndex((item) => item.number === line) * 4 : labels[args[0]]
      if (target === undefined) throw new AsmError('label', line, args[0])
      return { op: name === 'bl' ? 'bl' : 'b', condition, target, line }
    }
    throw new AsmError('instruction', line, full)
  }

  return { instructions: code.map(translate), data, labels }
}
