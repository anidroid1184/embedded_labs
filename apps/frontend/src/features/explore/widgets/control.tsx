import { useMemo, useState } from 'react'

import { Act, Cell, Draw, Explore, Row, Slider, Text, Trace } from '../kit'
import { pidResponse, thermostat, warmDay } from '../models'
import { AMBER, CYAN, GREEN, LINE, MUTED, RED, useClock, useSay } from '../tools'

export function HBridge() {
  const say = useSay()
  const clock = useClock()
  const [on, setOn] = useState([false, false, false, false])
  const [seen, setSeen] = useState<number[]>([])
  const state = ([a, b, c, d]: boolean[]) => {
    if ((a && c) || (b && d)) return 'short'
    if (a && d) return 'right'
    if (b && c) return 'left'
    return (a && b) || (c && d) ? 'brake' : 'free'
  }
  const now = state(on)
  const turn = now === 'right' ? 1 : now === 'left' ? -1 : 0
  const press = (index: number) => {
    const next = on.map((value, i) => (i === index ? !value : value))
    const went = state(next)
    setOn(next)
    if (went === 'right' || went === 'left') setSeen([...new Set([...seen, went === 'right' ? 1 : -1])])
  }
  const names = ['Q1', 'Q2', 'Q3', 'Q4']
  const spots = [[80, 36], [260, 36], [80, 124], [260, 124]]
  return (
    <Explore
      clock={clock}
      controls={<Row>{names.map((name, index) => <Act key={name} on={on[index]} onClick={() => press(index)}>{name}</Act>)}</Row>}
      isBad={now === 'short'}
      note={
        {
          short: say('Cortocircuito: la corriente va de la pila a tierra sin pasar por el motor. En la vida real esto quema los transistores.', 'Short circuit: the current goes from the battery to ground without crossing the motor. In real life this burns the transistors.'),
          right: say('La corriente cruza el motor de izquierda a derecha.', 'The current crosses the motor from left to right.'),
          left: say('La corriente cruza el motor al revés, y gira al otro lado.', 'The current crosses the motor backwards, and it turns the other way.'),
          brake: say('Los dos lados del motor están unidos: frena.', 'Both sides of the motor are tied together: it brakes.'),
          free: say('Ningún camino completo: el motor gira libre hasta parar.', 'No complete path: the motor coasts to a stop.'),
        }[now]
      }
      goal={say('Haz girar el motor en los dos sentidos.', 'Turn the motor both ways.')}
      reached={seen.length === 2}
    >
      <Draw height={165} label={say('Puente H con cuatro transistores', 'H bridge with four transistors')}>
        <path d="M80 8H260M80 8V152M260 8V152M80 152H260M80 80H260" stroke={LINE} strokeWidth={3} fill="none" />
        <Text x={170} y={22} anchor="middle" size={11} color={RED}>+12 V</Text>
        <Text x={170} y={146} anchor="middle" size={11} color={MUTED}>GND</Text>
        {now === 'short' ? <path d={on[0] && on[2] ? 'M80 8V152' : 'M260 8V152'} stroke={RED} strokeWidth={6} /> : null}
        {turn ? <path d={turn > 0 ? 'M80 8V80H260V152' : 'M260 8V80H80V152'} fill="none" stroke={CYAN} strokeWidth={4} strokeDasharray="8 6" strokeDashoffset={-clock.time / 25} /> : null}
        {spots.map(([x, y], index) => <Cell key={index} x={x - 20} y={y - 14} w={40} h={28} color={on[index] ? GREEN : MUTED} fill={on[index] ? '#0c3a1a' : undefined}>{names[index]}</Cell>)}
        <circle cx={170} cy={80} r={28} fill="var(--bg-elevated)" stroke={AMBER} strokeWidth={2.5} />
        <path d="M170 56V104M146 80H194" stroke={AMBER} strokeWidth={4} transform={`rotate(${(turn * clock.time) / 5} 170 80)`} />
      </Draw>
    </Explore>
  )
}

