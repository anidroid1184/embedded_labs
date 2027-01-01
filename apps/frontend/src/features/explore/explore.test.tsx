import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { LocaleProvider } from '@/shared/i18n'
import { EXPERIMENT_GROUPS } from './catalog'
import { averageCurrent, baudError, countPresses, crc8, pidResponse, schedule, sum8, thermostat, topicMatches, uartReceive, warmDay } from './models'
import { WIDGETS } from './widgets'

// jsdom does not know media queries
beforeAll(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
})
afterEach(cleanup)
const ids = EXPERIMENT_GROUPS.flatMap(({ items }) => items.map(({ id }) => id))

describe('experiments', () => {
  it.each(ids)('%s draws and starts with its goal pending', (id) => {
    const Widget = WIDGETS[id]
    render(<LocaleProvider><Widget /></LocaleProvider>)
    expect(screen.getByTestId('explore-goal').className).not.toContain('is-done')
    expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity/)
  })
})

describe('the models behind them', () => {
  it('counts one press once the wait is longer than the bounces', () => {
    expect([0, 1.3, 5].map(countPresses)).toEqual([4, 2, 1])
  })

  it('receives the letter with a good clock and not with a bad one', () => {
    expect(uartReceive(0x41, 2)).toMatchObject({ value: 0x41, frameOk: true })
    const bad = uartReceive(0x41, 10)
    expect(bad.value !== 0x41 || !bad.frameOk).toBe(true)
  })

  it('knows the standard CRC-8 check value', () => {
    expect(crc8([...'123456789'].map((char) => char.charCodeAt(0)))).toBe(0xf4)
  })

  it('can fool the sum but not the CRC', () => {
    const [before, after] = [[0x4b, 0x32, 0x91], [0x4a, 0x33, 0x91]]
    expect(sum8(after)).toBe(sum8(before))
    expect(crc8(after)).not.toBe(crc8(before))
  })

  it('lets a high priority task in only with preemption', () => {
    const tasks = [{ id: 'fast', every: 10, takes: 2, priority: 2 }, { id: 'slow', every: 40, takes: 15, priority: 1 }]
    expect(schedule(tasks, true, 80).worst.fast).toBe(0)
    expect(schedule(tasks, false, 80).worst.fast).toBeGreaterThan(3)
  })

  it('needs the integral to remove the last error, and can reach the goal', () => {
    const left = (values: number[]) => Math.abs(60 - values.at(-1)!)
    expect(left(pidResponse(3, 0, 0))).toBeGreaterThan(3)
    const good = pidResponse(8, 0.5, 12)
    expect(left(good)).toBeLessThan(1)
    expect(Math.max(...good)).toBeLessThan(62)
  })

  it('switches less with two limits', () => {
    const day = warmDay()
    expect(thermostat(day, 26, 26).clicks).toBeGreaterThan(4)
    expect(thermostat(day, 26, 24).clicks).toBe(2)
  })

  it('follows the MQTT filters', () => {
    expect(topicMatches('home/#', 'home/room/temp')).toBe(true)
    expect(topicMatches('home/+/temp', 'home/room/temp')).toBe(true)
    expect(topicMatches('home/+/temp', 'home/door')).toBe(false)
    expect(topicMatches('home/door', 'home/door/lock')).toBe(false)
  })

  it('adds up battery and baud rate', () => {
    expect(averageCurrent(80, 6, 0, 60)).toBeCloseTo(8)
    expect(baudError(36e6, 115200)).toMatchObject({ divider: 20 })
  })
})
