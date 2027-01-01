import { CHAR, INT } from './parse'
import {
  CError,
  type CFunction,
  type CProgram,
  type CType,
  type Declaration,
  type Expression,
  type ScalarName,
  type Statement,
} from './types'

export type BoardId = 'uno' | 'esp32' | 'pico'

type BoardRules = { intBits: 16 | 32; led?: number; analogMax: number; digital: number; analog: Record<string, number> }

export const BOARD_RULES: Record<BoardId, BoardRules> = {
  uno: { intBits: 16, led: 13, analogMax: 1023, digital: 19, analog: { A0: 14, A1: 15, A2: 16, A3: 17, A4: 18, A5: 19 } },
  // The official DevKitC has no LED of its own
  esp32: { intBits: 32, analogMax: 4095, digital: 39, analog: {} },
  pico: { intBits: 32, led: 25, analogMax: 1023, digital: 28, analog: { A0: 26, A1: 27, A2: 28 } },
}

/** What a pin does over time. Buttons, sensors and knobs use it. */
export type InputEvent = { at: number; pin: number; value: number }

export type Pin = {
  mode: 'none' | 'input' | 'pullup' | 'output' | 'analog'
  /** 0 to 255. A digital 1 is 255. */
  level: number
  /** When it changed, in milliseconds, and to what. */
  changes: Array<{ at: number; level: number }>
}

export type RunEvent = { kind: 'line'; line: number } | { kind: 'wait'; ms: number } | { kind: 'end' }

export type VariableView = { name: string; type: string; value: string; changed: boolean }
export type FrameView = { name: string; variables: VariableView[] }

type Block = { type: CType; cells: Cell[]; label: string }
type Address = { block: Block; index: number }
type Cell = number | Address | null | undefined
type Value = { type: CType; v: Exclude<Cell, undefined> }
type Scope = Map<string, Block>
type Frame = { name: string; scopes: Scope[] }
type Signal = 'break' | 'continue' | { value: Value | null } | undefined

/** Time each statement takes, in milliseconds. Slow, but enough to see millis() move. */
const STATEMENT_MS = 0.05
const MAX_DEPTH = 64
const VOID: CType = { kind: 'void' }
const FLOAT: CType = { kind: 'scalar', name: 'float', label: 'float' }
const ULONG: CType = { kind: 'scalar', name: 'u32', label: 'unsigned long' }

const isAddress = (value: unknown): value is Address => typeof value === 'object' && value !== null

export const typeName = (type: CType): string => {
  if (type.kind === 'scalar') return type.label
  if (type.kind === 'pointer') return `${typeName(type.to)} *`
  if (type.kind === 'array') return `${typeName(type.of)}[${type.size}]`
  return 'void'
}

export class Machine {
  time = 0
  output = ''
  readonly pins = new Map<number, Pin>()
  /** The line about to run. */
  line = 0

  private readonly program: CProgram
  private readonly rules: BoardRules
  private readonly inputs = new Map<number, number>()
  private readonly schedule: InputEvent[]
  private readonly globals: Scope = new Map()
  private readonly statics = new Map<Declaration, Block>()
  private readonly frames: Frame[] = []
  private readonly process: Generator<RunEvent, void>
  private readonly builtins: Record<string, number>
  private seen = new Map<string, string>()
  private ended = false

  constructor(program: CProgram, board: BoardId = 'uno', schedule: InputEvent[] = []) {
    this.program = program
    this.rules = BOARD_RULES[board]
    this.schedule = [...schedule].sort((a, b) => a.at - b.at)
    this.builtins = {
      HIGH: 1, LOW: 0, INPUT: 0, OUTPUT: 1, INPUT_PULLUP: 2, true: 1, false: 0, NULL: 0,
      DEC: 10, HEX: 16, BIN: 2, ...this.rules.analog,
      ...(this.rules.led === undefined ? {} : { LED_BUILTIN: this.rules.led }),
    }
    this.process = this.main()
  }

  /** Runs until something worth showing happens. */
  next(): RunEvent {
    if (this.ended) return { kind: 'end' }
    const { value, done } = this.process.next()
    if (!done) return value
    this.ended = true
    return { kind: 'end' }
  }

  setInput(pin: number, value: number): void {
    this.inputs.set(pin, value)
  }

