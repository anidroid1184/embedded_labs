import { useState } from 'react'

import { Act, Cell, Choice, Draw, Explore, Row, Slider, Text, Trace } from '../kit'
import { ledCurrent, noise } from '../models'
import { AMBER, CYAN, GREEN, LINE, MUTED, RED, along, useClock, useSay } from '../tools'

const LOOP: Array<[number, number]> = [[50, 30], [290, 30], [290, 130], [50, 130]]

export function Ohm() {
  const say = useSay()
  const clock = useClock()
  const [volts, setVolts] = useState(5)
  const [ohms, setOhms] = useState(1000)
  const current = ledCurrent(volts, ohms)
  const burnt = current > 30
  const light = burnt ? 0 : Math.min(1, current / 20)

  return (
    <Explore
      clock={clock}
      controls={
        <>
          <Slider label={say('Voltaje de la pila', 'Battery voltage')} value={volts} min={1} max={12} show={`${volts} V`} onChange={setVolts} />
          <Slider label={say('Resistencia', 'Resistor')} value={ohms} min={50} max={2000} step={10} show={`${ohms} Ω`} onChange={setOhms} />
        </>
      }
      facts={[
        [say('Corriente', 'Current'), `${current.toFixed(1)} mA`],
        [say('Calor en la resistencia', 'Heat in the resistor'), `${((current * current * ohms) / 1000).toFixed(0)} mW`],
      ]}
      isBad={burnt}
      note={
        burnt
          ? say('Demasiada corriente: el LED se quemó. Sube la resistencia.', 'Too much current: the LED burned out. Raise the resistor.')
          : current === 0
            ? say('La pila no llega a los 2 V que necesita el LED. No pasa corriente.', 'The battery does not reach the 2 V the LED needs. No current flows.')
            : say(
                `El LED se queda con 2 V. Los otros ${volts - 2} V caen en la resistencia: ${volts - 2} V ÷ ${ohms} Ω = ${current.toFixed(1)} mA.`,
                `The LED keeps 2 V. The other ${volts - 2} V drop across the resistor: ${volts - 2} V ÷ ${ohms} Ω = ${current.toFixed(1)} mA.`,
              )
      }
      goal={say('Con una pila de 12 V, deja el LED entre 15 y 20 mA.', 'With a 12 V battery, keep the LED between 15 and 20 mA.')}
      reached={volts === 12 && current >= 15 && current <= 20}
    >
      <Draw height={165} label={say('Circuito con pila, resistencia y LED', 'Circuit with a battery, a resistor and an LED')}>
        <rect x={50} y={30} width={240} height={100} fill="none" stroke={MUTED} strokeWidth={2} />
        {burnt ? null : Array.from({ length: 12 }, (_, index) => {
          const [x, y] = along(LOOP, index / 12 + (clock.time * Math.min(current, 30)) / 90000)
          return <circle key={index} cx={x} cy={y} r={3.5} fill={current > 0 ? CYAN : LINE} />
        })}
        <Cell x={130} y={17} w={80} h={26} color={AMBER}>{ohms} Ω</Cell>
        <Cell x={22} y={62} w={56} h={36} color={CYAN}>{volts} V</Cell>
        <circle cx={290} cy={80} r={18 + light * 16} fill={RED} opacity={light * 0.35} />
        <circle cx={290} cy={80} r={15} fill={burnt ? '#222' : RED} fillOpacity={burnt ? 1 : 0.15 + light * 0.85} stroke={burnt ? MUTED : RED} strokeWidth={2} />
        {burnt ? <path d="M282 72l16 16M298 72l-16 16" stroke={RED} strokeWidth={2.5} /> : null}
        <Text x={170} y={152} anchor="middle" color={MUTED}>{say('Los puntos van más rápido con más corriente', 'The dots move faster with more current')}</Text>
      </Draw>
    </Explore>
  )
}

