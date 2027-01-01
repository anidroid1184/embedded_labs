/** The errors a C program can have here. The interface turns them into words. */
export type CErrorCode =
  | 'syntax'
  | 'unsupported'
  | 'unknown'
  | 'duplicate'
  | 'const'
  | 'arguments'
  | 'type'
  | 'bounds'
  | 'null'
  | 'uninitialized'
  | 'zero'
  | 'recursion'
  | 'main'
  | 'pin'
  | 'isr'

export class CError extends Error {
  readonly code: CErrorCode
  /** From 1, as in the editor. */
  readonly line: number
  readonly detail: string

  constructor(code: CErrorCode, line: number, detail = '') {
    super(`${line}: ${code} ${detail}`)
    this.code = code
    this.line = line
    this.detail = detail
  }
}

/** i for signed, u for unsigned, and the number of bits. "int" depends on the board. */
export type ScalarName = 'bool' | 'i8' | 'u8' | 'i16' | 'u16' | 'i32' | 'u32' | 'float' | 'int' | 'uint'

export type CType =
  | { kind: 'void' }
  | { kind: 'scalar'; name: ScalarName; label: string; isConst?: boolean }
  | { kind: 'pointer'; to: CType; isConst?: boolean }
  | { kind: 'array'; of: CType; size: number }
  | StructType

/** The fields are filled in after the name is known, so a struct can point to itself. */
export type StructType = { kind: 'struct'; name: string; fields: Array<{ name: string; type: CType }> }

export type Expression = { line: number } & (
  | { kind: 'number'; value: number; type: CType }
  | { kind: 'string'; value: string }
  | { kind: 'name'; name: string }
  | { kind: 'unary'; op: string; value: Expression }
  | { kind: 'step'; op: '++' | '--'; prefix: boolean; target: Expression }
  | { kind: 'binary'; op: string; left: Expression; right: Expression }
  | { kind: 'assign'; op: string; target: Expression; value: Expression }
  | { kind: 'choose'; test: Expression; yes: Expression; no: Expression }
  | { kind: 'call'; name: string; args: Expression[] }
  | { kind: 'index'; base: Expression; index: Expression }
  /** a.b, and a->b when isPointer. */
  | { kind: 'member'; base: Expression; name: string; isPointer: boolean }
  | { kind: 'cast'; type: CType; value: Expression }
  | { kind: 'size'; type?: CType; value?: Expression }
)

/** One value, or { a list } that can hold more lists. */
export type Init = Expression | { kind: 'list'; items: Array<{ field?: string; value: Init }>; line: number }

export type Declaration = {
  name: string
  type: CType
  isStatic: boolean
  init?: Init
  line: number
}

export type Statement = { line: number } & (
  | { kind: 'declare'; items: Declaration[] }
  | { kind: 'expression'; value: Expression }
  | { kind: 'if'; test: Expression; yes: Statement; no?: Statement }
  | { kind: 'while'; test: Expression; body: Statement }
  | { kind: 'do'; test: Expression; body: Statement }
  | { kind: 'for'; init?: Statement; test?: Expression; next?: Expression; body: Statement }
  | { kind: 'switch'; value: Expression; cases: Array<{ test?: Expression; body: Statement[] }> }
  | { kind: 'return'; value?: Expression }
  | { kind: 'break' | 'continue' | 'empty' }
  | { kind: 'block'; body: Statement[] }
)

export type CFunction = {
  name: string
  returns: CType
  params: Array<{ name: string; type: CType }>
  body: Statement[]
  line: number
}

export type CProgram = {
  functions: Map<string, CFunction>
  globals: Declaration[]
  /** Names from enum. */
  constants: Map<string, number>
}
