import { useSyncExternalStore } from 'react'

const KEY = 'embedded_labs_sound'
const VOLUME = 0.04

/** Square waves, like a buzzer on a pin: [frequency in Hz, start and length in seconds]. */
const SOUNDS = {
  right: [
    [660, 0, 0.08],
    [990, 0.08, 0.12],
  ],
  wrong: [[165, 0, 0.18]],
  done: [
    [523, 0, 0.1],
    [659, 0.1, 0.1],
    [784, 0.2, 0.1],
    [1047, 0.3, 0.22],
  ],
  reward: [
    [784, 0, 0.09],
    [1175, 0.09, 0.09],
    [1568, 0.18, 0.2],
  ],
} satisfies Record<string, Array<[number, number, number]>>

let context: AudioContext | undefined
const listeners = new Set<() => void>()

const isOn = () => localStorage.getItem(KEY) !== 'off'

export function playSound(name: keyof typeof SOUNDS): void {
  if (!isOn() || typeof AudioContext === 'undefined') return
  context ??= new AudioContext()
  void context.resume()
  for (const [frequency, start, length] of SOUNDS[name]) {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const from = context.currentTime + start
    oscillator.type = 'square'
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(VOLUME, from)
    gain.gain.exponentialRampToValueAtTime(0.0001, from + length)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(from)
    oscillator.stop(from + length)
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSound() {
  const on = useSyncExternalStore(subscribe, isOn)
  function toggle() {
    localStorage.setItem(KEY, on ? 'off' : 'on')
    for (const listener of listeners) listener()
    playSound('right')
  }
  return { on, toggle }
}