export function Servo() {
  const say = useSay()
  const [pulse, setPulse] = useState(1)
  const angle = Math.round(((pulse - 0.5) / 2) * 180)
  const width = pulse * 14
  return (
    <Explore
      controls={<Slider label={say('Ancho del pulso', 'Pulse width')} value={pulse} min={0.5} max={2.5} step={0.05} show={`${pulse.toFixed(2)} ms`} onChange={setPulse} />}
      facts={[[say('Ángulo', 'Angle'), `${angle}°`], [say('Se repite cada', 'Repeats every'), '20 ms']]}
      note={say('El servo mide cuánto dura el pulso, no el promedio. Cada modelo tiene sus límites: algunos van de 1 a 2 ms.', 'The servo measures how long the pulse lasts, not the average. Each model has its limits: some go from 1 to 2 ms.')}
      goal={say('Deja el brazo en el centro, a 90°.', 'Put the arm in the middle, at 90°.')}
      reached={angle === 90}
    >
      <Draw height={140} label={say('Servo y el pulso que lo mueve', 'Servo and the pulse that moves it')}>
        <Trace points={[[10, 100], ...[10, 150].flatMap((x): Array<[number, number]> => [[x, 100], [x, 50], [x + width, 50], [x + width, 100]]), [200, 100]]} />
        <Text x={80} y={122} anchor="middle" size={11} color={MUTED}>20 ms</Text>
        <rect x={228} y={92} width={90} height={38} rx={5} fill="var(--bg-elevated)" stroke={CYAN} strokeWidth={2} />
        <g className="explore__slide" style={{ transform: `translate(273px, 92px) rotate(${angle - 90}deg)` }}>
          <path d="M0 0V-62" stroke={GREEN} strokeWidth={9} strokeLinecap="round" />
        </g>
        <circle cx={273} cy={92} r={8} fill={CYAN} />
      </Draw>
    </Explore>
  )
}

export function Pid() {
  const say = useSay()
  const [p, setP] = useState(1)
  const [i, setI] = useState(0)
  const [d, setD] = useState(0)
  const values = useMemo(() => pidResponse(p, i, d), [p, i, d])
  const over = Math.max(0, Math.max(...values) - 60)
  const error = Math.max(...values.slice(-60).map((value) => Math.abs(60 - value)))
  const y = (value: number) => 140 - (value - 15) * 1.7
  return (
    <Explore
      controls={
        <>
          <Slider label={say('P: el error de ahora', 'P: the error now')} value={p} min={0} max={20} step={0.5} onChange={setP} />
          <Slider label={say('I: el error acumulado', 'I: the error piled up')} value={i} min={0} max={2} step={0.05} onChange={setI} />
          <Slider label={say('D: qué tan rápido cambia', 'D: how fast it changes')} value={d} min={0} max={20} step={0.5} onChange={setD} />
        </>
      }
      facts={[[say('Se pasa por', 'Overshoot'), `${over.toFixed(1)} °C`], [say('Error al final', 'Final error'), `${error.toFixed(1)} °C`]]}
      isBad={over > 6 || error > 3}
      note={
        over > 6
          ? say('Llega con demasiado impulso y se pasa. Baja I o P, o sube D para frenar antes.', 'It arrives with too much push and overshoots. Lower I or P, or raise D to brake earlier.')
          : error > 3
            ? say('Solo con P siempre falta un poco: al acercarse, también empuja menos. I suma ese faltante.', 'With P alone it always falls short: as it gets close it also pushes less. I adds up what is missing.')
            : say('Llega, se queda y casi no se pasa.', 'It arrives, stays and barely overshoots.')
      }
      goal={say('Llega a 60 °C con menos de 1 °C de error y sin pasarte más de 2 °C.', 'Reach 60 °C with less than 1 °C of error and no more than 2 °C of overshoot.')}
      reached={error < 1 && over < 2}
    >
      <Draw height={150} label={say('Temperatura del horno durante un minuto', 'Oven temperature over one minute')}>
        <path d={`M28 ${y(60)}H334`} stroke={AMBER} strokeWidth={1.5} strokeDasharray="5 4" />
        <Text x={2} y={y(60) + 4} size={11} color={AMBER}>60°</Text>
        <Text x={2} y={y(20) + 4} size={11} color={MUTED}>20°</Text>
        <Text x={334} y={147} anchor="end" size={11} color={MUTED}>60 s</Text>
        <path d="M28 8V138H334" fill="none" stroke={LINE} />
        <Trace points={values.filter((_, index) => index % 5 === 0).map((value, index): [number, number] => [28 + index * 2.55, Math.max(6, y(value))])} color={over > 6 ? RED : GREEN} />
      </Draw>
    </Explore>
  )
}

