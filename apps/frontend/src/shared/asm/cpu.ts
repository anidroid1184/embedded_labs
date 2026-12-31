import { FLASH_BASE, PORT_BASE, RAM_BASE, RAM_SIZE } from './assemble'
import { AsmError, type Condition, type Cpu, type Flags, type Operand, type Program } from './types'

/** Where main returns to. Reaching it ends the program. */
const RETURN_ADDRESS = 0xffff_fffe
const SP = 13
const LR = 14
const PC = 15

export function boot(program: Program, input = 0): Cpu {
  const regs = new Uint32Array(16)
  regs[SP] = RAM_BASE + RAM_SIZE
  regs[LR] = RETURN_ADDRESS
  regs[PC] = program.labels.main ?? program.labels._start ?? FLASH_BASE
  const ram = new Uint8Array(RAM_SIZE)
  ram.set(program.data)
  return {
    regs,
    flags: { n: false, z: false, c: false, v: false },
    ram,
    port: { dir: 0, out: 0, in: input },
    steps: 0,
    halted: false,
  }
}

const indexOf = (address: number) => (address - FLASH_BASE) / 4

/** The line that runs next, or null when the program is over. */
export function nextLine(program: Program, cpu: Cpu): number | null {
  if (cpu.halted) return null
  return program.instructions[indexOf(cpu.regs[PC])]?.line ?? null
}

/** The LEDs: pins set as outputs that are at 1. */
export const leds = (cpu: Cpu) => cpu.port.out & cpu.port.dir & 0xff

function holds(condition: Condition, { n, z, c, v }: Flags): boolean {
  switch (condition) {
    case 'eq': return z
    case 'ne': return !z
    case 'cs': return c
    case 'cc': return !c
    case 'mi': return n
    case 'pl': return !n
    case 'vs': return v
    case 'vc': return !v
    case 'hi': return c && !z
    case 'ls': return !c || z
    case 'ge': return n === v
    case 'lt': return n !== v
    case 'gt': return !z && n === v
    case 'le': return z || n !== v
    case 'al': return true
  }
}

/** a + b + carry, with the four flags. A subtraction is a + ~b + 1. */
function addWithCarry(a: number, b: number, carry: 0 | 1) {
  const sum = a + b + carry
  const result = sum >>> 0
  return {
    result,
    c: sum > 0xffff_ffff,
    v: ((a ^ result) & (b ^ result)) >>> 31 === 1,
  }
}

export function readMemory(cpu: Cpu, address: number, size: 1 | 2 | 4, line = 0): number {
  if (address % size !== 0) throw new AsmError('alignment', line, hex(address))
  const offset = address - PORT_BASE
  if (offset >= 0 && offset < 12 && offset % 4 === 0) {
    return [cpu.port.dir, cpu.port.out, cpu.port.in][offset / 4]
  }
  const start = address - RAM_BASE
  if (start < 0 || start + size > RAM_SIZE) throw new AsmError('address', line, hex(address))
  let value = 0
  for (let i = size - 1; i >= 0; i -= 1) value = value * 256 + cpu.ram[start + i]
  return value
}

/** Changes the cpu it receives: only step() calls it, on its own copy. */
function writeMemory(cpu: Cpu, address: number, size: 1 | 2 | 4, value: number, line: number) {
  if (address % size !== 0) throw new AsmError('alignment', line, hex(address))
  const offset = address - PORT_BASE
  if (offset === 0) cpu.port.dir = value
  else if (offset === 4) cpu.port.out = value
  else {
    const start = address - RAM_BASE
    if (start < 0 || start + size > RAM_SIZE) throw new AsmError('address', line, hex(address))
    for (let i = 0; i < size; i += 1) cpu.ram[start + i] = (value >>> (8 * i)) & 0xff
  }
}

export const hex = (value: number) => `0x${(value >>> 0).toString(16).toUpperCase().padStart(8, '0')}`