  /** Value of a global at this moment, for the goals. */
  global(name: string): number | null {
    const cell = this.globals.get(name)?.cells[0]
    return typeof cell === 'number' ? cell : null
  }

  /** Variables in sight, innermost function first. Marks the ones that changed since the last look. */
  view(): FrameView[] {
    const now = new Map<string, string>()
    const show = (frame: string, scopes: Scope[]): VariableView[] =>
      scopes.flatMap((scope, depth) =>
        [...scope].map(([name, block]) => {
          const key = `${frame}/${depth}/${name}`
          const value = this.show(block)
          now.set(key, value)
          return { name, type: typeName(block.type), value, changed: this.seen.get(key) !== value }
        }),
      )
    const frames = this.frames
      .map((frame, index) => ({ name: `${frame.name}()`, variables: show(`${index}`, frame.scopes) }))
      .reverse()
    const globals = show('globals', [this.globals])
    this.seen = now
    return globals.length > 0 ? [...frames, { name: '', variables: globals }] : frames
  }

  private show(block: Block): string {
    const { type } = block
    const one = (cell: Cell, cellType: CType): string => {
      if (cell === undefined) return '?'
      if (cell === null) return 'NULL'
      if (isAddress(cell)) return `&${cell.block.label}${cell.block.type.kind === 'array' ? `[${cell.index}]` : ''}`
      if (cellType.kind === 'scalar' && cellType.name === 'bool') return cell ? 'true' : 'false'
      if (cellType.kind === 'scalar' && cellType.name === 'float') return String(Number(cell.toPrecision(6)))
      if (cellType === CHAR && cell > 31 && cell < 127) return `${cell} '${String.fromCharCode(cell)}'`
      return String(cell)
    }
    if (type.kind !== 'array') return one(block.cells[0], type)
    const cells = block.cells.slice(0, 12).map((cell) => one(cell, type.of))
    return `{${cells.join(', ')}${block.cells.length > 12 ? ', …' : ''}}`
  }

  // --- numbers

  private bits(name: ScalarName): { bits: number; signed: boolean } {
    if (name === 'int') return { bits: this.rules.intBits, signed: true }
    if (name === 'uint') return { bits: this.rules.intBits, signed: false }
    return { bits: Number(name.slice(1)), signed: name.startsWith('i') }
  }

  /** Cuts a number to what fits in the type, as the chip does. */
  private fit(value: number, name: ScalarName): number {
    if (name === 'float') return Math.fround(value)
    if (name === 'bool') return value === 0 ? 0 : 1
    const { bits, signed } = this.bits(name)
    const whole = Math.trunc(value)
    const limit = 2 ** bits
    const cut = ((whole % limit) + limit) % limit
    return signed && cut >= limit / 2 ? cut - limit : cut
  }

  private convert(value: Value, type: CType, line: number): Value {
    if (type.kind === 'scalar') {
      if (typeof value.v !== 'number') {
        if (type.name === 'bool') return { type, v: value.v === null ? 0 : 1 }
        throw new CError('type', line, typeName(type))
      }
      return { type, v: this.fit(value.v, type.name) }
    }
    if (type.kind === 'pointer') {
      if (value.v === 0) return { type, v: null }
      if (typeof value.v === 'number') throw new CError('type', line, typeName(type))
      return { type, v: value.v }
    }
    throw new CError('type', line, typeName(type))
  }

  /** The type both sides are turned into before the operation. */
  private common(a: CType, b: CType, line: number): CType {
    if (a.kind !== 'scalar' || b.kind !== 'scalar') throw new CError('type', line, '')
    if (a.name === 'float' || b.name === 'float') return FLOAT
    const int = this.bits('int').bits
    const [x, y] = [a, b].map(({ name }) => {
      const own = name === 'bool' ? { bits: 8, signed: false } : this.bits(name)
      // Everything narrower than int becomes int, even without sign
      return own.bits < int ? { bits: int, signed: true } : own
    })
    const bits = Math.max(x.bits, y.bits)
    const unsigned = (!x.signed && x.bits === bits) || (!y.signed && y.bits === bits)
    if (bits === 32) return { kind: 'scalar', name: unsigned ? 'u32' : 'i32', label: unsigned ? 'uint32_t' : 'int32_t' }
    return { kind: 'scalar', name: unsigned ? 'uint' : 'int', label: unsigned ? 'unsigned' : 'int' }
  }

