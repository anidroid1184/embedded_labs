import { useState } from 'react'

import { Act, Cell, Choice, Draw, Explore, Row, Text, Trace } from '../kit'
import { crc8, sum8 } from '../models'
import { AMBER, CYAN, GREEN, LINE, MUTED, RED, bitsOf, hex, square, useClock, useSay } from '../tools'

const [MAIN, SENSOR] = [0xa5, 0x3c]

export function Spi() {
  const say = useSay()
  const [pulses, setPulses] = useState(0)
  const ring = [...bitsOf(MAIN), ...bitsOf(SENSOR)]
  const moved = [...ring.slice(pulses), ...ring.slice(0, pulses)]
  const owner = (index: number) => ((index + pulses) % 16 < 8 ? CYAN : AMBER)
  return (
    <Explore
      controls={
        <Row>
          <Act disabled={pulses === 8} onClick={() => setPulses(pulses + 1)}>{say('Pulso de reloj', 'Clock pulse')}</Act>
          <Act disabled={pulses === 0} onClick={() => setPulses(0)}>{say('Reiniciar', 'Reset')}</Act>
        </Row>
      }
      facts={[[say('Pulsos', 'Pulses'), `${pulses} / 8`]]}
      note={
        pulses === 8
          ? say('Con 8 pulsos se intercambiaron los bytes completos. En SPI, para leer también hay que enviar algo.', 'With 8 pulses the full bytes changed places. In SPI you must send something in order to read.')
          : say('Los dos registros forman un anillo. En cada pulso sale un bit por MOSI y entra otro por MISO.', 'The two registers form a ring. On each pulse one bit leaves through MOSI and another arrives through MISO.')
      }
      goal={say('Intercambia los dos bytes completos.', 'Swap the two full bytes.')}
      reached={pulses === 8}
    >
      <Draw height={180} label={say('Dos registros de desplazamiento en anillo', 'Two shift registers in a ring')}>
        {[0, 1].map((side) => (
          <g key={side}>
            <Text x={34} y={side ? 166 : 24} color={side ? AMBER : CYAN}>{side ? 'Sensor' : say('Controlador', 'Controller')}</Text>
            {moved.slice(side * 8, side * 8 + 8).map((bit, index) => (
              <Cell key={index} x={34 + index * 34} y={side ? 116 : 34} w={31} h={31} size={15} color={owner(side * 8 + index)}>{bit}</Cell>
            ))}
          </g>
        ))}
        <path d="M34 49H14V131H34" fill="none" stroke={GREEN} strokeWidth={2} />
        <path d="M303 131H326V49H303" fill="none" stroke={GREEN} strokeWidth={2} />
        <path d="M9 94l5 8l5-8M321 88l5-8l5 8" fill="none" stroke={GREEN} strokeWidth={2} />
        <Text x={24} y={94} mono size={11} color={GREEN}>MOSI</Text>
        <Text x={316} y={94} mono size={11} color={GREEN} anchor="end">MISO</Text>
        <Trace points={square(Array.from({ length: 16 }, (_, index) => (index < pulses * 2 ? index % 2 : 0)), 90, 80, 160, 20)} color={MUTED} width={2} />
      </Draw>
    </Explore>
  )
}

const DEVICES = new Map([[0x3c, 'OLED'], [0x68, 'RTC']])

