import { useState } from 'react'

import { Cell, Choice, Draw, Explore, Field, Slider, Text, Trace } from '../kit'
import { BOUNCES, baudError, countPresses, noise, uartReceive } from '../models'
import { AMBER, CYAN, GREEN, LINE, MUTED, RED, square, useClock, useSay } from '../tools'

export function Bounce() {
  const say = useSay()
  const [wait, setWait] = useState(0)
  const presses = countPresses(wait)
  const x = (ms: number) => 16 + ms * 7.3
  const edges = BOUNCES.flatMap(([from, to]): Array<[number, number]> => [[x(from) + 12, 20], [x(from) + 12, 75], [x(Math.min(to, 40)) + 12, 75], ...(to < 40 ? [[x(to) + 12, 20] as [number, number]] : [])])
  return (
    <Explore
      controls={<Slider label={say('Esperar a que esté quieto', 'Wait for it to stay still')} value={wait} min={0} max={30} show={`${wait} ms`} onChange={setWait} />}
      facts={[[say('Pulsaciones contadas', 'Presses counted'), String(presses)], [say('Aviso a los', 'Reported after'), `${(7.2 + wait).toFixed(0)} ms`]]}
      isBad={presses > 1}
      note={
        presses > 1
          ? say(`Presionaste una vez y el programa contó ${presses}. El metal rebota durante unos milisegundos.`, `You pressed once and the program counted ${presses}. The metal bounces for a few milliseconds.`)
          : wait < 10
            ? say('Aquí ya cuenta una, pero otro botón puede rebotar más. Deja margen.', 'It counts one here, but another button may bounce longer. Leave some margin.')
            : say('Una sola pulsación, con margen. Nadie nota una demora de 20 ms.', 'A single press, with margin. Nobody notices a 20 ms delay.')
      }
      goal={say('Cuenta una sola pulsación con 10 ms de margen o más.', 'Count a single press with 10 ms of margin or more.')}
      reached={wait >= 10}
    >
      <Draw height={125} label={say('Señal de un botón que rebota', 'Signal of a bouncing button')}>
        {wait > 0 ? <rect className="explore__bar" x={x(7.2) + 12} y={14} width={wait * 7.3} height={68} fill={CYAN} opacity={0.18} /> : null}
        <Trace points={[[6, 20], ...edges]} color={presses > 1 ? RED : GREEN} />
        <path d={`M${x(7.2 + wait) + 12} 10V92`} stroke={CYAN} strokeWidth={2} strokeDasharray="4 3" />
        {[0, 10, 20, 30, 40].map((ms) => <Text key={ms} x={x(ms) + 12} y={112} anchor="middle" mono size={11} color={MUTED}>{ms}</Text>)}
      </Draw>
    </Explore>
  )
}

export function Pwm() {
  const say = useSay()
  const clock = useClock()
  const [duty, setDuty] = useState(50)
  const [hz, setHz] = useState(2)
  const slow = hz === 2
  const cycles = slow ? 3 : hz === 50 ? 5 : 9
  const phase = slow ? (clock.time / 500) % 1 : (clock.time / 1400) % 1
  const light = slow ? Number(phase < duty / 100) : duty / 100
  const points = Array.from({ length: cycles * 2 + 4 }, (_, index) => index).flatMap((index): Array<[number, number]> => {
    const at = Math.floor(index / 2) + (index % 2 ? duty / 100 : 0) - phase
    const x = Math.max(16, Math.min(236, 16 + (at / cycles) * 220))
    const [before, after] = index % 2 ? [18, 92] : [92, 18]
    if (duty === 0) return [[x, 92]]
    if (duty === 100) return [[x, 18]]
    return [[x, before], [x, after]]
  })
  return (
    <Explore
      clock={clock}
      controls={
        <>
          <Slider label={say('Ciclo de trabajo', 'Duty cycle')} value={duty} min={0} max={100} show={`${duty} %`} onChange={setDuty} />
          <Choice label={say('Frecuencia', 'Frequency')} options={[[2, '2 Hz'], [50, '50 Hz'], [1000, '1 kHz']]} value={hz} onChange={setHz} />
        </>
      }
      facts={[[say('Voltaje medio', 'Average voltage'), `${(duty * 0.05).toFixed(2)} V`], [say('Un ciclo dura', 'One cycle takes'), `${1000 / hz} ms`]]}
      note={
        slow
          ? say('A 2 Hz ves cómo parpadea.', 'At 2 Hz you can see it blink.')
          : say('Ya parpadea tan rápido que el ojo solo ve el promedio. El dibujo va en cámara lenta.', 'It blinks so fast that the eye only sees the average. The drawing is in slow motion.')
      }
      goal={say('Consigue 1.25 V de media sin que se vea parpadear.', 'Get a 1.25 V average with no visible blinking.')}
      reached={duty === 25 && !slow}
    >
      <Draw height={118} label={say('Señal PWM y el LED que enciende', 'PWM signal and the LED it lights')}>
        <path d={`M16 ${92 - duty * 0.74}H236`} stroke={AMBER} strokeWidth={2} strokeDasharray="5 4" />
        <Trace points={points} />
        <Text x={16} y={111} size={11} color={AMBER}>{say('promedio', 'average')}</Text>
        <circle cx={288} cy={56} r={38} fill={GREEN} opacity={light * 0.3} />
        <circle cx={288} cy={56} r={24} fill={GREEN} fillOpacity={0.08 + light * 0.92} stroke={GREEN} strokeWidth={2} />
      </Draw>
    </Explore>
  )
}