  private arithmetic(op: string, left: Value, right: Value, line: number): Value {
    const compared = (result: boolean): Value => ({ type: INT, v: result ? 1 : 0 })
    // Pointers: move them, subtract them, compare them
    if (left.type.kind === 'pointer' || right.type.kind === 'pointer') {
      if (op === '==' || op === '!=') {
        const key = (v: Value['v']) => (v === 0 ? null : v)
        const [a, b] = [key(left.v), key(right.v)]
        const same = isAddress(a) && isAddress(b) ? a.block === b.block && a.index === b.index : a === b
        return compared(same === (op === '=='))
      }
      if (isAddress(left.v) && isAddress(right.v)) {
        const distance = left.v.index - right.v.index
        if (op === '-') return { type: INT, v: distance }
        if (op === '<') return compared(distance < 0)
        if (op === '>') return compared(distance > 0)
        if (op === '<=') return compared(distance <= 0)
        if (op === '>=') return compared(distance >= 0)
      }
      if (isAddress(left.v) && typeof right.v === 'number' && (op === '+' || op === '-')) {
        const move = op === '+' ? right.v : -right.v
        return { type: left.type, v: { block: left.v.block, index: left.v.index + move } }
      }
      throw new CError('type', line, op)
    }
    const isShift = op === '<<' || op === '>>'
    const type = isShift ? this.common(left.type, INT, line) : this.common(left.type, right.type, line)
    const a = this.convert(left, type, line).v as number
    const b = (isShift ? right : this.convert(right, type, line)).v as number
    const isFloat = type.kind === 'scalar' && type.name === 'float'
    const done = (value: number): Value => ({ type, v: this.fit(value, (type as { name: ScalarName }).name) })
    switch (op) {
      case '+': return done(a + b)
      case '-': return done(a - b)
      case '*': return done(isFloat || Math.abs(a * b) < Number.MAX_SAFE_INTEGER ? a * b : Math.imul(a, b))
      case '/':
        if (b === 0 && !isFloat) throw new CError('zero', line)
        return done(isFloat ? a / b : Math.trunc(a / b))
      case '%':
        if (isFloat) throw new CError('type', line, op)
        if (b === 0) throw new CError('zero', line)
        return done(a % b)
      case '==': return compared(a === b)
      case '!=': return compared(a !== b)
      case '<': return compared(a < b)
      case '>': return compared(a > b)
      case '<=': return compared(a <= b)
      case '>=': return compared(a >= b)
    }
    if (isFloat) throw new CError('type', line, op)
    switch (op) {
      case '&': return done(a & b)
      case '|': return done(a | b)
      case '^': return done(a ^ b)
      case '<<': return done(b > 31 ? 0 : a * 2 ** b)
      case '>>': return done(b > 31 ? 0 : Math.floor(a / 2 ** b))
    }
    throw new CError('unsupported', line, op)
  }

  // --- memory

  private find(name: string): Block | undefined {
    const scopes = this.frames.at(-1)?.scopes ?? []
    for (let i = scopes.length - 1; i >= 0; i -= 1) {
      const block = scopes[i].get(name)
      if (block) return block
    }
    return this.globals.get(name)
  }

  private check({ block, index }: Address, line: number): void {
    if (index < 0 || index >= block.cells.length) throw new CError('bounds', line, `${block.label}[${index}]`)
  }

  private read(address: Address, line: number): Value {
    this.check(address, line)
    const { block, index } = address
    const type = block.type.kind === 'array' ? block.type.of : block.type
    const v = block.cells[index]
    if (v === undefined) throw new CError('uninitialized', line, block.label)
    return { type, v }
  }

  private write(address: Address, value: Value, line: number, isInit = false): Value {
    this.check(address, line)
    const { block, index } = address
    const type = block.type.kind === 'array' ? block.type.of : block.type
    if (!isInit && type.kind === 'scalar' && type.isConst) throw new CError('const', line, block.label)
    const converted = this.convert(value, type, line)
    block.cells[index] = converted.v
    return converted
  }

