import {
  CError,
  type CFunction,
  type CProgram,
  type CType,
  type Declaration,
  type Expression,
  type Init,
  type ScalarName,
  type Statement,
  type StructType,
} from './types'

type Token = { kind: 'number' | 'name' | 'string' | 'char' | 'symbol' | 'end'; text: string; line: number }

const SYMBOLS = [
  '<<=', '>>=', '...', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||',
  '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '->',
]
const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', 0: '\0', '\\': '\\', '"': '"', "'": "'" }

const unescape = (text: string) => text.replace(/\\(.)/g, (_, char: string) => ESCAPES[char] ?? char)

function tokenize(source: string): Token[] {
  const defines = new Map<string, Token[]>()
  const tokens: Token[] = []
  let inComment = false

  const scan = (text: string, line: number): Token[] => {
    const found: Token[] = []
    let rest = text
    while (rest !== '') {
      if (inComment) {
        const end = rest.indexOf('*/')
        if (end < 0) return found
        inComment = false
        rest = rest.slice(end + 2)
        continue
      }
      if (rest.startsWith('//')) return found
      if (rest.startsWith('/*')) {
        inComment = true
        rest = rest.slice(2)
        continue
      }
      const space = /^\s+/.exec(rest)
      if (space) {
        rest = rest.slice(space[0].length)
        continue
      }
      const number = /^(0x[0-9a-f]+|0b[01]+|\d+\.\d*|\.\d+|\d+)([ulf]*)/i.exec(rest)
      const name = /^[A-Za-z_]\w*/.exec(rest)
      const string = /^"((?:\\.|[^"\\])*)"/.exec(rest)
      const char = /^'(\\.|[^'\\])'/.exec(rest)
      const symbol = SYMBOLS.find((item) => rest.startsWith(item)) ?? rest[0]
      if (number) found.push({ kind: 'number', text: number[0], line })
      else if (name) found.push({ kind: 'name', text: name[0], line })
      else if (string) found.push({ kind: 'string', text: unescape(string[1]), line })
      else if (char) found.push({ kind: 'char', text: unescape(char[1]), line })
      else if ('+-*/%&|^~!<>=(){}[];,?:.'.includes(symbol[0])) found.push({ kind: 'symbol', text: symbol, line })
      else throw new CError('syntax', line, symbol)
      rest = rest.slice((number ?? name ?? string ?? char ?? [symbol])[0].length)
    }
    return found
  }

  const expand = (items: Token[], line: number, depth = 0): Token[] =>
    items.flatMap((token) => {
      const value = token.kind === 'name' && depth < 8 ? defines.get(token.text) : undefined
      return value ? expand(value, line, depth + 1) : [{ ...token, line }]
    })

  source.split('\n').forEach((text, index) => {
    const line = index + 1
    const directive = inComment ? null : /^\s*#\s*(\w+)\s*(.*)$/.exec(text)
    if (!directive) {
      tokens.push(...expand(scan(text, line), line))
      return
    }
    if (directive[1] === 'include') return
    const define = /^(\w+)(\()?\s*(.*)$/.exec(directive[2])
    if (directive[1] !== 'define' || !define || define[2]) throw new CError('unsupported', line, `#${directive[1]}`)
    defines.set(define[1], scan(define[3], line))
  })
  tokens.push({ kind: 'end', text: '', line: source.split('\n').length })
  return tokens
}

const scalar = (name: ScalarName, label: string): CType => ({ kind: 'scalar', name, label })