export function Adc() {
  const say = useSay()
  const [bits, setBits] = useState(3)
  const [samples, setSamples] = useState(20)
  const steps = 2 ** bits
  const signal = (t: number) => 0.5 + 0.42 * Math.sin(t * Math.PI * 6)
  const y = (level: number) => 112 - level * 100
  const points = Array.from({ length: samples }, (_, index): Array<[number, number]> => {
    const level = Math.min(steps - 1, Math.floor(signal(index / samples) * steps)) / steps
    return [[28 + (index / samples) * 300, y(level)], [28 + ((index + 1) / samples) * 300, y(level)]]
  }).flat()
  const size = 3300 / steps
  const few = samples < 12
  return (
    <Explore
      controls={
        <>
          <Slider label={say('Bits del ADC', 'ADC bits')} value={bits} min={1} max={12} onChange={setBits} />
          <Slider label={say('Muestras', 'Samples')} value={samples} min={4} max={120} onChange={setSamples} />
        </>
      }
      facts={[[say('Escalones', 'Steps'), String(steps)], [say('Cada escalón', 'Each step'), size >= 10 ? `${size.toFixed(0)} mV` : `${size.toFixed(1)} mV`]]}
      isBad={few}
      note={
        few
          ? say('Muy pocas muestras: la señal leída ya no se parece a la real.', 'Too few samples: what you read no longer looks like the real signal.')
          : say('Los bits hacen más finos los escalones hacia arriba. Las muestras los hacen más cortos hacia los lados.', 'Bits make the steps finer up and down. Samples make them shorter side to side.')
      }
      goal={say('Copia la curva con escalones de menos de 5 mV y 60 muestras o más.', 'Copy the curve with steps under 5 mV and 60 samples or more.')}
      reached={size < 5 && samples >= 60}
    >
      <Draw height={125} label={say('Señal real y señal leída', 'Real signal and the reading')}>
        <Trace points={Array.from({ length: 101 }, (_, i): [number, number] => [28 + i * 3, y(signal(i / 100))])} color={MUTED} width={1.5} />
        <Trace points={points} color={few ? RED : GREEN} />
        <Text x={2} y={18} size={11} color={MUTED}>3.3</Text>
        <Text x={10} y={116} size={11} color={MUTED}>0</Text>
      </Draw>
    </Explore>
  )
}

