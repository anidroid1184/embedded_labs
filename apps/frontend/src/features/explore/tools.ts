import { useEffect, useState } from 'react'

import { useLocale } from '@/shared/i18n'
import { usePrefersReducedMotion } from '@/shared/usePrefersReducedMotion'

export const GREEN = 'var(--primary)'
export const CYAN = 'var(--cyan)'
export const AMBER = 'var(--amber)'
export const RED = '#ff6b6b'
export const MUTED = 'var(--muted)'
export const LINE = 'var(--line)'

/** The texts of an experiment live next to its drawing, in both languages. */
export type Say = (es: string, en: string) => string

export function useSay(): Say {
  const { locale } = useLocale()
  return (es, en) => (locale === 'es' ? es : en)
}

export type Clock = {
  /** Milliseconds of animation. */
  time: number
  playing: boolean
  toggle: () => void
  step: () => void
}

const FRAME_MS = 33
const STEP_MS = 250

/** Moves the drawings. Starts stopped for people who asked for less motion. */
export function useClock(): Clock {
  const reduced = usePrefersReducedMotion()
  const [chosen, setChosen] = useState<boolean | null>(null)
  const [time, setTime] = useState(0)
  const playing = chosen ?? !reduced

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let id = requestAnimationFrame(function tick(now) {
      const passed = now - last
      if (passed >= FRAME_MS) {
        last = now
        // After a hidden tab, do not jump ahead
        setTime((before) => before + Math.min(passed, 100))
      }
      id = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(id)
  }, [playing])

  return {
    time,
    playing,
    toggle: () => setChosen(!playing),
    step: () => setTime((before) => before + STEP_MS),
  }
}

export type Point = [x: number, y: number]

export const line = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

/** A square signal, one level per slot. */
export function square(levels: number[], x: number, y: number, width: number, height: number): Point[] {
  const slot = width / levels.length
  return levels.flatMap((level, index): Point[] => {
    const at = y + height * (1 - level)
    return [[x + slot * index, at], [x + slot * (index + 1), at]]
  })
}

/** Where something that goes round a closed path is. From 0 to 1. */
export function along(points: Point[], progress: number): Point {
  const lengths = points.map(([x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length]
    return Math.hypot(nextX - x, nextY - y)
  })
  let left = (((progress % 1) + 1) % 1) * lengths.reduce((sum, length) => sum + length, 0)
  for (const [index, length] of lengths.entries()) {
    if (left <= length) {
      const [x, y] = points[index]
      const [nextX, nextY] = points[(index + 1) % points.length]
      return [x + ((nextX - x) * left) / length, y + ((nextY - y) * left) / length]
    }
    left -= length
  }
  return points[0]
}

export const hex = (value: number, digits = 2) => `0x${value.toString(16).toUpperCase().padStart(digits, '0')}`
export const bitsOf = (value: number, width = 8) => Array.from({ length: width }, (_, i) => (value >> (width - 1 - i)) & 1)