export function I2c() {
  const say = useSay()
  const clock = useClock()
  const [address, setAddress] = useState(0x20)
  const [start, setStart] = useState(0)
  const answers = DEVICES.has(address)
  const bits = [...bitsOf(address, 7), 0, answers ? 0 : 1]
  const sent = Math.min(11, Math.floor((clock.time - start) / 350))
  const slot = 27
  const names = ['S', ...['6', '5', '4', '3', '2', '1', '0'].map((n) => `A${n}`), 'W', 'ACK', 'P']
  const sda: Array<[number, number]> = [[8, 24], [20, 24], [20, 54]]
  const scl: Array<[number, number]> = [[8, 76], [28, 76], [28, 104]]
  bits.forEach((bit, index) => {
    const x = 8 + (index + 1) * slot
    sda.push([x, bit ? 24 : 54], [x + slot, bit ? 24 : 54])
    scl.push([x + 7, 104], [x + 7, 76], [x + 20, 76], [x + 20, 104])
  })
  const end = 8 + 10 * slot
  sda.push([end, 54], [end + 16, 54], [end + 16, 24], [end + 30, 24])
  scl.push([end + 8, 104], [end + 8, 76], [end + 30, 76])
  const done = sent >= 10
  return (
    <Explore
      clock={clock}
      controls={
        <Choice
          label={say('Llamar a', 'Call')}
          options={[0x20, 0x3c, 0x50, 0x68].map((value) => [value, hex(value)])}
          value={address}
          onChange={(next) => { setAddress(next); setStart(clock.time) }}
        />
      }
      facts={[[say('Respuesta', 'Answer'), done ? (answers ? `ACK (${DEVICES.get(address)})` : 'NACK') : '…']]}
      isBad={done && !answers}
      note={
        !done
          ? say('Todos en el bus escuchan la dirección. SDA solo cambia mientras SCL está abajo.', 'Everyone on the bus listens to the address. SDA only changes while SCL is low.')
          : answers
            ? say(`El ${DEVICES.get(address)} reconoció su dirección y bajó la línea: ese 0 es el ACK.`, `The ${DEVICES.get(address)} recognized its address and pulled the line low: that 0 is the ACK.`)
            : say('Nadie bajó la línea. O la dirección está mal, o el aparato no está conectado.', 'Nobody pulled the line low. Either the address is wrong or the device is not connected.')
      }
      goal={say('Encuentra un aparato que responda.', 'Find a device that answers.')}
      reached={done && answers}
    >
      <Draw height={135} label={say('Líneas SDA y SCL', 'SDA and SCL lines')}>
        <defs>
          <clipPath id="i2c-sent"><rect x={0} y={0} width={8 + sent * slot + 24} height={135} /></clipPath>
        </defs>
        {names.map((name, index) => <Text key={name} x={8 + (index + 0.5) * slot} y={126} anchor="middle" mono size={10} color={name === 'ACK' ? (answers ? GREEN : RED) : MUTED}>{name}</Text>)}
        <rect x={8 + 9 * slot} y={16} width={slot} height={94} fill={answers ? GREEN : RED} opacity={done ? 0.2 : 0.06} />
        <g clipPath="url(#i2c-sent)">
          <Trace points={sda} color={GREEN} />
          <Trace points={scl} color={CYAN} />
        </g>
        <Text x={334} y={14} anchor="end" mono size={11} color={GREEN}>SDA</Text>
        <Text x={334} y={70} anchor="end" mono size={11} color={CYAN}>SCL</Text>
      </Draw>
    </Explore>
  )
}

const MESSAGE = [0x4b, 0x32, 0x91]

