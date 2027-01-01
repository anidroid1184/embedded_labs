import { describe, expect, it } from 'vitest'

import { CError, Machine, checkProgram, parse, type BoardId, type CGoal, type InputEvent } from '.'

const output = (source: string, board: BoardId = 'esp32') => {
  const { machine, error } = checkProgram({ source, board, goal: {} })
  if (error) throw error
  return machine!.output.trim()
}
const print = (expression: string, before = '', board: BoardId = 'esp32') =>
  output(`${before}\nvoid main(void) { printf("%d", ${expression}); }`, board)
const failure = (source: string) => {
  const { error } = checkProgram({ source, goal: {} })
  return error ? [error.code, error.line] : null
}
const passes = (source: string, goal: CGoal, inputs?: InputEvent[], runMs?: number) =>
  checkProgram({ source, goal, inputs, runMs }).ok

describe('numbers', () => {
  it('reads an enum without a typedef', () => {
    const source = 'enum { OFF, ON }; enum mode { A = 3, B } mode = B; int main() { printf("%d%d", ON, mode); return 0; }'
    expect(checkProgram({ source, goal: { output: '14' } }).ok).toBe(true)
  })

  it('follow the precedence of C', () => {
    expect(print('2 + 3 * 4 % 5')).toBe('4')
    expect(print('1 | 2 ^ 3 & 1')).toBe('3')
    expect(print('6 & 2 == 2')).toBe('0')
    expect(print('-7 / 2')).toBe('-3')
    expect(print('1 ? 2 : 0 ? 3 : 4')).toBe('2')
    expect(print('~0x0F & 0xFF')).toBe('240')
  })

  it('are cut to the size of their type', () => {
    expect(print('x', 'uint8_t x = 300;')).toBe('44')
    expect(print('x', 'int8_t x = 200;')).toBe('-56')
    expect(print('(uint8_t)(a + b)', 'uint8_t a = 250, b = 10;')).toBe('4')
    // Before being saved, the sum is an int and does not overflow
    expect(print('a + b', 'uint8_t a = 250, b = 10;')).toBe('260')
  })

  it('use 16 bits for int on an Arduino Uno', () => {
    expect(print('a * b', 'int a = 300, b = 300;', 'uno')).toBe('24464')
    expect(print('a * b', 'int a = 300, b = 300;', 'esp32')).toBe('90000')
    expect(output('void main() { long x = 60 * 1000; printf("%ld", x); }', 'uno')).toBe('-5536')
    expect(output('void main() { long x = 60L * 1000; printf("%ld", x); }', 'uno')).toBe('60000')
  })

  it('compare unsigned with signed as C does', () => {
    expect(print('-1 < x', 'unsigned int x = 1;')).toBe('0')
    expect(print('now - last', 'uint32_t now = 5, last = 0xFFFFFFFB;')).toBe('10')
  })

  it('mix float and int', () => {
    expect(output('void main() { float t = 5 / 2; printf("%.1f %.2f", t, 5 / 2.0); }')).toBe('2.0 2.50')
  })
})

describe('programs', () => {
  it('run loops, switch, arrays and functions', () => {
    const source = `
      #define COUNT 5
      typedef enum { IDLE, RUN = 4, STOP } state_t;
      int sum(const int *values, int n) {
        int total = 0;
        for (int i = 0; i < n; i++) { if (values[i] == 3) continue; total += values[i]; }
        return total;
      }
      int fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }
      int main(void) {
        int data[COUNT] = {1, 2, 3, 4};
        state_t s = STOP;
        int seen = 0;
        switch (s) { case IDLE: seen = 1; break; case STOP: seen = 2; case RUN: seen += 10; break; default: seen = 99; }
        do { seen++; } while (seen < 15);
        printf("%d %d %d %02X %s\\n", sum(data, COUNT), fact(5), seen, 10, "ok");
        return 0;
      }`
    expect(output(source)).toBe('7 120 15 0A ok')
  })

  it('follow pointers', () => {
    const source = `
      void swap(int *a, int *b) { int t = *a; *a = *b; *b = t; }
      char text[] = "abc";
      int main() {
        int x = 1, y = 2;
        swap(&x, &y);
        char *p = text;
        while (*p) p++;
        *text = 'A';
        printf("%d %d %d %s %d", x, y, p - text, text, sizeof(text));
      }`
    expect(output(source)).toBe('2 1 3 Abc 4')
  })

  it('keep static variables between calls', () => {
    expect(output('int next() { static int n; return ++n; } void main() { next(); next(); printf("%d", next()); }')).toBe('3')
  })
})

