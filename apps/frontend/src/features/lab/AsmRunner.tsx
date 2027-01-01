import { useState } from 'react'

import { useLocale } from '@/shared/i18n'
import {
  AsmError,
  PORT_BASE,
  RAM_BASE,
  RAM_SIZE,
  assemble,
  boot,
  checkGoal,
  hex,
  leds,
  nextLine,
  readMemory,
  run,
  step,
  type AsmGoal,
  type Cpu,
  type Program,
} from '@/shared/asm'
import { CodeEditor } from './CodeEditor'
import { CodeView } from './CodeView'
import { GoalList, type GoalRow } from './GoalList'

type AsmRunnerProps = {
  source: string
  onSourceChange?: (source: string) => void
  input?: number
  goal?: AsmGoal
  onResult?: (ok: boolean) => void
}

type Session = { program: Program; history: Cpu[] }

const KEYS = ['#', ',', '[', ']', '{', '}', ':', '=', '0x', 'r']
/** Steps back that are kept. */
const HISTORY = 400

const NAMES = ['r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10', 'r11', 'r12', 'sp', 'lr', 'pc']

/** An ARM processor you can stop, rewind and look inside. */
export function AsmRunner({ source, onSourceChange, input = 0, goal, onResult }: AsmRunnerProps) {
  const { t } = useLocale()
  const [session, setSession] = useState<Session | null>(null)
  const [error, setError] = useState<AsmError | null>(null)
  const [rows, setRows] = useState<GoalRow[] | null>(null)
  const [buttons, setButtons] = useState(input)
  const [endless, setEndless] = useState(false)
  const [decimal, setDecimal] = useState(false)

  const cpu = session?.history.at(-1)
  const before = session?.history.at(-2)
  const usesPort = /0x40010000/i.test(source)

  function stop() {
    setSession(null)
    setError(null)
    setRows(null)
    setEndless(false)
  }

  /** Runs an action and keeps the error it throws. Returns whether it went well. */
  function guard(action: () => void): boolean {
    try {
      action()
      setError(null)
      return true
    } catch (caught) {
      if (!(caught instanceof AsmError)) throw caught
      setError(caught)
      return false
    }
  }

  function start(): Session {
    const program = assemble(source)
    return { program, history: [boot(program, buttons)] }
  }

  function advance() {
    guard(() => {
      if (!session) {
        setSession(start())
        return
      }
      const last = session.history.at(-1)!
      if (last.halted) return
      const next = step(session.program, { ...last, port: { ...last.port, in: buttons } })
      setSession({ ...session, history: [...session.history.slice(-HISTORY), next] })
    })
  }

  function runAll() {
    setRows(null)
    const fine = guard(() => {
      const fresh = start()
      const { cpu: last, end } = run(fresh.program, fresh.history[0])
      setSession({ ...fresh, history: [fresh.history[0], last] })
      setEndless(end === 'limit')
      if (!goal) return
      const checks = checkGoal(goal, fresh.program, last)
      const show = (value: number, name: string) =>
        name === 'LEDs' ? value.toString(2).padStart(8, '0') : value < 1000 ? String(value) : hex(value)
      setRows(
        checks.map(({ name, expected, actual, ok }) => ({
          name, ok, expected: show(expected, name), actual: show(actual, name),
        })),
      )
      onResult?.(checks.every(({ ok }) => ok))
    })
    if (!fine) onResult?.(false)
  }

  const show = (value: number, index: number) => (decimal && index < 13 ? String(value | 0) : hex(value))

  // Words worth showing: the data, and what is on the stack
  const dataWords = session ? Math.ceil(session.program.data.length / 4) : 0
  const sp = cpu?.regs[13] ?? RAM_BASE + RAM_SIZE
  const stackWords = Math.min(12, (RAM_BASE + RAM_SIZE - sp) / 4)
  const addresses = [
    ...Array.from({ length: Math.min(16, dataWords) }, (_, i) => RAM_BASE + i * 4),
    ...Array.from({ length: Math.max(0, Math.floor(stackWords)) }, (_, i) => sp + i * 4),
  ]
  const labelAt = (address: number) =>
    Object.entries(session?.program.labels ?? {}).find(([, value]) => value === address)?.[0]

  return (
    <div className="runner">
      <div className="runner__code">
        {session || !onSourceChange ? (
          <CodeView
            source={source}
            current={session && cpu ? nextLine(session.program, cpu) : null}
            error={error?.line}
          />
        ) : (
          <CodeEditor value={source} onChange={onSourceChange} keys={KEYS} errorLine={error?.line} />
        )}
        <div className="controls">
          <button type="button" className="is-main" onClick={runAll} data-testid="asm-run">
            {goal ? t('lab.runCheck') : t('lab.run')}
          </button>
          <button type="button" onClick={advance} disabled={cpu?.halted} data-testid="asm-step">
            {t('lab.step')}
          </button>
          <button
            type="button"
            disabled={!session || session.history.length < 2}
            onClick={() => session && setSession({ ...session, history: session.history.slice(0, -1) })}
          >
            {t('lab.back')}
          </button>
          <button type="button" disabled={!session && !error} onClick={stop} data-testid="asm-stop">
            {onSourceChange ? t('lab.edit') : t('player.reset')}
          </button>
        </div>
        <div className="feedback" role="status">
          {error ? (
            <p className="feedback--wrong">
              {t('lab.line', { n: error.line })} {t(`asm.error.${error.code}`, { detail: error.detail })}
            </p>
          ) : null}
          {endless ? <p className="feedback--wrong">{t('asm.endless')}</p> : null}
          {cpu?.halted && !rows && !error ? <p>{t('asm.halted', { n: cpu.steps })}</p> : null}
        </div>
        {rows ? <GoalList rows={rows} /> : null}
      </div>

      <div className="runner__state">
        <div className="runner__title">
          <h4>{t('asm.registers')}</h4>
          <button type="button" className="link-button" onClick={() => setDecimal(!decimal)}>
            {decimal ? t('asm.showHex') : t('asm.showDecimal')}
          </button>
        </div>
        <dl className="registers" data-testid="registers">
          {NAMES.map((name, index) => {
            const value = cpu?.regs[index] ?? 0
            const changed = before !== undefined && before.regs[index] !== value
            return (
              <div key={name} className={changed ? 'is-changed' : undefined}>
                <dt>{name}</dt>
                <dd>{show(value, index)}</dd>
              </div>
            )
          })}
        </dl>
        <ul className="flags" aria-label={t('asm.flags')}>
          {(['n', 'z', 'c', 'v'] as const).map((flag) => (
            <li key={flag} className={cpu?.flags[flag] ? 'is-on' : undefined} title={t(`asm.flag.${flag}`)}>
              <span aria-hidden="true">{flag.toUpperCase()}</span>
              <span className="visually-hidden">{t(`asm.flag.${flag}`)}</span>
              <strong>{cpu?.flags[flag] ? 1 : 0}</strong>
            </li>
          ))}
        </ul>
        {usesPort ? (
          <div className="port">
            <h4>{t('asm.port', { address: hex(PORT_BASE) })}</h4>
            <div className="port__leds" role="img" aria-label={`LEDs: ${(cpu ? leds(cpu) : 0).toString(2).padStart(8, '0')}`}>
              {Array.from({ length: 8 }, (_, i) => (
                <span key={i} className={`led${cpu && (leds(cpu) >> (7 - i)) & 1 ? ' is-on' : ''}`} />
              ))}
            </div>
            <div className="port__buttons" role="group" aria-label={t('asm.buttons')}>
              {[3, 2, 1, 0].map((bit) => (
                <button
                  key={bit}
                  type="button"
                  aria-pressed={((buttons >> bit) & 1) === 1}
                  onClick={() => setButtons(buttons ^ (1 << bit))}
                >
                  IN {bit}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {cpu && addresses.length > 0 ? (
          <>
            <h4>{t('asm.memory')}</h4>
            <dl className="memory">
              {addresses.map((address) => (
                <div key={address} className={address === sp ? 'is-top' : undefined}>
                  <dt>
                    {hex(address)} {labelAt(address) ?? (address === sp ? 'sp' : '')}
                  </dt>
                  <dd>{hex(readMemory(cpu, address, 4))}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : null}
      </div>
    </div>
  )
}
