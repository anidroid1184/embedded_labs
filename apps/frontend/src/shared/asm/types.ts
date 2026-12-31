/** The errors a program can have. The interface turns them into words. */
export type AsmErrorCode =
  | 'instruction'
  | 'operands'
  | 'register'
  | 'number'
  | 'label'
  | 'duplicate'
  | 'alignment'
  | 'address'
  | 'range'
  | 'stack'
  | 'empty'

export class AsmError extends Error {
  readonly code: AsmErrorCode
  /** From 1, as in the editor. */
  readonly line: number
  /** The piece of text that caused it. */
  readonly detail: string

  constructor(code: AsmErrorCode, line: number, detail = '') {
    super(`${line}: ${code} ${detail}`)
    this.code = code
    this.line = line
    this.detail = detail
  }
}

/** Second operand: a register or a number. */
export type Operand = { reg: number } | { imm: number }

export type Condition =
  | 'eq' | 'ne' | 'cs' | 'cc' | 'mi' | 'pl' | 'vs' | 'vc' | 'hi' | 'ls' | 'ge' | 'lt' | 'gt' | 'le' | 'al'

export type AluOp = 'add' | 'sub' | 'rsb' | 'mul' | 'udiv' | 'sdiv' | 'and' | 'orr' | 'eor' | 'bic' | 'lsl' | 'lsr' | 'asr'

export type Instruction = { line: number } & (
  | { op: 'mov' | 'mvn'; setFlags: boolean; rd: number; value: Operand }
  | { op: 'alu'; alu: AluOp; setFlags: boolean; rd: number; rn: number; value: Operand }
  | { op: 'cmp' | 'cmn' | 'tst'; rn: number; value: Operand }
  | {
      op: 'load' | 'store'
      size: 1 | 2 | 4
      rd: number
      rn: number
      offset: Operand
      /** When the base register changes. */
      update: 'none' | 'before' | 'after'
    }
  | { op: 'push' | 'pop'; regs: number[] }
  | { op: 'b' | 'bl'; condition: Condition; target: number }
  | { op: 'bx' | 'blx'; rm: number }
  | { op: 'nop' | 'halt' }
)

export type Program = {
  instructions: Instruction[]
  /** What .word, .byte, .asciz and .space leave in RAM. */
  data: number[]
  /** Address of each label. */
  labels: Record<string, number>
}

export type Flags = { n: boolean; z: boolean; c: boolean; v: boolean }

export type Cpu = {
  /** r0 to r15. Unsigned, 32 bits each. */
  regs: Uint32Array
  flags: Flags
  ram: Uint8Array
  /** DIR, OUT and IN of the port. */
  port: { dir: number; out: number; in: number }
  steps: number
  halted: boolean
}