export function Crc() {
  const say = useSay()
  const [bytes, setBytes] = useState(MESSAGE)
  const changed = bytes.some((byte, index) => byte !== MESSAGE[index])
  const sumOk = sum8(bytes) === sum8(MESSAGE)
  const crcOk = crc8(bytes) === crc8(MESSAGE)
  const seen = (ok: boolean) => (!changed ? say('todo bien', 'all good') : ok ? say('no lo nota', 'does not notice') : say('detecta el error', 'finds the error'))
  return (
    <Explore
      controls={<Row><Act disabled={!changed} onClick={() => setBytes(MESSAGE)}>{say('Reparar el mensaje', 'Repair the message')}</Act></Row>}
      facts={[[say('Suma', 'Sum'), `${hex(sum8(bytes))}: ${seen(sumOk)}`], ['CRC-8', `${hex(crc8(bytes))}: ${seen(crcOk)}`]]}
      isBad={changed && sumOk}
      note={
        changed && sumOk
          ? say('Un cambio compensó al otro y la suma quedó igual. El mensaje malo pasaría como bueno.', 'One change made up for the other and the sum stayed the same. The bad message would pass as good.')
          : say('Toca los bits para dañar el mensaje, como haría el ruido del cable.', 'Tap the bits to damage the message, as noise on the wire would.')
      }
      goal={say('Cambia dos bits de forma que la suma no lo note y el CRC sí.', 'Change two bits so that the sum does not notice and the CRC does.')}
      reached={changed && sumOk && !crcOk}
    >
      {bytes.map((byte, row) => (
        <div className="explore__bits" key={row}>
          {bitsOf(byte).map((bit, index) => {
            const mask = 1 << (7 - index)
            const isWrong = ((byte ^ MESSAGE[row]) & mask) !== 0
            return (
              <button
                key={index}
                type="button"
                className={`${bit ? 'is-on' : ''}${isWrong ? ' is-wrong' : ''}`}
                aria-label={`byte ${row}, bit ${7 - index}: ${bit}`}
                onClick={() => setBytes(bytes.map((item, i) => (i === row ? item ^ mask : item)))}
              >
                {bit}
              </button>
            )
          })}
        </div>
      ))}
    </Explore>
  )
}

export function Dma() {
  const say = useSay()
  const clock = useClock()
  const [dma, setDma] = useState(false)
  const at = Math.floor(clock.time / 220) % 20
  const copied = Math.min(16, at)
  const busy = !dma && copied < 16
  return (
    <Explore
      clock={clock}
      controls={<Choice label={say('Quién copia', 'Who copies')} options={[[false, 'CPU'], [true, 'DMA']]} value={dma} onChange={setDma} />}
      facts={[[say('Copiados', 'Copied'), `${copied} / 16`], ['CPU', busy ? say('ocupada', 'busy') : say('libre', 'free')]]}
      isBad={busy}
      note={
        dma
          ? say('El DMA mueve los datos solo y avisa con una interrupción al terminar. Mientras, la CPU hace otra cosa o duerme.', 'The DMA moves the data alone and raises an interrupt when it finishes. Meanwhile the CPU does something else, or sleeps.')
          : say('La CPU lee y escribe cada byte. Mientras copia no hace nada más.', 'The CPU reads and writes each byte. While it copies it does nothing else.')
      }
      goal={say('Copia los 16 bytes con la CPU libre.', 'Copy the 16 bytes while the CPU is free.')}
      reached={dma && copied === 16}
    >
      <Draw height={165} label={say('Datos que pasan de un periférico a la memoria', 'Data going from a peripheral to memory')}>
        <Text x={10} y={18} color={MUTED}>UART</Text>
        <Text x={10} y={156} color={MUTED}>RAM</Text>
        {Array.from({ length: 16 }, (_, index) => (
          <g key={index}>
            <rect x={10 + index * 20} y={26} width={17} height={22} rx={3} fill={index < copied ? 'var(--bg-elevated)' : CYAN} stroke={LINE} />
            <rect x={10 + index * 20} y={118} width={17} height={22} rx={3} fill={index < copied ? GREEN : 'var(--bg-elevated)'} stroke={LINE} />
          </g>
        ))}
        {copied < 16 ? <path d={`M${18 + copied * 20} 50V116`} stroke={dma ? AMBER : RED} strokeWidth={3} strokeDasharray="6 4" strokeDashoffset={-clock.time / 20} /> : null}
        <Cell x={60} y={66} w={90} h={34} color={busy ? RED : GREEN}>CPU {busy ? '100%' : '0%'}</Cell>
        <Cell x={190} y={66} w={90} h={34} color={dma ? AMBER : LINE} ink={dma ? undefined : MUTED}>DMA</Cell>
      </Draw>
    </Explore>
  )
}
