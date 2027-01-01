import { useState } from 'react'

import { Act, Cell, Choice, Draw, Explore, Row, Slider, Text } from '../kit'
import { averageCurrent, schedule, type Task } from '../models'
import { AMBER, CYAN, GREEN, LINE, MUTED, RED, useClock, useSay } from '../tools'

export function RingBuffer() {
  const say = useSay()
  const [slots, setSlots] = useState<Array<string | null>>(Array(8).fill(null))
  const [head, setHead] = useState(0)
  const [tail, setTail] = useState(0)
  const [sent, setSent] = useState(0)
  const [lost, setLost] = useState(0)
  const [wrapped, setWrapped] = useState(false)
  const count = (head - tail + 8) % 8
  const push = () => {
    setSent(sent + 1)
    if (count === 7) return setLost(lost + 1)
    setSlots(slots.map((slot, index) => (index === head ? String.fromCharCode(65 + (sent % 26)) : slot)))
    setHead((head + 1) % 8)
    if (head === 7) setWrapped(true)
  }
  const pop = () => {
    setSlots(slots.map((slot, index) => (index === tail ? null : slot)))
    setTail((tail + 1) % 8)
  }
  return (
    <Explore
      controls={
        <Row>
          <Act onClick={push}>{say('Llega un byte', 'A byte arrives')}</Act>
          <Act disabled={count === 0} onClick={pop}>{say('El programa lee uno', 'The program reads one')}</Act>
        </Row>
      }
      facts={[['head', String(head)], ['tail', String(tail)], [say('Esperando', 'Waiting'), `${count} / 7`], [say('Perdidos', 'Lost'), String(lost)]]}
      isBad={count === 7}
      note={
        count === 7
          ? say('Lleno. Se deja un hueco libre para distinguir lleno de vacío, y lo que llegue ahora se pierde.', 'Full. One slot stays empty to tell full from empty, and whatever arrives now is lost.')
          : count === 0
            ? say('Vacío: head y tail están en el mismo lugar.', 'Empty: head and tail are in the same place.')
            : say('head avanza cuando llega un byte y tail cuando el programa lo lee. Al final del arreglo los dos vuelven a 0.', 'head moves when a byte arrives and tail when the program reads it. At the end of the array both go back to 0.')
      }
      goal={say('Haz que head dé la vuelta sin perder ningún byte.', 'Make head go around without losing a byte.')}
      reached={wrapped && lost === 0}
    >
      <Draw height={225} label={say('Buffer circular de 8 lugares', 'Ring buffer with 8 slots')}>
        {slots.map((slot, index) => {
          const angle = (index / 8) * Math.PI * 2 - Math.PI / 2
          const at = (r: number) => [170 + Math.cos(angle) * r, 112 + Math.sin(angle) * r]
          const [x, y] = at(70)
          const [labelX, labelY] = at(102)
          const marks = [index === head ? 'H' : '', index === tail ? 'T' : ''].filter(Boolean).join(' ')
          return (
            <g key={index}>
              <circle cx={x} cy={y} r={23} fill={slot ? '#0c3a1a' : 'var(--bg-elevated)'} stroke={slot ? GREEN : LINE} strokeWidth={2} />
              <Text x={x} y={y + 5} anchor="middle" mono size={15} color={slot ? undefined : MUTED}>{slot ?? index}</Text>
              <Text x={labelX} y={labelY + 5} anchor="middle" mono size={14} color={index === head ? CYAN : AMBER}>{marks}</Text>
            </g>
          )
        })}
        <Text x={170} y={108} anchor="middle" mono color={CYAN}>H head</Text>
        <Text x={170} y={126} anchor="middle" mono color={AMBER}>T tail</Text>
      </Draw>
    </Explore>
  )
}

const LENGTH = 80