  private *target(node: Expression): Generator<RunEvent, Address> {
    if (node.kind === 'name') {
      const block = this.find(node.name)
      if (!block) throw new CError('unknown', node.line, node.name)
      if (block.type.kind === 'array') throw new CError('type', node.line, node.name)
      return { block, index: 0 }
    }
    if (node.kind === 'index') {
      const base = yield* this.evaluate(node.base)
      const index = yield* this.evaluate(node.index)
      return this.follow(this.arithmetic('+', base, index, node.line), node.line)
    }
    if (node.kind === 'unary' && node.op === '*') return this.follow(yield* this.evaluate(node.value), node.line)
    throw new CError('type', node.line, '=')
  }

  private follow(pointer: Value, line: number): Address {
    if (pointer.type.kind !== 'pointer') throw new CError('type', line, '*')
    if (!isAddress(pointer.v)) throw new CError('null', line)
    return pointer.v
  }

  private *declare(item: Declaration, scope: Scope): Generator<RunEvent, void> {
    if (scope.has(item.name)) throw new CError('duplicate', item.line, item.name)
    const saved = this.statics.get(item)
    if (saved) {
      scope.set(item.name, saved)
      return
    }
    const isArray = item.type.kind === 'array'
    const size = item.type.kind === 'array' ? item.type.size : 1
    const startsAtZero = scope === this.globals || item.isStatic || Array.isArray(item.init)
    const block: Block = {
      type: item.type,
      label: item.name,
      cells: Array.from({ length: size }, () => (startsAtZero ? 0 : undefined)),
    }
    if (startsAtZero && item.type.kind === 'pointer') block.cells = [null]
    const values = item.init === undefined ? [] : Array.isArray(item.init) ? item.init : [item.init]
    if (isArray !== Array.isArray(item.init) && item.init !== undefined) throw new CError('type', item.line, item.name)
    for (const [index, node] of values.entries()) {
      this.write({ block, index }, yield* this.evaluate(node), item.line, true)
    }
    if (item.isStatic) this.statics.set(item, block)
    scope.set(item.name, block)
  }

  // --- expressions

  private truth(value: Value): boolean {
    return value.v !== 0 && value.v !== null
  }

  private *evaluate(node: Expression): Generator<RunEvent, Value> {
    const { line } = node
    switch (node.kind) {
      case 'number':
        return { type: node.type, v: node.value }
      case 'string': {
        const type: CType = { kind: 'array', of: CHAR, size: node.value.length + 1 }
        const cells = [...node.value, '\0'].map((char) => char.charCodeAt(0))
        return { type: { kind: 'pointer', to: CHAR }, v: { block: { type, cells, label: `"${node.value}"` }, index: 0 } }
      }
      case 'name': {
        const block = this.find(node.name)
        if (block) {
          if (block.type.kind !== 'array') return this.read({ block, index: 0 }, line)
          return { type: { kind: 'pointer', to: block.type.of }, v: { block, index: 0 } }
        }
        const value = this.program.constants.get(node.name) ?? this.builtins[node.name]
        if (value === undefined) throw new CError('unknown', line, node.name)
        return { type: INT, v: value }
      }
      case 'unary': {
        if (node.op === '&') {
          const address = yield* this.target(node.value)
          const { type } = address.block
          return { type: { kind: 'pointer', to: type.kind === 'array' ? type.of : type }, v: address }
        }
        const value = yield* this.evaluate(node.value)
        if (node.op === '*') return this.read(this.follow(value, line), line)
        if (node.op === '!') return { type: INT, v: this.truth(value) ? 0 : 1 }
        const type = this.common(value.type, INT, line) as CType & { name: ScalarName }
        const v = this.convert(value, type, line).v as number
        if (node.op === '~' && type.name === 'float') throw new CError('type', line, '~')
        return { type, v: this.fit(node.op === '-' ? -v : node.op === '~' ? ~v : v, type.name) }
      }
      case 'step': {
        const address = yield* this.target(node.target)
        const before = this.read(address, line)
        const after = this.arithmetic(node.op[0], before, { type: INT, v: 1 }, line)
        const written = this.write(address, after, line)
        return node.prefix ? written : before
      }
      case 'binary': {
        const left = yield* this.evaluate(node.left)
        if (node.op === '&&' && !this.truth(left)) return { type: INT, v: 0 }
        if (node.op === '||' && this.truth(left)) return { type: INT, v: 1 }
        const right = yield* this.evaluate(node.right)
        if (node.op === '&&' || node.op === '||') return { type: INT, v: this.truth(right) ? 1 : 0 }
        return this.arithmetic(node.op, left, right, line)
      }
      case 'assign': {
        const address = yield* this.target(node.target)
        const value = yield* this.evaluate(node.value)
        const result = node.op === '' ? value : this.arithmetic(node.op, this.read(address, line), value, line)
        return this.write(address, result, line)
      }
      case 'choose':
        return yield* this.evaluate(this.truth(yield* this.evaluate(node.test)) ? node.yes : node.no)
      case 'index':
        return this.read(yield* this.target(node), line)
      case 'cast':
        return this.convert(yield* this.evaluate(node.value), node.type, line)
      case 'size': {
        const array = node.value?.kind === 'name' ? this.find(node.value.name)?.type : undefined
        const type = node.type ?? array ?? (yield* this.evaluate(node.value!)).type
        return { type: INT, v: this.sizeOf(type) }
      }
      case 'call':
        return yield* this.call(node.name, node.args, line)
    }
  }