export function Divider() {
  const say = useSay()
  const [top, setTop] = useState(10)
  const [bottom, setBottom] = useState(10)
  const out = (5 * bottom) / (top + bottom)
  const y = (volts: number) => 150 - volts * 26

  return (
    <Explore
      controls={
        <>
          <Slider label={say('R1, arriba', 'R1, top')} value={top} min={1} max={30} show={`${top} kΩ`} onChange={setTop} />
          <Slider label={say('R2, abajo', 'R2, bottom')} value={bottom} min={1} max={30} show={`${bottom} kΩ`} onChange={setBottom} />
        </>
      }
      facts={[
        [say('Salida', 'Output'), `${out.toFixed(2)} V`],
        [say('Corriente que gasta siempre', 'Current it always uses'), `${(5 / (top + bottom)).toFixed(2)} mA`],
      ]}
      isBad={out > 3.3}
      note={
        out > 3.3
          ? say('Más de 3.3 V: este pin se puede dañar.', 'Over 3.3 V: this pin can be damaged.')
          : say(`R2 se queda con ${bottom} partes de ${top + bottom}. Por eso sale ${out.toFixed(2)} V.`, `R2 keeps ${bottom} parts out of ${top + bottom}. That gives ${out.toFixed(2)} V.`)
      }
      goal={say('Baja una señal de 5 V a un valor entre 3.0 y 3.3 V.', 'Bring a 5 V signal down to between 3.0 and 3.3 V.')}
      reached={out >= 3 && out <= 3.3}
    >
      <Draw height={170} label={say('Divisor de voltaje', 'Voltage divider')}>
        <path d="M70 15V155M70 82H150" stroke={MUTED} strokeWidth={2} />
        <Text x={82} y={20} color={RED}>5 V</Text>
        <Cell x={38} y={30} w={64} h={34} color={AMBER}>{top} kΩ</Cell>
        <Cell x={38} y={102} w={64} h={34} color={AMBER}>{bottom} kΩ</Cell>
        <Text x={82} y={165} color={MUTED}>GND</Text>
        <circle cx={70} cy={82} r={4} fill={GREEN} />
        <Text x={112} y={76} color={GREEN}>{out.toFixed(2)} V</Text>
        <rect x={220} y={y(5)} width={44} height={130} fill="var(--bg-elevated)" stroke={LINE} />
        <rect className="explore__bar" x={220} y={y(out)} width={44} height={150 - y(out)} fill={out > 3.3 ? RED : GREEN} opacity={0.75} />
        <path d={`M212 ${y(3.3)}H272`} stroke={AMBER} strokeWidth={2} strokeDasharray="5 4" />
        <Text x={276} y={y(3.3) + 4} color={AMBER}>3.3 V</Text>
      </Draw>
    </Explore>
  )
}

type Pull = 'none' | 'up' | 'down'