/** Runs one instruction and returns the new state. The old one stays as it was. */
export function step(program: Program, before: Cpu): Cpu {
  const pc = before.regs[PC]
  const instruction = program.instructions[indexOf(pc)]
  if (before.halted || !instruction) return { ...before, halted: true }

  const cpu: Cpu = {
    regs: before.regs.slice(),
    flags: { ...before.flags },
    ram: before.ram.slice(),
    port: { ...before.port },
    steps: before.steps + 1,
    halted: false,
  }
  const { regs, flags } = cpu
  const { line } = instruction
  regs[PC] = pc + 4

  // In a real chip, reading PC gives the address of the instruction plus 4
  const value = (operand: Operand) => ('reg' in operand ? regs[operand.reg] : operand.imm >>> 0)
  const setNZ = (result: number) => {
    flags.n = result >>> 31 === 1
    flags.z = result >>> 0 === 0
  }
  const jump = (address: number) => {
    regs[PC] = (address & ~1) >>> 0
    if (regs[PC] === RETURN_ADDRESS) cpu.halted = true
    else if (!program.instructions[indexOf(regs[PC])] && indexOf(regs[PC]) !== program.instructions.length) {
      throw new AsmError('address', line, hex(address))
    }
  }

  switch (instruction.op) {
    case 'mov':
    case 'mvn': {
      const result = instruction.op === 'mov' ? value(instruction.value) : ~value(instruction.value)
      if (instruction.rd === PC) jump(result >>> 0)
      else regs[instruction.rd] = result
      if (instruction.setFlags) setNZ(result)
      break
    }
    case 'alu': {
      const a = regs[instruction.rn]
      const b = value(instruction.value)
      let result = 0
      let carry = flags.c
      let overflow = flags.v
      const shift = b & 0xff
      switch (instruction.alu) {
        case 'add':
          ;({ result, c: carry, v: overflow } = addWithCarry(a, b, 0))
          break
        case 'sub':
          ;({ result, c: carry, v: overflow } = addWithCarry(a, ~b >>> 0, 1))
          break
        case 'rsb':
          ;({ result, c: carry, v: overflow } = addWithCarry(b, ~a >>> 0, 1))
          break
        case 'mul': result = Math.imul(a, b); break
        case 'udiv': result = b === 0 ? 0 : Math.floor(a / b); break
        case 'sdiv': result = b === 0 ? 0 : Math.trunc((a | 0) / (b | 0)); break
        case 'and': result = a & b; break
        case 'orr': result = a | b; break
        case 'eor': result = a ^ b; break
        case 'bic': result = a & ~b; break
        case 'lsl':
          result = shift > 31 ? 0 : a << shift
          if (shift > 0) carry = shift <= 32 && ((shift === 32 ? a : a >>> (32 - shift)) & 1) === 1
          break
        case 'lsr':
          result = shift > 31 ? 0 : a >>> shift
          if (shift > 0) carry = shift <= 32 && ((a >>> (shift - 1)) & 1) === 1
          break
        case 'asr':
          result = (a | 0) >> Math.min(shift, 31)
          if (shift > 0) carry = (((a | 0) >> Math.min(shift - 1, 31)) & 1) === 1
          break
      }
      regs[instruction.rd] = result
      if (instruction.setFlags) {
        setNZ(result)
        flags.c = carry
        flags.v = overflow
      }
      break
    }
    case 'cmp':
    case 'cmn': {
      const b = value(instruction.value)
      const isCompare = instruction.op === 'cmp'
      const { result, c, v } = addWithCarry(regs[instruction.rn], isCompare ? ~b >>> 0 : b, isCompare ? 1 : 0)
      setNZ(result)
      flags.c = c
      flags.v = v
      break
    }
    case 'tst':
      setNZ(regs[instruction.rn] & value(instruction.value))
      break
    case 'load':
    case 'store': {
      const base = regs[instruction.rn]
      const moved = (base + value(instruction.offset)) >>> 0
      const address = instruction.update === 'after' ? base : moved
      if (instruction.update !== 'none') regs[instruction.rn] = moved
      if (instruction.op === 'load') {
        regs[instruction.rd] = readMemory(cpu, address, instruction.size, line)
      } else writeMemory(cpu, address, instruction.size, before.regs[instruction.rd], line)
      break
    }
    case 'push': {
      const start = regs[SP] - instruction.regs.length * 4
      if (start < RAM_BASE + program.data.length) throw new AsmError('stack', line)
      instruction.regs.forEach((reg, i) => writeMemory(cpu, start + i * 4, 4, before.regs[reg], line))
      regs[SP] = start
      break
    }
    case 'pop': {
      const start = regs[SP]
      if (start + instruction.regs.length * 4 > RAM_BASE + RAM_SIZE) throw new AsmError('stack', line)
      regs[SP] = start + instruction.regs.length * 4
      instruction.regs.forEach((reg, i) => {
        const popped = readMemory(cpu, start + i * 4, 4, line)
        if (reg === PC) jump(popped)
        else regs[reg] = popped
      })
      break
    }
    case 'b':
    case 'bl':
      if (!holds(instruction.condition, flags)) break
      if (instruction.op === 'bl') regs[LR] = pc + 4
      // A jump to itself is how a program with nothing left to do waits
      if (instruction.target === pc) cpu.halted = true
      jump(instruction.target)
      break
    case 'bx':
    case 'blx': {
      const target = regs[instruction.rm]
      if (instruction.op === 'blx') regs[LR] = pc + 4
      jump(target)
      break
    }
    case 'halt':
      cpu.halted = true
      break
    case 'nop':
      break
  }
  if (indexOf(regs[PC]) === program.instructions.length) cpu.halted = true
  return cpu
}

export type RunEnd = 'halted' | 'limit'

export function run(program: Program, cpu: Cpu, limit = 20_000): { cpu: Cpu; end: RunEnd } {
  let current = cpu
  for (let i = 0; i < limit && !current.halted; i += 1) current = step(program, current)
  return { cpu: current, end: current.halted ? 'halted' : 'limit' }
}