describe('boards', () => {
  const blink = (wait: number) => `
    void setup() { pinMode(LED_BUILTIN, OUTPUT); }
    void loop() { digitalWrite(LED_BUILTIN, HIGH); delay(${wait}); digitalWrite(LED_BUILTIN, LOW); delay(500); }`

  it('measure how a pin blinks', () => {
    const goal = { blink: { pin: 13, on: 500, off: 500 } }
    expect(passes(blink(500), goal)).toBe(true)
    expect(passes(blink(300), goal)).toBe(false)
    expect(passes(blink(500).replace('OUTPUT', 'INPUT'), goal)).toBe(false)
  })

  it('blink without delay, using millis', () => {
    const source = `
      unsigned long last = 0; bool on = false;
      void setup() { pinMode(13, OUTPUT); }
      void loop() { if (millis() - last >= 200) { last += 200; on = !on; digitalWrite(13, on); } }`
    expect(passes(source, { blink: { pin: 13, on: 200, off: 200 } })).toBe(true)
  })

  it('read buttons and sensors that change over time', () => {
    const source = `
      int presses = 0, before = HIGH;
      void setup() { pinMode(2, INPUT_PULLUP); }
      void loop() {
        int now = digitalRead(2);
        if (before == HIGH && now == LOW) presses++;
        before = now;
        analogWrite(9, map(analogRead(A0), 0, 1023, 0, 255));
        delay(10);
      }`
    const inputs = [100, 200, 300, 400].map((at, i) => ({ at, pin: 2, value: i % 2 }))
    expect(passes(source, { vars: { presses: 2 }, pins: { 9: 255 } }, [...inputs, { at: 50, pin: 14, value: 1023 }])).toBe(true)
  })

  it('print numbers in other bases', () => {
    expect(output('void setup() { Serial.begin(9600); Serial.print(10, BIN); Serial.println(255, HEX); Serial.println(3.14159); } void loop() { delay(9999); }')).toBe('1010FF\n3.14')
  })
})

describe('the debugger', () => {
  it('stops at each line and shows the variables', () => {
    const machine = new Machine(parse('int total;\nint main() {\n  int a[2] = {1, 2};\n  int b;\n  b = a[1];\n  total = b;\n}'))
    const lines: number[] = []
    for (let event = machine.next(); event.kind !== 'end'; event = machine.next()) {
      if (event.kind === 'line') lines.push(event.line)
      if (machine.line === 5) {
        expect(machine.view()[0].variables.map(({ name, value }) => `${name}=${value}`)).toEqual(['a={1, 2}', 'b=?'])
      }
    }
    expect(lines).toEqual([3, 5, 6])
    expect(machine.view()).toEqual([{ name: '', variables: [{ name: 'total', type: 'int', value: '2', changed: true }] }])
  })
})

describe('errors', () => {
  it('say what and where', () => {
    expect(failure('int main() {\n  int a = 1\n  return a;\n}')).toEqual(['syntax', 2])
    expect(failure('int main() {\n  b = 1;\n}')).toEqual(['unknown', 2])
    expect(failure('int main() {\n  int a[3];\n  a[3] = 1;\n}')).toEqual(['bounds', 3])
    expect(failure('int main() {\n  int a;\n  return a;\n}')).toEqual(['uninitialized', 3])
    expect(failure('int main() {\n  int *p = NULL;\n  *p = 1;\n}')).toEqual(['null', 3])
    expect(failure('const int a = 1;\nint main() {\n  a = 2;\n}')).toEqual(['const', 3])
    expect(failure('int main() { return 1 / 0; }')).toEqual(['zero', 1])
    expect(failure('int f(int a) { return a; }\nint main() { f(); }')).toEqual(['arguments', 2])
    expect(failure('void f() { f(); }\nint main() { f(); }')).toEqual(['recursion', 1])
    expect(failure('union a { int b; };')).toEqual(['unsupported', 1])
    expect(failure('int a;')).toEqual(['main', 1])
    expect(failure('void setup() { pinMode(99, OUTPUT); } void loop() { }')).toEqual(['pin', 1])
  })

  it('never hangs on an endless loop', () => {
    expect(failure('int main() { while (1); }')).toBeNull()
    expect(failure('int main() { while (1) { } }')).toBeNull()
    expect(() => parse('int main() { /* open')).toThrow(CError)
  })
})