  private sizeOf(type: CType): number {
    if (type.kind === 'array') return type.size * this.sizeOf(type.of)
    if (type.kind === 'pointer') return this.rules.intBits / 8
    if (type.kind === 'void') return 1
    if (type.name === 'float') return 4
    return type.name === 'bool' ? 1 : this.bits(type.name).bits / 8
  }

  private *call(name: string, nodes: Expression[], line: number): Generator<RunEvent, Value> {
    const args: Value[] = []
    for (const node of nodes) args.push(yield* this.evaluate(node))
    const own = this.program.functions.get(name)
    if (own) return yield* this.run(own, args, line)
    return yield* this.library(name, args, line)
  }

  private *run(callee: CFunction, args: Value[], line: number): Generator<RunEvent, Value> {
    if (args.length !== callee.params.length) throw new CError('arguments', line, callee.name)
    if (this.frames.length >= MAX_DEPTH) throw new CError('recursion', line, callee.name)
    const scope: Scope = new Map()
    callee.params.forEach(({ name, type }, i) => {
      const block: Block = { type, label: name, cells: [undefined] }
      this.write({ block, index: 0 }, args[i], line, true)
      scope.set(name, block)
    })
    this.frames.push({ name: callee.name, scopes: [scope] })
    const signal = yield* this.sequence(callee.body, scope)
    this.frames.pop()
    const value = typeof signal === 'object' ? signal.value : null
    if (callee.returns.kind === 'void' || !value) return { type: VOID, v: 0 }
    return this.convert(value, callee.returns, line)
  }

  // --- the board and the standard functions

  private pin(value: Value, line: number): Pin {
    const number = Number(value.v)
    if (!Number.isInteger(number) || number < 0 || number > this.rules.digital) throw new CError('pin', line, String(value.v))
    const saved = this.pins.get(number)
    if (saved) return saved
    const pin: Pin = { mode: 'none', level: 0, changes: [] }
    this.pins.set(number, pin)
    return pin
  }

  private drive(pin: Pin, level: number): void {
    if (pin.level === level) return
    pin.level = level
    // Without pinMode(OUTPUT), the LED outside does not light up
    if (pin.mode === 'output') pin.changes.push({ at: this.time, level })
  }

  private input(pin: number): number | undefined {
    while (this.schedule.length > 0 && this.schedule[0].at <= this.time) {
      const event = this.schedule.shift()!
      this.inputs.set(event.pin, event.value)
    }
    return this.inputs.get(pin)
  }

  private text(value: Value, base = 10): string {
    if (isAddress(value.v)) {
      let text = ''
      for (let i = value.v.index; value.v.block.cells[i]; i += 1) text += String.fromCharCode(Number(value.v.block.cells[i]))
      return text
    }
    const number = Number(value.v)
    if (value.type.kind === 'scalar') {
      if (value.type.name === 'float') return number.toFixed(base === 10 ? 2 : base)
      if (value.type.label === 'char') return String.fromCharCode(number)
    }
    return (base === 10 ? number : number >>> 0).toString(base).toUpperCase()
  }