export function Average() {
  const say = useSay()
  const clock = useClock()
  const [size, setSize] = useState(1)
  const shift = Math.floor(clock.time / 70)
  const raw = (n: number) => 512 + (Math.floor(n / 70) % 2 ? 110 : -60) + noise(n) * 45
  const mean = (n: number) => Array.from({ length: size }, (_, i) => raw(n + 200 - i)).reduce((sum, value) => sum + value, 0) / size
  const y = (value: number) => 120 - (value - 380) * 0.37
  const at = (values: (n: number) => number) => Array.from({ length: 100 }, (_, i): [number, number] => [10 + i * 3.2, y(values(shift + i))])
  return (
    <Explore
      clock={clock}
      controls={<Slider label={say('Lecturas que promedias', 'Readings you average')} value={size} min={1} max={40} onChange={setSize} />}
      facts={[[say('Ruido', 'Noise'), `± ${(45 / Math.sqrt(size)).toFixed(0)}`], [say('Demora', 'Delay'), say(`${Math.floor(size / 2)} lecturas`, `${Math.floor(size / 2)} readings`)]]}
      isBad={size > 24}
      note={
        size > 24
          ? say('La línea es muy lisa, pero llega tarde cuando el valor cambia de verdad.', 'The line is very smooth, but it lags when the value really changes.')
          : say('Más lecturas quitan ruido. También hacen que la respuesta llegue más tarde.', 'More readings remove noise. They also make the answer arrive later.')
      }
      goal={say('Baja el ruido a ± 15 o menos sin pasar de 6 lecturas de demora.', 'Bring the noise to ± 15 or less with a delay of at most 6 readings.')}
      reached={size >= 9 && size <= 13}
    >
      <Draw height={130} label={say('Lecturas con ruido y su promedio', 'Noisy readings and their average')}>
        <Trace points={at((n) => raw(n + 200))} color={MUTED} width={1} />
        <Trace points={at(mean)} color={size > 24 ? RED : GREEN} width={3} />
      </Draw>
    </Explore>
  )
}

export function Timer() {
  const say = useSay()
  const clock = useClock()
  const [prescaler, setPrescaler] = useState(1024)
  const [top, setTop] = useState(255)
  const period = ((top + 1) * prescaler) / 16000
  const phase = (clock.time / 1600) % 1
  const height = ((top + 1) / 256) * 78
  const points = Array.from({ length: 5 }, (_, n): Array<[number, number]> => [[16 + (n - phase) * 80, 98], [16 + (n + 1 - phase) * 80, 98 - height], [16 + (n + 1 - phase) * 80, 98]]).flat()
  return (
    <Explore
      clock={clock}
      controls={
        <>
          <Choice label="Prescaler" options={[[1, '1'], [8, '8'], [64, '64'], [256, '256'], [1024, '1024']]} value={prescaler} onChange={setPrescaler} />
          <Slider label={say('Cuenta hasta (OCR)', 'Counts up to (OCR)')} value={top} min={1} max={255} onChange={setTop} />
        </>
      }
      facts={[[say('Un paso cada', 'One tick every'), `${prescaler / 16} µs`], [say('Interrupción cada', 'Interrupt every'), `${period.toFixed(3)} ms`]]}
      note={say(
        `(${top} + 1) pasos × ${prescaler} ÷ 16 MHz = ${period.toFixed(3)} ms. Se suma 1 porque el cero también cuenta.`,
        `(${top} + 1) ticks × ${prescaler} ÷ 16 MHz = ${period.toFixed(3)} ms. The + 1 is there because zero counts too.`,
      )}
      goal={say('Consigue una interrupción exacta cada 1 ms, como millis().', 'Get an interrupt exactly every 1 ms, like millis().')}
      reached={period === 1}
    >
      <Draw height={120} label={say('El contador sube y vuelve a cero', 'The counter climbs and goes back to zero')}>
        <svg x={16} y={0} width={308} height={120} viewBox="16 0 308 120">
          <path d={`M16 ${98 - height}H324`} stroke={AMBER} strokeWidth={1.5} strokeDasharray="5 4" />
          <Trace points={points} />
          {Array.from({ length: 5 }, (_, n) => <path key={n} d={`M${16 + (n + 1 - phase) * 80} 104v10`} stroke={CYAN} strokeWidth={3} />)}
        </svg>
        <path d="M16 98H324" stroke={LINE} />
        <Text x={320} y={Math.max(12, 92 - height)} anchor="end" mono size={11} color={AMBER}>OCR = {top}</Text>
      </Draw>
    </Explore>
  )
}

const EVENTS = [70, 230, 310, 520, 690, 850]