export function Hysteresis() {
  const say = useSay()
  const [gap, setGap] = useState(0)
  const day = useMemo(() => warmDay(), [])
  const { states, clicks } = thermostat(day, 26, 26 - gap)
  const y = (value: number) => 110 - (value - 19) * 8.6
  return (
    <Explore
      controls={<Slider label={say('Distancia entre los dos límites', 'Gap between the two limits')} value={gap} min={0} max={6} step={0.5} show={`${gap} °C`} onChange={setGap} />}
      facts={[[say('Cambios del relé', 'Relay switches'), String(clicks)], [say('Enciende / apaga', 'On / off at'), `26 / ${26 - gap} °C`]]}
      isBad={clicks > 4}
      note={
        clicks > 4
          ? say('Con los límites tan juntos, el ruido del sensor enciende y apaga el ventilador sin parar.', 'With the limits this close, sensor noise switches the fan on and off all the time.')
          : say('Para apagar tiene que bajar de verdad. El ruido ya no alcanza para cambiar el relé.', 'To switch off it must really cool down. Noise is no longer enough to flip the relay.')
      }
      goal={say('Que el relé cambie solo 2 veces, con la menor distancia que puedas.', 'Make the relay switch only twice, with the smallest gap you can.')}
      reached={clicks <= 2}
    >
      <Draw height={155} label={say('Temperatura y estado del ventilador', 'Temperature and fan state')}>
        <rect className="explore__bar" x={10} y={y(26)} width={324} height={gap * 8.6} fill={AMBER} opacity={0.15} />
        <path d={`M10 ${y(26)}H334`} stroke={RED} strokeWidth={1.5} strokeDasharray="5 4" />
        <path d={`M10 ${y(26 - gap)}H334`} stroke={CYAN} strokeWidth={1.5} strokeDasharray="5 4" />
        <Trace points={day.map((value, minute): [number, number] => [10 + minute * 2.72, y(value)])} color="var(--ink)" width={1.8} />
        {states.map((on, minute) => <rect key={minute} x={10 + minute * 2.72} y={128} width={2.9} height={16} fill={on ? GREEN : 'var(--bg-elevated)'} />)}
      </Draw>
    </Explore>
  )
}

const DOOR = ['CLOSED', 'OPENING', 'OPEN', 'CLOSING']

