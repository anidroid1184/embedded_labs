/** The calculations behind the experiments, without any drawing. */

/** A fixed wobble between -1 and 1, so every student sees the same noise. */
export const noise = (n: number) => {
  const value = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return (value - Math.floor(value)) * 2 - 1
}

const LED_DROP = 2

/** Milliamps through a red LED and its resistor. */
export const ledCurrent = (volts: number, ohms: number) => (Math.max(0, volts - LED_DROP) / ohms) * 1000

/** How long a bouncing button stays pressed each time, in milliseconds. The last one never ends. */
export const BOUNCES: Array<[from: number, to: number]> = [[0, 1.2], [2, 3.1], [4.5, 6], [7.2, Infinity]]

/** The presses a program counts if it waits for the button to stay still. */
export const countPresses = (wait: number) => BOUNCES.filter(([from, to]) => to - from > wait).length

/** What a UART receiver whose clock is off by some percent understands. */
export function uartReceive(code: number, errorPercent: number): { value: number; frameOk: boolean; samples: number[] } {
  const frame = [0, ...Array.from({ length: 8 }, (_, i) => (code >> i) & 1), 1]
  const samples = frame.map((_, index) => (index + 0.5) * (1 + errorPercent / 100))
  const seen = samples.map((at) => frame[Math.floor(at)] ?? 1)
  return {
    value: seen.slice(1, 9).reduce((sum, bit, index) => sum | (bit << index), 0),
    frameOk: seen[0] === 0 && seen[9] === 1,
    samples,
  }
}

export const sum8 = (bytes: number[]) => bytes.reduce((sum, byte) => (sum + byte) & 0xff, 0)

/** CRC-8, polynomial 0x07. */
export const crc8 = (bytes: number[]) =>
  bytes.reduce((start, byte) => {
    let crc = start ^ byte
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff
    return crc
  }, 0)

/** An oven that reacts late, controlled ten times per second for a minute. */
export function pidResponse(p: number, i: number, d: number, target = 60): number[] {
  const DT = 0.1
  let heater = 20
  let oven = 20
  let integral = 0
  let before = oven
  return Array.from({ length: 600 }, () => {
    const error = target - oven
    const wanted = p * error + i * integral - d * ((oven - before) / DT)
    const output = Math.max(0, Math.min(100, wanted))
    // Stop adding while the heater cannot give more
    if (wanted === output) integral += error * DT
    before = oven
    heater += ((20 + output - heater) / 4) * DT
    oven += ((heater - oven) / 6) * DT
    return oven
  })
}

export type Task = { id: string; every: number; takes: number; priority: number }

/** One millisecond per slot. Says which task runs and the longest wait of each one. */
export function schedule(tasks: Task[], preemptive: boolean, length: number) {
  const jobs: Array<{ task: Task; ready: number; left: number; started: boolean }> = []
  const slots: Array<string | null> = []
  const worst: Record<string, number> = Object.fromEntries(tasks.map(({ id }) => [id, 0]))
  let current: (typeof jobs)[number] | undefined
  for (let now = 0; now < length; now += 1) {
    for (const task of tasks) if (now % task.every === 0) jobs.push({ task, ready: now, left: task.takes, started: false })
    if (!current || preemptive) {
      const waiting = jobs.filter(({ left }) => left > 0)
      current = waiting.sort((a, b) => b.task.priority - a.task.priority || a.ready - b.ready)[0]
    }
    if (current && !current.started) {
      current.started = true
      worst[current.task.id] = Math.max(worst[current.task.id], now - current.ready)
    }
    slots.push(current?.task.id ?? null)
    if (current) {
      current.left -= 1
      if (current.left === 0) current = undefined
    }
  }
  return { slots, worst }
}

/** Average current in mA, for something that wakes up, works and sleeps again. */
export const averageCurrent = (activeMa: number, activeS: number, sleepUa: number, periodS: number) =>
  (activeMa * activeS + (sleepUa / 1000) * Math.max(0, periodS - activeS)) / periodS

/** A warm day with noise, one value per minute. */
export const warmDay = () =>
  Array.from({ length: 120 }, (_, minute) => 25 + 4 * Math.sin((minute / 120) * Math.PI * 2 - 0.6) + noise(minute) * 0.9)

/** A fan that turns on above a limit and off below another. */
export function thermostat(values: number[], on: number, off: number) {
  let isOn = false
  let clicks = 0
  const states = values.map((value) => {
    const next = isOn ? value >= off : value > on
    if (next !== isOn) clicks += 1
    isOn = next
    return isOn
  })
  return { states, clicks }
}

/** The rules of MQTT filters: + is one level and # is all the rest. */
export function topicMatches(filter: string, topic: string): boolean {
  const wanted = filter.split('/')
  const levels = topic.split('/')
  for (const [index, part] of wanted.entries()) {
    if (part === '#') return true
    if (levels[index] === undefined || (part !== '+' && part !== levels[index])) return false
  }
  return wanted.length === levels.length
}

/** The divider of a serial port is a whole number, so the speed is never exact. */
export function baudError(clockHz: number, baud: number) {
  const divider = Math.max(1, Math.round(clockHz / (16 * baud)))
  const real = clockHz / (16 * divider)
  return { divider, percent: ((real - baud) / baud) * 100 }
}
