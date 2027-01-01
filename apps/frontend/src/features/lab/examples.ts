import type { BoardId } from '@/shared/minic'

type Text = { es: string; en: string }
export type AsmExample = { id: string; name: Text; source: string }
export type CodeExample = { id: string; name: Text; board?: BoardId; source: string }

export const ASM_EXAMPLES: AsmExample[] = [
  {
    id: 'sum',
    name: { es: 'Sumar de 1 a 10', en: 'Add 1 to 10' },
    source: `main:
    mov  r0, #0        @ total
    mov  r1, #10       @ counter
next:
    add  r0, r0, r1
    subs r1, r1, #1    @ s: update the flags
    bne  next          @ until r1 is 0`,
  },
  {
    id: 'leds',
    name: { es: 'LEDs que corren', en: 'Running LEDs' },
    source: `.equ PORT, 0x40010000
main:
    ldr  r0, =PORT
    mov  r1, #0xFF
    str  r1, [r0, #0]  @ DIR: all outputs
    mov  r2, #1
next:
    str  r2, [r0, #4]  @ OUT
    lsl  r2, r2, #1
    cmp  r2, #0x100
    bne  next
    mov  r2, #0x81
    str  r2, [r0, #4]`,
  },
  {
    id: 'array',
    name: { es: 'El mayor de una lista', en: 'Largest in a list' },
    source: `.data
values: .word 12, 45, 7, 99, 23
best:   .word 0
.text
main:
    ldr  r0, =values
    mov  r1, #5
    mov  r2, #0        @ best so far
next:
    ldr  r3, [r0], #4  @ read and move on
    cmp  r3, r2
    ble  skip
    mov  r2, r3
skip:
    subs r1, r1, #1
    bne  next
    ldr  r0, =best
    str  r2, [r0]`,
  },
  {
    id: 'function',
    name: { es: 'Funciones y pila', en: 'Functions and stack' },
    source: `main:
    mov  r0, #5
    bl   factorial     @ r0 = 5!
    b    end

factorial:
    cmp  r0, #1
    ble  one
    push {r0, lr}      @ save n and the way back
    sub  r0, r0, #1
    bl   factorial
    pop  {r1, lr}
    mul  r0, r0, r1
    bx   lr
one:
    mov  r0, #1
    bx   lr
end:
    nop`,
  },
]

export const CODE_EXAMPLES: CodeExample[] = [
  {
    id: 'blink',
    name: { es: 'Parpadeo en Arduino', en: 'Arduino blink' },
    board: 'uno',
    source: `void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  Serial.println("on");
  delay(500);
  digitalWrite(LED_BUILTIN, LOW);
  Serial.println("off");
  delay(500);
}`,
  },
  {
    id: 'lights',
    name: { es: 'Semáforo', en: 'Traffic light' },
    board: 'uno',
    source: `const int RED = 12;
const int YELLOW = 8;
const int GREEN = 4;

void show(int red, int yellow, int green, int ms) {
  digitalWrite(RED, red);
  digitalWrite(YELLOW, yellow);
  digitalWrite(GREEN, green);
  delay(ms);
}

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(YELLOW, OUTPUT);
  pinMode(GREEN, OUTPUT);
}

void loop() {
  show(HIGH, LOW, LOW, 1500);
  show(LOW, LOW, HIGH, 1500);
  show(LOW, HIGH, LOW, 600);
}`,
  },
  {
    id: 'fade',
    name: { es: 'Botón y brillo en ESP32', en: 'ESP32 button and dimmer' },
    board: 'esp32',
    source: `const int BUTTON = 4;
const int KNOB = 34;
const int LED = 18;
const int LIGHT = 23;

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);
  pinMode(LIGHT, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int knob = analogRead(KNOB);          // 0 to 4095
  analogWrite(LED, knob / 16);          // 0 to 255
  digitalWrite(LIGHT, !digitalRead(BUTTON));
  delay(20);
}`,
  },
  {
    id: 'interrupt',
    name: { es: 'Interrupción y struct', en: 'Interrupt and struct' },
    board: 'uno',
    source: `struct Counter {
  int total;
  unsigned long last;  // when the last press came
};

volatile struct Counter presses = {0, 0};

void onPress() {
  if (millis() - presses.last < 20) return;  // still bouncing
  presses.total++;
  presses.last = millis();
}

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  pinMode(13, OUTPUT);
  attachInterrupt(digitalPinToInterrupt(2), onPress, FALLING);
}

void loop() {
  digitalWrite(13, !digitalRead(13));
  Serial.println(presses.total);
  delay(1000);  // hold the button: it counts even during the delay
}`,
  },
  {
    id: 'c',
    name: { es: 'C puro: bits de un número', en: 'Plain C: bits of a number' },
    source: `#include <stdio.h>
#include <stdint.h>

int count_ones(uint8_t value) {
  int ones = 0;
  while (value) {
    ones += value & 1;
    value >>= 1;
  }
  return ones;
}

int main(void) {
  uint8_t samples[] = {0x00, 0x0F, 0xA5, 0xFF};
  for (int i = 0; i < 4; i++) {
    printf("0x%02X has %d ones\\n", samples[i], count_ones(samples[i]));
  }
  return 0;
}`,
  },
]