const TYPES: Record<string, CType> = {
  void: { kind: 'void' },
  bool: scalar('bool', 'bool'),
  boolean: scalar('bool', 'bool'),
  char: scalar('i8', 'char'),
  int: scalar('int', 'int'),
  float: scalar('float', 'float'),
  double: scalar('float', 'double'),
  byte: scalar('u8', 'byte'),
  word: scalar('u16', 'word'),
  size_t: scalar('uint', 'size_t'),
  int8_t: scalar('i8', 'int8_t'),
  uint8_t: scalar('u8', 'uint8_t'),
  int16_t: scalar('i16', 'int16_t'),
  uint16_t: scalar('u16', 'uint16_t'),
  int32_t: scalar('i32', 'int32_t'),
  uint32_t: scalar('u32', 'uint32_t'),
}
const MODIFIERS = new Set(['const', 'static', 'volatile', 'unsigned', 'signed', 'long', 'short', 'extern', 'inline'])
export const INT = TYPES.int
export const CHAR = TYPES.char

/** Weakest first. */
const LEVELS = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']]
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='])

export function parse(source: string): CProgram {
  const tokens = tokenize(source)
  const types = new Map(Object.entries(TYPES))
  const constants = new Map<string, number>()
  let at = 0

  const peek = (ahead = 0) => tokens[Math.min(at + ahead, tokens.length - 1)]
  const isNext = (text: string, ahead = 0) => {
    const token = peek(ahead)
    return token.text === text && (token.kind === 'symbol' || token.kind === 'name')
  }
  const fail = (code: 'syntax' | 'unsupported' = 'syntax'): never => {
    // A missing ; is noticed on the next line, but it belongs to the one before
    const token = peek()
    const before = tokens[at - 1]
    throw new CError(code, code === 'syntax' && before ? before.line : token.line, token.text || 'EOF')
  }
  const take = (text: string) => {
    if (!isNext(text)) return false
    at += 1
    return true
  }
  const expect = (text: string) => {
    if (take(text)) return
    const before = tokens[at - 1] ?? peek()
    throw new CError('syntax', before.line, text)
  }
  const name = () => {
    const token = peek()
    if (token.kind !== 'name') fail()
    at += 1
    return token.text
  }

  const isType = (ahead = 0) => {
    const token = peek(ahead)
    return token.kind === 'name' && (types.has(token.text) || MODIFIERS.has(token.text) || token.text === 'enum' || token.text === 'struct')
  }

  function enumBody(): void {
    let value = 0
    expect('{')
    while (!take('}')) {
      const line = peek().line
      const constant = name()
      if (constants.has(constant)) throw new CError('duplicate', line, constant)
      if (take('=')) value = constantValue(ternary())
      constants.set(constant, value)
      value += 1
      if (!isNext('}')) expect(',')
    }
  }

  function structBody(type: StructType): void {
    expect('{')
    while (!take('}')) {
      const { type: base } = baseType()
      do {
        const { name: field, type: fieldType, line } = declarator(base, false)
        if (type.fields.some((other) => other.name === field)) throw new CError('duplicate', line, field)
        // It can hold a pointer to itself, but not itself
        if (fieldType === type) throw new CError('type', line, type.name)
        type.fields.push({ name: field, type: fieldType })
      } while (take(','))
      if (isNext(':')) fail('unsupported') // bit fields
      expect(';')
    }
  }

  function constantValue(value: Expression): number {
    if (value.kind === 'number') return value.value
    if (value.kind === 'name' && constants.has(value.name)) return constants.get(value.name)!
    if (value.kind === 'unary' && value.op === '-') return -constantValue(value.value)
    if (value.kind === 'binary') {
      const [a, b] = [constantValue(value.left), constantValue(value.right)]
      if (value.op === '+') return a + b
      if (value.op === '-') return a - b
      if (value.op === '*') return a * b
      if (value.op === '<<') return a << b
    }
    throw new CError('unsupported', value.line)
  }

  /** The type before the name: const, static, unsigned long, uint8_t... */
  function baseType(): { type: CType; isStatic: boolean } {
    const words = new Set<string>()
    let base: CType | undefined
    while (isType()) {
      const { text } = peek()
      if (!MODIFIERS.has(text) && base) break
      at += 1
      if (text === 'enum') {
        if (peek().kind === 'name') types.set(name(), INT)
        if (isNext('{')) enumBody()
        base = INT
      } else if (text === 'struct') {
        const tag = peek().kind === 'name' ? name() : ''
        if (isNext('{')) {
          const type: StructType = { kind: 'struct', name: tag || 'struct', fields: [] }
          if (tag) types.set(tag, type)
          structBody(type)
          base = type
        } else {
          base = types.get(tag)
          if (base?.kind !== 'struct') throw new CError('unknown', peek(-1).line, tag)
        }
      } else if (MODIFIERS.has(text)) words.add(text)
      else base = types.get(text)
    }
    if (!base && !['unsigned', 'signed', 'long', 'short'].some((word) => words.has(word))) fail()
    let type: CType = base ?? INT
    if (type.kind === 'scalar' && type.name !== 'float') {
      const unsigned = words.has('unsigned')
      const label = `${unsigned ? 'unsigned ' : ''}${words.has('long') ? 'long' : words.has('short') ? 'short' : type.label}`
      if (words.has('long')) type = { ...type, name: unsigned ? 'u32' : 'i32', label }
      else if (words.has('short')) type = { ...type, name: unsigned ? 'u16' : 'i16', label }
      else if (unsigned && type.name === 'int') type = { ...type, name: 'uint', label }
      else if (unsigned && type.name === 'i8') type = { ...type, name: 'u8', label }
    }
    if (words.has('const') && type.kind === 'scalar') type = { ...type, isConst: true }
    return { type, isStatic: words.has('static') }
  }

  function pointers(type: CType): CType {
    let result = type
    while (take('*')) {
      result = { kind: 'pointer', to: result }
      while (isNext('const') || isNext('volatile')) at += 1
    }
    return result
  }

  function declarator(base: CType, isStatic: boolean): Declaration {
    const type = pointers(base)
    const { line } = peek()
    const item: Declaration = { name: name(), type, isStatic, line }
    if (take('[')) {
      const size = isNext(']') ? undefined : constantValue(ternary())
      expect(']')
      if (isNext('[')) fail('unsupported')
      const init = take('=') ? initializer() : undefined
      const given = init?.kind === 'list' ? init.items.length : init?.kind === 'string' ? init.value.length + 1 : undefined
      const count = size ?? given
      if (count === undefined || count < 1 || count > 1024) throw new CError('syntax', line, item.name)
      return { ...item, type: { kind: 'array', of: type, size: count }, init }
    }
    if (type.kind === 'void') throw new CError('type', line, 'void')
    if (take('=')) item.init = initializer()
    return item
  }

  function initializer(): Init {
    const { line } = peek()
    if (!take('{')) return assignment()
    const items: Array<{ field?: string; value: Init }> = []
    while (!take('}')) {
      let field: string | undefined
      if (take('.')) {
        field = name()
        expect('=')
      }
      items.push({ field, value: initializer() })
      if (!isNext('}')) expect(',')
    }
    return { kind: 'list', items, line }
  }

  function declarations(): Declaration[] {
    const { type, isStatic } = baseType()
    if (isNext(';')) {
      at += 1
      return []
    }
    const items = [declarator(type, isStatic)]
    while (take(',')) items.push(declarator(type, isStatic))
    expect(';')
    return items
  }

  function expression(): Expression {
    return assignment()
  }

  function assignment(): Expression {
    const target = ternary()
    const { text, line, kind } = peek()
    if (kind !== 'symbol' || !ASSIGN.has(text)) return target
    if (target.kind !== 'name' && target.kind !== 'index' && target.kind !== 'member' && !(target.kind === 'unary' && target.op === '*')) fail()
    at += 1
    return { kind: 'assign', op: text.slice(0, -1), target, value: assignment(), line }
  }

  function ternary(): Expression {
    const test = binary(0)
    if (!take('?')) return test
    const yes = assignment()
    expect(':')
    return { kind: 'choose', test, yes, no: ternary(), line: test.line }
  }

  function binary(level: number): Expression {
    if (level === LEVELS.length) return unary()
    let left = binary(level + 1)
    while (peek().kind === 'symbol' && LEVELS[level].includes(peek().text)) {
      const { text: op, line } = peek()
      at += 1
      left = { kind: 'binary', op, left, right: binary(level + 1), line }
    }
    return left
  }

  function unary(): Expression {
    const { text, line, kind } = peek()
    if (kind === 'symbol') {
      if (text === '++' || text === '--') {
        at += 1
        return { kind: 'step', op: text, prefix: true, target: unary(), line }
      }
      if ('-+!~*&'.includes(text)) {
        at += 1
        return { kind: 'unary', op: text, value: unary(), line }
      }
      if (text === '(' && isType(1)) {
        at += 1
        const type = pointers(baseType().type)
        expect(')')
        return { kind: 'cast', type, value: unary(), line }
      }
    }
    if (kind === 'name' && text === 'sizeof') {
      at += 1
      if (isNext('(') && isType(1)) {
        at += 1
        const type = pointers(baseType().type)
        expect(')')
        return { kind: 'size', type, line }
      }
      return { kind: 'size', value: unary(), line }
    }
    return postfix()
  }

  function postfix(): Expression {
    let value = primary()
    for (;;) {
      const { text, line } = peek()
      if (take('[')) {
        value = { kind: 'index', base: value, index: expression(), line }
        expect(']')
      } else if (isNext('.') || isNext('->')) {
        at += 1
        value = { kind: 'member', base: value, name: name(), isPointer: text === '->', line }
      } else if (isNext('++') || isNext('--')) {
        at += 1
        value = { kind: 'step', op: text as '++' | '--', prefix: false, target: value, line }
      } else return value
    }
  }

  function primary(): Expression {
    const token = peek()
    const { line, text } = token
    at += 1
    switch (token.kind) {
      case 'number': {
        const isHex = /^0x/i.test(text)
        const suffix = /[ulf]*$/i.exec(isHex ? text.replace(/^0x[0-9a-f]+/i, '') : text)![0].toLowerCase()
        const digits = suffix ? text.slice(0, -suffix.length) : text
        const isFloat = !isHex && (digits.includes('.') || suffix === 'f')
        const value = Number(digits)
        if (isFloat) return { kind: 'number', value, type: TYPES.float, line }
        const isLong = suffix.includes('l') || value > 0x7fff
        const isUnsigned = suffix.includes('u') || value > 0x7fff_ffff
        const type = isLong ? (isUnsigned ? TYPES.uint32_t : TYPES.int32_t) : isUnsigned ? scalar('uint', 'unsigned') : INT
        return { kind: 'number', value, type, line }
      }
      case 'char':
        return { kind: 'number', value: text.charCodeAt(0), type: CHAR, line }
      case 'string': {
        let value = text
        while (peek().kind === 'string') {
          value += peek().text
          at += 1
        }
        return { kind: 'string', value, line }
      }
      case 'name': {
        // Serial.print is one function here, not a member of an object
        let called = text
        if (text === 'Serial' && take('.')) called = `Serial.${name()}`
        if (!take('(')) return { kind: 'name', name: called, line }
        const args: Expression[] = []
        while (!take(')')) {
          args.push(assignment())
          if (!isNext(')')) expect(',')
        }
        return { kind: 'call', name: called, args, line }
      }
      default:
        if (text === '(') {
          const value = expression()
          expect(')')
          return value
        }
        at -= 1
        return fail()
    }
  }

  function block(): Statement[] {
    expect('{')
    const body: Statement[] = []
    while (!take('}')) {
      if (peek().kind === 'end') fail()
      body.push(statement())
    }
    return body
  }

  function condition(): Expression {
    expect('(')
    const test = expression()
    expect(')')
    return test
  }

  function statement(): Statement {
    const { line, text, kind } = peek()
    if (text === '{' && kind === 'symbol') return { kind: 'block', body: block(), line }
    if (take(';')) return { kind: 'empty', line }
    if (kind === 'name') {
      if (take('if')) {
        const test = condition()
        const yes = statement()
        return { kind: 'if', test, yes, no: take('else') ? statement() : undefined, line }
      }
      if (take('while')) return { kind: 'while', test: condition(), body: statement(), line }
      if (take('do')) {
        const body = statement()
        expect('while')
        const testLine = peek().line
        const test = condition()
        expect(';')
        return { kind: 'do', test: { ...test, line: testLine }, body, line }
      }
      if (take('for')) {
        expect('(')
        let init: Statement | undefined
        if (isType()) init = { kind: 'declare', items: declarations(), line }
        else if (!take(';')) {
          init = { kind: 'expression', value: expression(), line }
          expect(';')
        }
        const test = isNext(';') ? undefined : expression()
        expect(';')
        const next = isNext(')') ? undefined : expression()
        expect(')')
        return { kind: 'for', init, test, next, body: statement(), line }
      }
      if (take('switch')) {
        const value = condition()
        const cases: Array<{ test?: Expression; body: Statement[] }> = []
        expect('{')
        while (!take('}')) {
          if (take('case')) cases.push({ test: ternary(), body: [] })
          else if (take('default')) cases.push({ body: [] })
          else fail()
          expect(':')
          while (!isNext('case') && !isNext('default') && !isNext('}')) {
            if (peek().kind === 'end') fail()
            cases.at(-1)!.body.push(statement())
          }
        }
        return { kind: 'switch', value, cases, line }
      }
      if (take('return')) {
        const value = isNext(';') ? undefined : expression()
        expect(';')
        return { kind: 'return', value, line }
      }
      if (text === 'break' || text === 'continue') {
        at += 1
        expect(';')
        return { kind: text, line }
      }
      if (text === 'union' || text === 'goto') fail('unsupported')
      if (isType()) return { kind: 'declare', items: declarations(), line }
    }
    const value = expression()
    expect(';')
    return { kind: 'expression', value, line }
  }

  const functions = new Map<string, CFunction>()
  const globals: Declaration[] = []

  while (peek().kind !== 'end') {
    const { line, text } = peek()
    if (text === 'union') fail('unsupported')
    if (take('typedef')) {
      if (isNext('union')) fail('unsupported')
      const { type } = baseType()
      const alias = name()
      if (type.kind === 'struct' && type.name === 'struct') type.name = alias
      types.set(alias, type)
      expect(';')
      continue
    }
    if (!isType()) fail()
    const start = at
    const known = new Map(constants)
    const { type } = baseType()
    if ((text === 'enum' || text === 'struct') && take(';')) continue // only gives names
    const returns = pointers(type)
    if (peek().kind === 'name' && isNext('(', 1)) {
      const functionName = name()
      const params: CFunction['params'] = []
      expect('(')
      if (isNext('void') && isNext(')', 1)) at += 1
      while (!take(')')) {
        const { type: paramType, isStatic } = baseType()
        const item = declarator(paramType, isStatic)
        const asPointer: CType = item.type.kind === 'array' ? { kind: 'pointer', to: item.type.of } : item.type
        params.push({ name: item.name, type: asPointer })
        if (!isNext(')')) expect(',')
      }
      if (take(';')) continue // only announces the function
      if (functions.has(functionName)) throw new CError('duplicate', line, functionName)
      functions.set(functionName, { name: functionName, returns, params, body: block(), line })
      continue
    }
    // It was a variable: read the line again from the beginning
    at = start
    constants.clear()
    known.forEach((value, constant) => constants.set(constant, value))
    globals.push(...declarations())
  }
  if (!functions.has('main') && !functions.has('loop')) throw new CError('main', 1)
  return { functions, globals, constants }
}