export function Door() {
  const say = useSay()
  const [state, setState] = useState(0)
  const [moves, setMoves] = useState(0)
  const [ignored, setIgnored] = useState(false)
  const events = [say('Llega alguien', 'Someone arrives'), say('Tope superior', 'Top switch'), say('Pasan 5 s', '5 s go by'), say('Tope inferior', 'Bottom switch')]
  const happen = (event: number) => {
    // A person in front of a closing door opens it again
    const next = event === state ? (state + 1) % 4 : event === 0 && state === 3 ? 1 : null
    setIgnored(next === null)
    if (next === null) return
    setState(next)
    setMoves(next === 1 && state === 3 ? 1 : moves + 1)
  }
  const spots = [[50, 40], [150, 40], [150, 120], [50, 120]]
  const open = [0, 0.5, 1, 0.5][state]
  return (
    <Explore
      controls={<Row>{events.map((name, index) => <Act key={name} onClick={() => happen(index)}>{name}</Act>)}</Row>}
      facts={[[say('Estado', 'State'), DOOR[state]]]}
      note={
        ignored
          ? say(`En ${DOOR[state]} ese evento no hace nada. Así el programa no se confunde.`, `In ${DOOR[state]} that event does nothing. That keeps the program from getting confused.`)
          : state === 3
            ? say('Si llega alguien mientras cierra, vuelve a abrir. Una máquina de estados hace visible ese caso.', 'If someone arrives while it closes, it opens again. A state machine makes that case visible.')
            : say('El mismo evento hace cosas distintas según el estado.', 'The same event does different things depending on the state.')
      }
      goal={say('Da una vuelta completa hasta volver a CLOSED.', 'Go all the way around back to CLOSED.')}
      reached={state === 0 && moves >= 4}
    >
      <Draw height={160} label={say('Cuatro estados y la puerta', 'Four states and the door')}>
        <path d="M84 40H116M150 58V102M116 120H84M50 102V58" stroke={MUTED} strokeWidth={2} />
        <path d="M110 35l7 5l-7 5M145 96l5 7l5-7M90 115l-7 5l7 5M45 64l5-7l5 7" stroke={MUTED} strokeWidth={2} fill="none" />
        {spots.map(([x, y], index) => <Cell key={index} x={x - 38} y={y - 18} w={76} h={36} size={12} color={index === state ? GREEN : LINE} fill={index === state ? '#0c3a1a' : undefined}>{DOOR[index]}</Cell>)}
        <rect x={228} y={18} width={92} height={120} fill="#05070a" stroke={CYAN} strokeWidth={3} />
        <rect className="explore__bar" x={231} y={21} width={86} height={114 * (1 - open)} fill={AMBER} opacity={0.75} />
      </Draw>
    </Explore>
  )
}

export function Watchdog() {
  const say = useSay()
  const clock = useClock()
  const [hungAt, setHungAt] = useState<number | null>(null)
  const [dog, setDog] = useState(false)
  const LIMIT = 3000
  const passed = hungAt === null ? 0 : clock.time - hungAt
  const wasReset = dog && passed > LIMIT
  const hung = hungAt !== null && !wasReset
  const count = hung ? Math.min(passed, LIMIT) : clock.time % 700
  return (
    <Explore
      clock={clock}
      controls={
        <Row>
          <Act on={dog} onClick={() => { setDog(!dog); setHungAt(null) }}>Watchdog {dog ? 'ON' : 'OFF'}</Act>
          <Act disabled={hung} onClick={() => setHungAt(clock.time)}>{say('Colgar el programa', 'Hang the program')}</Act>
          {hung && !dog ? <Act onClick={() => setHungAt(null)}>{say('Desconectar y conectar', 'Unplug and plug in')}</Act> : null}
        </Row>
      }
      isBad={hung}
      note={
        hung
          ? dog
            ? say('El programa dejó de avisar. El contador sigue subiendo…', 'The program stopped checking in. The counter keeps rising…')
            : say('Colgado para siempre, hasta que alguien vaya a desconectarlo.', 'Hung forever, until someone goes and unplugs it.')
          : wasReset
            ? say('El contador llegó al límite y el chip se reinició solo.', 'The counter reached its limit and the chip reset itself.')
            : dog
              ? say('El programa pone el contador en cero en cada vuelta.', 'The program sets the counter back to zero on each turn.')
              : say('Sin watchdog nadie vigila al programa.', 'Without a watchdog nobody watches the program.')
      }
      goal={say('Cuelga el programa y deja que se recupere solo.', 'Hang the program and let it recover alone.')}
      reached={wasReset}
    >
      <Draw height={100} label={say('Contador del watchdog', 'Watchdog counter')}>
        <Cell x={10} y={26} w={96} h={46} color={hung ? RED : GREEN}>{hung ? say('colgado', 'hung') : 'loop()'}</Cell>
        <rect x={130} y={34} width={190} height={30} rx={4} fill="var(--bg-elevated)" stroke={dog ? CYAN : LINE} />
        {dog ? <rect x={130} y={34} width={(count / LIMIT) * 190} height={30} rx={4} fill={hung ? RED : CYAN} opacity={0.8} /> : null}
        <Text x={320} y={84} anchor="end" size={11} color={MUTED}>{say('límite: 3 s', 'limit: 3 s')}</Text>
      </Draw>
    </Explore>
  )
}