export function Scheduler() {
  const say = useSay()
  const clock = useClock()
  const [screen, setScreen] = useState(15)
  const [preemptive, setPreemptive] = useState(false)
  const tasks: Task[] = [
    { id: 'motor', every: 10, takes: 2, priority: 3 },
    { id: 'radio', every: 20, takes: 3, priority: 2 },
    { id: 'screen', every: 40, takes: screen, priority: 1 },
  ]
  const names: Record<string, string> = { motor: say('Motor', 'Motor'), radio: 'Radio', screen: say('Pantalla', 'Screen') }
  const { slots, worst } = schedule(tasks, preemptive, LENGTH)
  const late = worst.motor > 3
  const now = (clock.time / 60) % LENGTH
  return (
    <Explore
      clock={clock}
      controls={
        <>
          <Slider label={say('Dibujar la pantalla tarda', 'Drawing the screen takes')} value={screen} min={2} max={22} show={`${screen} ms`} onChange={setScreen} />
          <Choice label={say('Turnos', 'Turns')} options={[[false, say('Cooperativo', 'Cooperative')], [true, say('RTOS con prioridades', 'RTOS with priorities')]]} value={preemptive} onChange={setPreemptive} />
        </>
      }
      facts={[[say('El motor espera hasta', 'The motor waits up to'), `${worst.motor} ms`]]}
      isBad={late}
      note={
        late
          ? say('La pantalla no suelta el procesador y el motor llega tarde.', 'The screen does not let go of the processor and the motor runs late.')
          : preemptive
            ? say('El RTOS parte el trabajo de la pantalla: lo pausa cada vez que el motor lo necesita.', 'The RTOS splits the screen work: it pauses it whenever the motor needs to run.')
            : say('Funciona porque ninguna tarea tarda mucho. Sube el tiempo de la pantalla.', 'It works because no task takes long. Raise the screen time.')
      }
      goal={say('Con 15 ms de pantalla o más, que el motor nunca espere más de 3 ms.', 'With 15 ms of screen or more, never make the motor wait over 3 ms.')}
      reached={screen >= 15 && !late}
    >
      <Draw height={135} label={say('Qué tarea corre en cada milisegundo', 'Which task runs in each millisecond')}>
        {tasks.map(({ id, every }, row) => (
          <g key={id}>
            <Text x={4} y={30 + row * 36}>{names[id]}</Text>
            <path d={`M66 ${38 + row * 36}H334`} stroke={LINE} />
            {Array.from({ length: LENGTH / every }, (_, n) => <path key={n} d={`M${66 + n * every * 3.35} ${10 + row * 36}v28`} stroke={MUTED} strokeDasharray="2 3" />)}
            {slots.map((running, ms) => (running === id ? <rect key={ms} x={66 + ms * 3.35} y={16 + row * 36} width={3.5} height={22} fill={[late ? RED : GREEN, CYAN, AMBER][row]} /> : null))}
          </g>
        ))}
        <path d={`M${66 + now * 3.35} 6V114`} stroke="var(--ink)" strokeWidth={1.5} />
        <Text x={334} y={130} anchor="end" size={11} color={MUTED}>80 ms</Text>
      </Draw>
    </Explore>
  )
}

type Worker = { step: number; copy: number | null }
const FRESH: Worker[] = [{ step: 0, copy: null }, { step: 0, copy: null }]