  private format(args: Value[], line: number): string {
    const rest = args.slice(1)
    return this.text(args[0]).replace(/%(0?)(\d*)(?:\.(\d+))?l?([duxXcsfi%])/g, (_, zero: string, width: string, decimals: string, kind: string) => {
      if (kind === '%') return '%'
      const value = rest.shift()
      if (!value) throw new CError('arguments', line, 'printf')
      const number = Number(value.v)
      let text: string
      if (kind === 's') text = this.text(value)
      else if (kind === 'c') text = String.fromCharCode(number)
      else if (kind === 'f') text = number.toFixed(decimals === undefined ? 6 : Number(decimals))
      else if (kind === 'x' || kind === 'X') {
        text = (number >>> 0).toString(16)
        if (kind === 'X') text = text.toUpperCase()
      } else text = String(kind === 'u' ? number >>> 0 : Math.trunc(number))
      return text.padStart(Number(width), zero ? '0' : ' ')
    })
  }

  private *library(name: string, args: Value[], line: number): Generator<RunEvent, Value> {
    const nothing: Value = { type: VOID, v: 0 }
    const needs = (...counts: number[]) => {
      if (!counts.includes(args.length)) throw new CError('arguments', line, name)
    }
    const number = (index: number) => {
      const { v } = args[index]
      if (typeof v !== 'number') throw new CError('type', line, name)
      return v
    }
    const long = (value: number): Value => ({ type: { kind: 'scalar', name: 'i32', label: 'long' }, v: Math.trunc(value) | 0 })

    switch (name) {
      case 'pinMode': {
        needs(2)
        const pin = this.pin(args[0], line)
        pin.mode = (['input', 'output', 'pullup'] as const)[number(1)] ?? 'input'
        if (pin.mode === 'output' && pin.changes.length === 0) pin.changes.push({ at: this.time, level: pin.level })
        return nothing
      }
      case 'digitalWrite':
        needs(2)
        this.drive(this.pin(args[0], line), number(1) ? 255 : 0)
        return nothing
      case 'analogWrite': {
        needs(2)
        const pin = this.pin(args[0], line)
        pin.mode = 'output'
        this.drive(pin, Math.max(0, Math.min(255, number(1))))
        return nothing
      }
      case 'digitalRead': {
        needs(1)
        const pin = this.pin(args[0], line)
        if (pin.mode === 'output') return { type: INT, v: pin.level > 0 ? 1 : 0 }
        return { type: INT, v: (this.input(number(0)) ?? (pin.mode === 'pullup' ? 1 : 0)) > 0 ? 1 : 0 }
      }
      case 'analogRead': {
        needs(1)
        // analogRead(0) is analogRead(A0)
        const pin = this.rules.analog[`A${number(0)}`] ?? number(0)
        this.pin({ type: INT, v: pin }, line).mode = 'analog'
        return { type: INT, v: Math.max(0, Math.min(this.rules.analogMax, this.input(pin) ?? 0)) }
      }
      case 'delay':
      case 'delay_ms':
      case 'sleep_ms': {
        needs(1)
        const ms = Math.max(0, number(0))
        this.time += ms
        yield { kind: 'wait', ms }
        return nothing
      }
      case 'delayMicroseconds':
        needs(1)
        this.time += number(0) / 1000
        return nothing
      case 'millis':
        needs(0)
        return { type: ULONG, v: this.fit(this.time, 'u32') }
      case 'micros':
        needs(0)
        return { type: ULONG, v: this.fit(this.time * 1000, 'u32') }
      case 'Serial.begin':
        needs(1)
        return nothing
      case 'Serial.print':
      case 'Serial.println': {
        needs(0, 1, 2)
        const text = args.length > 0 ? this.text(args[0], args.length > 1 ? number(1) : 10) : ''
        this.print(name === 'Serial.println' ? `${text}\n` : text)
        return nothing
      }
      case 'printf':
      case 'Serial.printf':
        if (args.length === 0) throw new CError('arguments', line, name)
        this.print(this.format(args, line))
        return nothing
      case 'abs':
        needs(1)
        return { type: args[0].type, v: Math.abs(number(0)) }
      case 'min':
      case 'max':
        needs(2)
        return number(0) < number(1) === (name === 'min') ? args[0] : args[1]
      case 'constrain':
        needs(3)
        return { type: args[0].type, v: Math.max(number(1), Math.min(number(2), number(0))) }
      case 'map': {
        needs(5)
        const [x, a, b, c, d] = args.map((_, index) => number(index))
        if (a === b) throw new CError('zero', line)
        return long(((x - a) * (d - c)) / (b - a) + c)
      }
    }
    throw new CError('unknown', line, name)
  }