describe('structs', () => {
  const POINT = 'struct Point { int x; int y; };\n'

  it('read, write and copy their fields', () => {
    expect(print('b.x * 100 + a.x', `${POINT}struct Point a = {1, 2}; struct Point b;`)).toBe('1')
    expect(output(`${POINT}int main() { struct Point a = {1, 2}; struct Point b = a; b.x = 9; printf("%d %d %d", a.x, b.x, b.y); }`)).toBe('1 9 2')
  })

  it('work through pointers, arrays and functions', () => {
    const source = `typedef struct { uint8_t id; float last[3]; char name[4]; } Sensor;
Sensor list[2] = {{1, {1.5, 2.5}, "ab"}, {.name = "cd", .id = 7}};
void mark(Sensor *s) { s->last[2] = 4.5; s->id++; }
Sensor make(int id) { Sensor s = {0}; s.id = id; return s; }
int main() {
  for (Sensor *s = list; s < list + 2; s++) mark(s);
  printf("%d %d %.1f %s %d", list[0].id, (*(list + 1)).id, list[1].last[2], list[1].name, make(5).id);
}`
    expect(output(source)).toBe('2 8 4.5 cd 5')
  })

  it('can point to themselves', () => {
    const source = `struct Node { int value; struct Node *next; };
int main() {
  struct Node b = {2, NULL};
  struct Node a = {1, &b};
  int sum = 0;
  for (struct Node *n = &a; n != NULL; n = n->next) sum += n->value;
  printf("%d", sum);
}`
    expect(output(source)).toBe('3')
  })

  it('have gaps on a 32-bit chip and not on the Uno', () => {
    const before = 'struct S { uint8_t a; uint32_t b; uint8_t c; };'
    expect(print('sizeof(struct S)', before)).toBe('12')
    expect(print('sizeof(struct S)', before, 'uno')).toBe('6')
  })

  it('say what is wrong', () => {
    expect(failure(`${POINT}int main() { struct Point a; a.z = 1; }`)).toEqual(['unknown', 2])
    expect(failure(`${POINT}int main() { struct Point a; return a.x; }`)).toEqual(['uninitialized', 2])
    expect(failure(`${POINT}int main() { struct Point *a = NULL; return a->x; }`)).toEqual(['null', 2])
    expect(failure(`${POINT}int main() { struct Point a[2]; a[2].x = 1; }`)).toEqual(['bounds', 2])
    expect(failure('int main() { int a = 1; return a.x; }')).toEqual(['type', 1])
  })

  it('show their fields to the student', () => {
    const machine = new Machine(parse(`${POINT}struct Point a = {1, 2};\nint main() { a.x = 5; return 0; }`))
    while (machine.next().kind !== 'end');
    expect(machine.view().at(-1)!.variables[0]).toMatchObject({ name: 'a', type: 'Point', value: '{x: 5, y: 2}' })
  })
})

describe('interrupts', () => {
  const sketch = (loop: string, isr = 'count++;', mode = 'FALLING') => `volatile int count = 0;
void onPress() { ${isr} }
void setup() {
  pinMode(2, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(2), onPress, ${mode});
}
void loop() { ${loop} }`
  const press: InputEvent[] = [{ at: 100, pin: 2, value: 0 }, { at: 110, pin: 2, value: 1 }, { at: 700, pin: 2, value: 0 }, { at: 705, pin: 2, value: 1 }]
  const count = (source: string, board: BoardId = 'uno') => checkProgram({ source, board, inputs: press, goal: {}, runMs: 1500 }).machine?.global('count')

  it('run even while the program waits', () => {
    expect(count(sketch('delay(1000);'))).toBe(2)
    expect(count(sketch('delay(1000);', 'count++;', 'CHANGE'), 'esp32')).toBe(4)
  })

  it('wait while they are turned off, and remember one change', () => {
    expect(count(sketch('noInterrupts(); delay(1200); interrupts(); delay(1000);'))).toBe(1)
  })

  it('leave the delay as long as it was', () => {
    const source = sketch('digitalWrite(13, !digitalRead(13)); delay(500);').replace('pinMode(2,', 'pinMode(13, OUTPUT); pinMode(2,')
    expect(checkProgram({ source, inputs: press, goal: { blink: { pin: 13, on: 500, off: 500 } } }).ok).toBe(true)
  })

  it('cannot use delay, nor pins without one', () => {
    expect(checkProgram({ source: sketch('delay(1000);', 'delay(5);'), inputs: press, goal: {} }).error?.code).toBe('isr')
    expect(checkProgram({ source: sketch('').replaceAll('(2', '(5'), goal: {} }).error?.code).toBe('pin')
  })
})