export function Race() {
  const say = useSay()
  const [mutex, setMutex] = useState(false)
  const [workers, setWorkers] = useState(FRESH)
  const [count, setCount] = useState(0)
  const restart = () => { setWorkers(FRESH); setCount(0) }
  const inside = (index: number) => workers[index].step > 0 && workers[index].step < 3
  const run = (index: number) => {
    const { step, copy } = workers[index]
    if (step === 2) setCount(copy!)
    setWorkers(workers.map((worker, i) => (i !== index ? worker : { step: step + 1, copy: step === 0 ? count : step === 1 ? copy! + 1 : copy })))
  }
  const finished = workers.every(({ step }) => step === 3)
  const lines = [say('leer', 'read'), say('sumar 1', 'add 1'), say('guardar', 'store')]
  return (
    <Explore
      controls={
        <>
          <Row>
            {[0, 1].map((index) => (
              <Act key={index} disabled={workers[index].step === 3 || (mutex && inside(1 - index))} onClick={() => run(index)}>
                {say(`Un paso de ${'AB'[index]}`, `One step of ${'AB'[index]}`)}
              </Act>
            ))}
            <Act onClick={restart}>{say('Reiniciar', 'Reset')}</Act>
          </Row>
          <Choice label="Mutex" options={[[false, say('Sin mutex', 'No mutex')], [true, say('Con mutex', 'With mutex')]]} value={mutex} onChange={(next) => { setMutex(next); restart() }} />
        </>
      }
      facts={[[say('Resultado', 'Result'), finished ? `${count} ${say('de', 'of')} 2` : '…']]}
      isBad={finished && count < 2}
      note={
        finished
          ? count < 2
            ? say('Las dos tareas sumaron, pero una pisó a la otra. Esto pasa una vez entre miles, y por eso cuesta tanto encontrarlo.', 'Both tasks added, but one wrote over the other. It happens once in thousands of runs, which makes it so hard to find.')
            : say('Salió bien esta vez. Prueba otro orden.', 'It went well this time. Try another order.')
          : mutex
            ? say('Mientras una tarea está en medio, la otra no puede entrar.', 'While one task is in the middle, the other cannot enter.')
            : say('count++ son tres pasos. Otra tarea puede meterse entre ellos.', 'count++ is three steps. Another task can slip in between them.')
      }
      goal={say('Sin mutex, elige un orden en el que se pierda una suma.', 'Without a mutex, pick an order that loses an addition.')}
      reached={finished && count < 2}
    >
      <Draw height={170} label={say('Dos tareas que suman al mismo contador', 'Two tasks adding to the same counter')}>
        <Cell x={130} y={56} w={80} h={54} size={24} color={finished ? (count === 2 ? GREEN : RED) : CYAN}>{count}</Cell>
        <Text x={170} y={48} anchor="middle" mono color={MUTED}>count</Text>
        {workers.map(({ step, copy }, index) => {
          const x = index ? 232 : 8
          return (
            <g key={index}>
              <Text x={x + 50} y={20} anchor="middle" size={14} color={AMBER}>{say('Tarea', 'Task')} {'AB'[index]}</Text>
              {lines.map((name, n) => <Cell key={name} x={x} y={30 + n * 34} w={100} h={28} color={n < step ? GREEN : n === step ? AMBER : LINE} ink={n < step ? MUTED : undefined}>{name}</Cell>)}
              <Text x={x + 50} y={152} anchor="middle" mono color={MUTED}>{say('copia', 'copy')}: {copy ?? '–'}</Text>
            </g>
          )
        })}
      </Draw>
    </Explore>
  )
}

const SLEEPS: Array<[number, string]> = [[20000, '20 mA'], [800, '0.8 mA'], [10, '10 µA']]