export function PullUp() {
  const say = useSay()
  const clock = useClock()
  const [pull, setPull] = useState<Pull>('none')
  const [pressed, setPressed] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const slot = Math.floor(clock.time / 220)
  // With a pull-down the button goes to the supply instead of ground
  const level = (at: number) => {
    if (pressed) return pull === 'down' ? 1 : 0
    return pull === 'none' ? Number(noise(at) > 0) : Number(pull === 'up')
  }
  const wave = Array.from({ length: 20 }, (_, index) => level(slot - 19 + index))
  const choose = (next: Pull, down: boolean) => {
    setPull(next)
    setPressed(down)
    if (next === 'up') setSeen([...new Set([...seen, String(down)])])
  }

  return (
    <Explore
      clock={clock}
      controls={
        <>
          <Choice<Pull>
            label={say('Resistencia', 'Resistor')}
            options={[['none', say('Ninguna', 'None')], ['up', 'Pull-up'], ['down', 'Pull-down']]}
            value={pull}
            onChange={(next) => choose(next, pressed)}
          />
          <Row>
            <Act on={pressed} onClick={() => choose(pull, !pressed)}>{pressed ? say('Soltar el botón', 'Release the button') : say('Presionar el botón', 'Press the button')}</Act>
          </Row>
        </>
      }
      facts={[[say('El pin lee', 'The pin reads'), pull === 'none' && !pressed ? '0 … 1 … ?' : String(level(slot))]]}
      isBad={pull === 'none' && !pressed}
      note={
        pull === 'none' && !pressed
          ? say('El pin está al aire: no está unido a nada y lee ruido.', 'The pin is floating: it is tied to nothing and reads noise.')
          : pull === 'up'
            ? say('Con pull-up, suelto lee 1 y presionado lee 0.', 'With a pull-up, released reads 1 and pressed reads 0.')
            : pull === 'down'
              ? say('Con pull-down, suelto lee 0 y presionado lee 1.', 'With a pull-down, released reads 0 and pressed reads 1.')
              : say('Presionado sí está claro. El problema es cuando lo sueltas.', 'Pressed is clear. The trouble starts when you let go.')
      }
      goal={say('Pon un pull-up y mira lo que lee con el botón suelto y presionado.', 'Use a pull-up and see what it reads with the button released and pressed.')}
      reached={seen.length === 2}
    >
      <Draw height={120} label={say('Lo que lee el pin en el tiempo', 'What the pin reads over time')}>
        <Text x={10} y={28} color={MUTED} mono>1</Text>
        <Text x={10} y={93} color={MUTED} mono>0</Text>
        <path d="M26 24H330M26 89H330" stroke={LINE} />
        <Trace points={wave.flatMap((bit, index): Array<[number, number]> => [[26 + index * 15.2, bit ? 24 : 89], [41.2 + index * 15.2, bit ? 24 : 89]])} color={pull === 'none' && !pressed ? RED : GREEN} />
      </Draw>
    </Explore>
  )
}

type Cap = 'none' | 'far' | 'near'

export function Decoupling() {
  const say = useSay()
  const clock = useClock()
  const [cap, setCap] = useState<Cap>('none')
  const dip = { none: 0.75, far: 0.4, near: 0.06 }[cap]
  const lowest = 3.3 - dip
  const points = Array.from({ length: 150 }, (_, index): [number, number] => {
    const phase = (index + clock.time / 25) % 50
    const fall = phase < 18 ? dip * Math.exp(-phase / 5) * Math.cos(phase / (cap === 'none' ? 2.4 : 4)) : 0
    return [26 + index * 2.04, 30 + fall * 110]
  })

  return (
    <Explore
      clock={clock}
      controls={
        <Choice<Cap>
          label={say('Condensador de 100 nF', '100 nF capacitor')}
          options={[['none', say('Sin él', 'Without it')], ['far', say('A 5 cm', '5 cm away')], ['near', say('Pegado al chip', 'Next to the chip')]]}
          value={cap}
          onChange={setCap}
        />
      }
      facts={[[say('Voltaje más bajo', 'Lowest voltage'), `${lowest.toFixed(2)} V`]]}
      isBad={lowest < 3}
      note={
        lowest < 3
          ? say('Cada vez que el chip cambia muchos pines pide corriente de golpe, y el voltaje cae tanto que se puede reiniciar.', 'Whenever the chip flips many pins it asks for a burst of current, and the voltage falls enough to reset it.')
          : say('El condensador es un depósito pequeño al lado del chip: entrega el golpe de corriente antes de que llegue el de la fuente.', 'The capacitor is a small tank beside the chip: it delivers the burst before the supply can.')
      }
      goal={say('Que el voltaje no baje de 3.2 V.', 'Keep the voltage above 3.2 V.')}
      reached={lowest > 3.2}
    >
      <Draw height={135} label={say('Voltaje del chip en el tiempo', 'Chip voltage over time')}>
        <path d="M26 63H332" stroke={AMBER} strokeDasharray="5 4" strokeWidth={1.5} />
        <Text x={332} y={126} anchor="end" color={MUTED} size={11}>{say('Modelo simplificado', 'Simplified model')}</Text>
        <Text x={2} y={34} color={MUTED} size={11}>3.3</Text>
        <Text x={2} y={67} color={AMBER} size={11}>3.0</Text>
        <Trace points={points} color={lowest < 3 ? RED : GREEN} />
      </Draw>
    </Explore>
  )
}
