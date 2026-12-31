import { describe, expect, it } from 'vitest'

import { AsmError, assemble, boot, checkGoal, leds, run } from '.'

const execute = (source: string, input = 0) => {
  const program = assemble(source)
  return { program, ...run(program, boot(program, input)) }
}
const regs = (source: string) => [...execute(source).cpu.regs]
const flags = (source: string) => {
  const { n, z, c, v } = execute(source).cpu.flags
  return [n, z, c, v].map(Number).join('')
}
const error = (source: string) => {
  try {
    execute(source)
  } catch (caught) {
    if (caught instanceof AsmError) return [caught.code, caught.line]
    throw caught
  }
  return null
}

describe('arithmetic and flags', () => {
  it('works in 32 bits', () => {
    expect(regs('mov r0, #0\nsub r0, r0, #1\nmul r1, r0, r0\nldr r2, =0x12345678\nlsl r2, #4').slice(0, 3)).toEqual(
      [0xffff_ffff, 1, 0x2345_6780],
    )
  })

  it('sets N, Z, C and V like a Cortex-M', () => {
    expect(flags('mov r0, #5\ncmp r0, #5')).toBe('0110')
    expect(flags('mov r0, #3\ncmp r0, #5')).toBe('1000')
    expect(flags('ldr r0, =0x7FFFFFFF\nadds r0, r0, #1')).toBe('1001')
    expect(flags('ldr r0, =0xFFFFFFFF\nadds r0, r0, #1')).toBe('0110')
    expect(flags('ldr r0, =0x80000000\nsubs r0, r0, #1')).toBe('0011')
    expect(flags('mov r0, #1\nlsrs r0, r0, #1')).toBe('0110')
    // Without the s, nothing changes
    expect(flags('mov r0, #0\nadd r0, r0, #0')).toBe('0000')
  })

  it('compares with and without sign', () => {
    const pick = (jump: string) =>
      regs(`mov r0, #0\nsub r0, #1\nmov r1, #0\ncmp r0, #1\n${jump} yes\nb end\nyes: mov r1, #1\nend: nop`)[1]
    expect([pick('blt'), pick('bhi'), pick('bge'), pick('blo'), pick('bls'), pick('bne')]).toEqual([1, 1, 0, 0, 0, 1])
  })
})

describe('programs', () => {
  it('loops, reads an array and stores the sum', () => {
    const { program, cpu } = execute(`
      .data
      values: .word 3, 5, 7, 11   @ four numbers
      total:  .word 0
      .text
      main:
        ldr r0, =values
        mov r1, #4
        mov r2, #0
      next:
        ldr r3, [r0], #4
        add r2, r2, r3
        subs r1, r1, #1
        bne next
        ldr r0, =total
        str r2, [r0]
    `)
    expect(checkGoal({ regs: { r2: 26 }, memory: { total: 26 } }, program, cpu).every((item) => item.ok)).toBe(true)
  })

  it('calls functions and keeps the stack balanced', () => {
    const source = `
      main: push {r4, lr}
        mov r0, #5
        bl factorial
        mov r4, r0
        mov r0, r4
        pop {r4, pc}
      factorial:
        cmp r0, #1
        bls done
        push {r0, lr}
        sub r0, r0, #1
        bl factorial
        pop {r1, lr}
        mul r0, r0, r1
      done: bx lr`
    const { cpu, end } = execute(source)
    expect(end).toBe('halted')
    expect(cpu.regs[0]).toBe(120)
    expect(cpu.regs[13]).toBe(0x2000_0400)
  })

  it('drives the LEDs only on output pins, and reads the buttons', () => {
    const source = `
      .equ PORT, 0x40010000
      ldr r0, =PORT
      mov r1, #0x0F
      str r1, [r0, #0]
      ldr r2, [r0, #8]
      orr r2, r2, #0xF0
      str r2, [r0, #4]
      loop: b loop`
    expect(leds(execute(source, 0b101).cpu)).toBe(0b101)
  })

  it('reads bytes of a text, and little endian words', () => {
    const { cpu } = execute(`
      msg: .asciz "Hi; @"
      n: .word 0x11223344
      ldr r0, =msg
      ldrb r1, [r0, #2]
      ldr r2, =n
      ldrb r3, [r2]
      ldrh r4, [r2, #2]`)
    expect([cpu.regs[1], cpu.regs[3], cpu.regs[4]]).toEqual([0x3b, 0x44, 0x1122])
  })

  it('stops endless programs', () => {
    expect(execute('a: nop\nb a').end).toBe('limit')
  })
})

describe('errors', () => {
  it('say what and where', () => {
    expect(error('mov r0, #1\nmoov r1, #2')).toEqual(['instruction', 2])
    expect(error('mov r0, 5')).toEqual(['number', 1])
    expect(error('mov r99, #5')).toEqual(['register', 1])
    expect(error('b nowhere')).toEqual(['label', 1])
    expect(error('add r0')).toEqual(['operands', 1])
    expect(error('a: nop\na: nop')).toEqual(['duplicate', 2])
    expect(error('ldr r0, =0x20000001\nldr r1, [r0]')).toEqual(['alignment', 2])
    expect(error('mov r0, #0\nstr r0, [r0]')).toEqual(['address', 2])
    expect(error('pop {r0}')).toEqual(['stack', 1])
    expect(error('a: push {r0-r7}\nb a')).toEqual(['stack', 1])
    expect(error('@ nothing')).toEqual(['empty', 1])
  })
})