export function Irq() {
  const say = useSay()
  const clock = useClock()
  const [loop, setLoop] = useState(160)
  const [byIrq, setByIrq] = useState(false)
  const PULSE = 30
  const checks = Array.from({ length: Math.ceil(1000 / loop) }, (_, index) => index * loop)
  const caught = EVENTS.filter((at) => byIrq || checks.some((check) => check >= at && check <= at + PULSE))
  const x = (ms: number) => 14 + ms * 0.312
  const now = (clock.time / 4) % 1000
  return (
    <Explore
      clock={clock}
      controls={
        <>
          <Slider label={say('Cada vuelta del loop tarda', 'Each turn of the loop takes')} value={loop} min={10} max={400} step={10} show={`${loop} ms`} onChange={setLoop} />
          <Choice label={say('El pulso se atiende', 'The pulse is handled')} options={[[false, say('Preguntando', 'By asking')], [true, say('Con interrupción', 'By interrupt')]]} value={byIrq} onChange={setByIrq} />
        </>
      }
      facts={[[say('Pulsos vistos', 'Pulses seen'), `${caught.length} / ${EVENTS.length}`]]}
      isBad={caught.length < EVENTS.length}
      note={
        byIrq
          ? say('El chip deja lo que hace, atiende el pulso y vuelve. Da igual cuánto tarde el loop.', 'The chip drops what it is doing, handles the pulse and comes back. The length of the loop does not matter.')
          : say('El programa solo mira el pin al comenzar cada vuelta. Si el pulso cae en medio, no lo ve.', 'The program only looks at the pin when each turn starts. If the pulse falls in between, it misses it.')
      }
      goal={say('Con un loop de 200 ms o más, no pierdas ningún pulso.', 'With a loop of 200 ms or more, miss no pulse.')}
      reached={loop >= 200 && caught.length === EVENTS.length}
    >
      <Draw height={130} label={say('Pulsos y momentos en que el programa mira', 'Pulses and the moments the program looks')}>
        <Text x={14} y={14} size={11} color={MUTED}>{say('pulsos', 'pulses')}</Text>
        {EVENTS.map((at) => <rect key={at} x={x(at)} y={22} width={PULSE * 0.312 + 3} height={28} rx={2} fill={caught.includes(at) ? GREEN : RED} />)}
        <path d="M14 50H326" stroke={LINE} />
        <Text x={14} y={74} size={11} color={MUTED}>{say('vueltas del loop', 'turns of the loop')}</Text>
        {checks.map((at, index) => <rect key={at} x={x(at)} y={82} width={Math.max(1, Math.min(loop, 1000 - at) * 0.312 - 1.5)} height={24} fill={index % 2 ? '#1f4f5c' : '#17414c'} stroke={CYAN} strokeWidth={0.5} />)}
        {byIrq ? EVENTS.map((at) => <rect key={at} x={x(at)} y={78} width={5} height={32} fill={AMBER} />) : null}
        <path d={`M${x(now)} 16V114`} stroke="var(--ink)" strokeWidth={1.5} />
      </Draw>
    </Explore>
  )
}

export function Uart() {
  const say = useSay()
  const clock = useClock()
  const [text, setText] = useState('A')
  const [error, setError] = useState(0)
  const code = (text || 'A').charCodeAt(0) & 0xff
  const { value, frameOk, samples } = uartReceive(code, error)
  const ok = value === code && frameOk
  const frame = [1, 0, ...Array.from({ length: 8 }, (_, i) => (code >> i) & 1), 1, 1]
  const slot = 27
  const head = ((clock.time / 300) % 13) * slot
  const shown = value > 32 && value < 127 ? String.fromCharCode(value) : '?'
  return (
    <Explore
      clock={clock}
      controls={
        <>
          <Field label={say('Letra que envías', 'Letter you send')} value={text} max={1} onChange={(next) => setText(next.replace(/[^\x21-\x7e]/g, ''))} />
          <Slider label={say('El reloj del receptor se atrasa', 'The receiver clock is off by')} value={error} min={-15} max={15} show={`${error} %`} onChange={setError} />
        </>
      }
      facts={[[say('Enviado', 'Sent'), `${text || 'A'} (${code})`], [say('Recibido', 'Received'), frameOk ? `${shown} (${value})` : say('trama rota', 'broken frame')]]}
      isBad={!ok}
      note={
        ok
          ? say('Cada punto es el momento en que el receptor mira. Todos caen dentro de su bit.', 'Each dot is a moment when the receiver looks. They all fall inside their bit.')
          : say('El error se suma bit a bit. Al final de la trama el receptor ya mira el bit de al lado.', 'The error adds up bit by bit. By the end of the frame the receiver looks at the next bit.')
      }
      goal={say('Encuentra cuánto error hace falta para que llegue mal.', 'Find how much error it takes for it to arrive wrong.')}
      reached={!ok}
    >
      <Draw height={120} label={say('Trama UART y momentos de lectura', 'UART frame and the sampling moments')}>
        {['', 'S', '0', '1', '2', '3', '4', '5', '6', '7', 'P', ''].map((name, index) => (
          <g key={index}>
            <path d={`M${8 + index * slot} 14V84`} stroke={LINE} />
            <Text x={8 + (index + 0.5) * slot} y={106} anchor="middle" mono size={11} color={name === 'S' || name === 'P' ? AMBER : MUTED}>{name}</Text>
          </g>
        ))}
        <Trace points={square(frame, 8, 24, slot * 12, 50)} />
        {samples.map((at, index) => <circle key={index} cx={8 + (at + 1) * slot} cy={49} r={4} fill={Math.floor(at) === index ? CYAN : RED} />)}
        <rect x={8 + Math.min(head, slot * 12)} y={16} width={Math.max(0, slot * 12 - head)} height={66} fill="var(--bg)" opacity={clock.playing ? 0.55 : 0} />
      </Draw>
    </Explore>
  )
}