  private print(text: string): void {
    this.output = (this.output + text).slice(-4000)
  }

  // --- statements

  private *pause(line: number): Generator<RunEvent, void> {
    this.line = line
    this.time += STATEMENT_MS
    yield { kind: 'line', line }
  }

  private *sequence(body: Statement[], scope: Scope): Generator<RunEvent, Signal> {
    for (const node of body) {
      const signal = yield* this.execute(node, scope)
      if (signal) return signal
    }
    return undefined
  }

  /** Runs in a new { }. */
  private *inside(body: Statement[]): Generator<RunEvent, Signal> {
    const scope: Scope = new Map()
    const { scopes } = this.frames.at(-1)!
    scopes.push(scope)
    const signal = yield* this.sequence(body, scope)
    scopes.pop()
    return signal
  }

  private *execute(node: Statement, scope: Scope): Generator<RunEvent, Signal> {
    const { line } = node
    switch (node.kind) {
      case 'empty':
        return undefined
      case 'break':
      case 'continue':
        yield* this.pause(line)
        return node.kind
      case 'block':
        return yield* this.inside(node.body)
      case 'declare':
        for (const item of node.items) {
          if (item.init !== undefined) yield* this.pause(item.line)
          yield* this.declare(item, scope)
        }
        return undefined
      case 'expression':
        yield* this.pause(line)
        yield* this.evaluate(node.value)
        return undefined
      case 'return': {
        yield* this.pause(line)
        return { value: node.value ? yield* this.evaluate(node.value) : null }
      }
      case 'if': {
        yield* this.pause(line)
        const branch = this.truth(yield* this.evaluate(node.test)) ? node.yes : node.no
        return branch ? yield* this.inside([branch]) : undefined
      }
      case 'while':
        for (;;) {
          yield* this.pause(line)
          if (!this.truth(yield* this.evaluate(node.test))) return undefined
          const signal = yield* this.inside([node.body])
          if (signal === 'break') return undefined
          if (typeof signal === 'object') return signal
        }
      case 'do':
        for (;;) {
          const signal = yield* this.inside([node.body])
          if (signal === 'break') return undefined
          if (typeof signal === 'object') return signal
          yield* this.pause(node.test.line)
          if (!this.truth(yield* this.evaluate(node.test))) return undefined
        }
      case 'for':
        return yield* this.inFor(node)
      case 'switch': {
        yield* this.pause(line)
        const value = yield* this.evaluate(node.value)
        let start = -1
        for (const [index, { test }] of node.cases.entries()) {
          if (test && this.arithmetic('==', value, yield* this.evaluate(test), line).v === 1) {
            start = index
            break
          }
        }
        if (start < 0) start = node.cases.findIndex(({ test }) => !test)
        if (start < 0) return undefined
        // Without a break, it goes on into the next case
        const signal = yield* this.inside(node.cases.slice(start).flatMap(({ body }) => body))
        return signal === 'break' ? undefined : signal
      }
    }
  }

  private *inFor(node: Statement & { kind: 'for' }): Generator<RunEvent, Signal> {
    const scope: Scope = new Map()
    const { scopes } = this.frames.at(-1)!
    scopes.push(scope)
    let result: Signal
    if (node.init) yield* this.execute(node.init, scope)
    for (;;) {
      yield* this.pause(node.line)
      if (node.test && !this.truth(yield* this.evaluate(node.test))) break
      const signal = yield* this.inside([node.body])
      if (signal === 'break') break
      if (typeof signal === 'object') {
        result = signal
        break
      }
      if (node.next) yield* this.evaluate(node.next)
    }
    scopes.pop()
    return result
  }

  private *main(): Generator<RunEvent, void> {
    for (const item of this.program.globals) yield* this.declare(item, this.globals)
    const { functions } = this.program
    const main = functions.get('main')
    if (main) {
      yield* this.run(main, [], main.line)
      return
    }
    const setup = functions.get('setup')
    if (setup) yield* this.run(setup, [], setup.line)
    const loop = functions.get('loop')!
    for (;;) {
      // An empty loop() would never give the turn back
      if (loop.body.length === 0) yield* this.pause(loop.line)
      yield* this.run(loop, [], loop.line)
    }
  }
}