export function Battery() {
  const say = useSay()
  const clock = useClock()
  const [active, setActive] = useState(5)
  const [minutes, setMinutes] = useState(1)
  const [sleep, setSleep] = useState(20000)
  const average = averageCurrent(80, active, sleep, minutes * 60)
  const days = 2000 / average / 24
  const share = Math.max(0.02, active / (minutes * 60))
  const phase = (clock.time / 4000) % 1
  const low = 96 - Math.min(18, Math.sqrt(sleep) / 8)
  const points = Array.from({ length: 5 }, (_, n) => n - phase).flatMap((n) => [`${14 + n * 104},${low}`, `${14 + n * 104},22`, `${14 + (n + share) * 104},22`, `${14 + (n + share) * 104},${low}`])
  return (
    <Explore
      clock={clock}
      controls={
        <>
          <Slider label={say('Despierto (80 mA)', 'Awake (80 mA)')} value={active} min={0.5} max={20} step={0.5} show={`${active} s`} onChange={setActive} />
          <Slider label={say('Se despierta cada', 'Wakes up every')} value={minutes} min={1} max={60} show={`${minutes} min`} onChange={setMinutes} />
          <Choice label={say('Dormido gasta', 'Asleep it uses')} options={SLEEPS} value={sleep} onChange={setSleep} />
        </>
      }
      facts={[[say('Corriente media', 'Average current'), `${average.toFixed(average < 1 ? 3 : 1)} mA`], [say('Una pila de 2000 mAh dura', 'A 2000 mAh battery lasts'), days > 60 ? say(`${(days / 30).toFixed(0)} meses`, `${(days / 30).toFixed(0)} months`) : say(`${days.toFixed(1)} días`, `${days.toFixed(1)} days`)]]}
      isBad={days < 30}
      note={
        sleep >= 800
          ? say('Casi todo el tiempo está dormido, así que lo que gasta dormido manda. Un LED de encendido ya lo arruina.', 'It sleeps almost all the time, so the sleep current rules. Even a power LED ruins it.')
          : say('Con el sueño resuelto, lo que queda es estar despierto menos tiempo y menos veces.', 'With sleep solved, what remains is being awake for less time and less often.')
      }
      goal={say('Haz que la pila dure un año o más.', 'Make the battery last a year or more.')}
      reached={days >= 365}
    >
      <Draw height={118} label={say('Corriente en el tiempo', 'Current over time')}>
        <svg x={14} y={0} width={312} height={118} viewBox="14 0 312 118">
          <polyline points={points.join(' ')} fill="none" stroke={GREEN} strokeWidth={2.5} />
        </svg>
        <path d="M14 100H326" stroke={LINE} />
        <Text x={14} y={14} size={11} color={MUTED}>80 mA</Text>
        <Text x={326} y={114} anchor="end" size={11} color={MUTED}>{say('El dibujo no está a escala', 'Not to scale')}</Text>
      </Draw>
    </Explore>
  )
}

export function Batch() {
  const say = useSay()
  const [power, setPower] = useState(1)
  const units = Math.round(10 ** power)
  const each = 9 + 6000 / units
  const y = (cost: number) => 120 - Math.min(104, Math.log10(cost) * 36)
  return (
    <Explore
      controls={<Slider label={say('Unidades que fabricas', 'Units you make')} value={power} min={1} max={4} step={0.05} show={units.toLocaleString('en-US')} onChange={setPower} />}
      facts={[[say('Cada una cuesta', 'Each one costs'), `US$ ${each.toFixed(2)}`], [say('Parte de los gastos fijos', 'Share of the fixed costs'), `US$ ${(6000 / units).toFixed(2)}`]]}
      note={
        each > 40
          ? say('El molde, la prueba y los ensayos se pagan una vez, sean 10 o 10 000. Con pocas unidades pesan muchísimo.', 'The mold, the test jig and the lab tests are paid once, for 10 or for 10,000. With few units they weigh a lot.')
          : say('Con muchas unidades lo fijo casi desaparece. Ahora un componente de 20 centavos ya importa.', 'With many units the fixed part almost vanishes. Now a 20 cent component matters.')
      }
      goal={say('Encuentra desde cuántas unidades cada una cuesta menos de US$ 12.', 'Find how many units it takes for each one to cost under US$ 12.')}
      reached={each < 12}
    >
      <Draw height={148} label={say('Costo por unidad según la cantidad', 'Cost per unit by quantity')}>
        <path d="M30 10V120H330" fill="none" stroke={LINE} />
        <path d={`M30 ${y(9)}H330`} stroke={AMBER} strokeDasharray="5 4" />
        <Text x={34} y={y(9) + 14} size={11} color={AMBER}>{say('materiales', 'materials')}: US$ 9</Text>
        <polyline points={Array.from({ length: 61 }, (_, i) => `${30 + i * 5},${y(9 + 6000 / 10 ** (1 + i / 20))}`).join(' ')} fill="none" stroke={GREEN} strokeWidth={2.5} />
        <circle cx={30 + (power - 1) * 100} cy={y(each)} r={7} fill={CYAN} />
        {[1, 2, 3, 4].map((n) => <Text key={n} x={30 + (n - 1) * 100} y={138} anchor={n === 4 ? 'end' : 'middle'} mono size={11} color={MUTED}>{(10 ** n).toLocaleString('en-US')}</Text>)}
        <Text x={330} y={20} anchor="end" size={11} color={MUTED}>{say('Precios de ejemplo', 'Example prices')}</Text>
      </Draw>
    </Explore>
  )
}