export function ClockTree() {
  const say = useSay()
  const clock = useClock()
  const [times, setTimes] = useState(2)
  const [divider, setDivider] = useState(1)
  const core = 8 * times
  const bus = core / divider
  const { divider: whole, percent } = baudError(bus * 1e6, 115200)
  const bad = core > 72 || bus > 36
  const flow = { strokeDasharray: '7 5', strokeDashoffset: -clock.time / 30 }
  return (
    <Explore
      clock={clock}
      controls={
        <>
          <Slider label={say('El PLL multiplica por', 'The PLL multiplies by')} value={times} min={2} max={16} show={`× ${times}`} onChange={setTimes} />
          <Choice label={say('Divisor del bus', 'Bus divider')} options={[[1, '÷ 1'], [2, '÷ 2'], [4, '÷ 4']]} value={divider} onChange={setDivider} />
        </>
      }
      facts={[[say('Error del UART a 115200', 'UART error at 115200'), `${percent.toFixed(2)} %`], [say('Divisor del UART', 'UART divider'), String(whole)]]}
      isBad={bad}
      note={
        core > 72
          ? say('El procesador de este STM32F103 llega a 72 MHz. Más arriba puede fallar.', 'The processor in this STM32F103 reaches 72 MHz. Above that it can fail.')
          : bus > 36
            ? say('El bus lento APB1 no puede pasar de 36 MHz. Divide más.', 'The slow APB1 bus cannot go over 36 MHz. Divide more.')
            : say('Todos los relojes salen del mismo cristal. Si cambias uno, cambia la velocidad de los periféricos que cuelgan de él.', 'Every clock comes from the same crystal. Change one and the peripherals below it change speed.')
      }
      goal={say('Lleva el procesador a 72 MHz sin pasar el límite del bus.', 'Bring the processor to 72 MHz within the bus limit.')}
      reached={core === 72 && !bad}
    >
      <Draw height={140} label={say('Árbol de relojes', 'Clock tree')}>
        <path d="M84 40H112" stroke={CYAN} strokeWidth={3} {...flow} />
        <path d="M178 40H206" stroke={core > 72 ? RED : GREEN} strokeWidth={3} {...flow} />
        <path d="M266 62V94" stroke={bus > 36 ? RED : AMBER} strokeWidth={3} {...flow} />
        <Cell x={8} y={18} w={76} h={44} color={CYAN}>8 MHz</Cell>
        <Cell x={112} y={18} w={66} h={44}>PLL ×{times}</Cell>
        <Cell x={206} y={18} w={126} h={44} size={16} color={core > 72 ? RED : GREEN}>CPU {core} MHz</Cell>
        <Cell x={206} y={94} w={126} h={36} size={14} color={bus > 36 ? RED : AMBER}>APB1 {bus} MHz</Cell>
        <Text x={46} y={80} anchor="middle" size={11} color={MUTED}>{say('cristal', 'crystal')}</Text>
      </Draw>
    </Explore>
  )
}
