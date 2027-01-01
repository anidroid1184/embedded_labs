import { useEffect, useState } from 'react'

import { Act, Cell, Choice, Draw, Explore, Field, Row, Slider, Text } from '../kit'
import { topicMatches } from '../models'
import { AMBER, CYAN, GREEN, LINE, MUTED, RED, useClock, useSay } from '../tools'

const FILTERS = ['home/#', 'home/+/temp', 'home/door']
const TOPICS = ['home/room/temp', 'home/door', 'garden/temp']

export function Mqtt() {
  const say = useSay()
  const clock = useClock()
  const [sent, setSent] = useState<{ topic: string; at: number } | null>(null)
  const names = [say('Registro', 'Logger'), say('Gráfica', 'Chart'), say('Alarma', 'Alarm')]
  const progress = sent ? Math.min(2, (clock.time - sent.at) / 900) : 0
  const got = FILTERS.map((filter) => sent !== null && topicMatches(filter, sent.topic))
  const arrived = sent !== null && progress >= 2
  return (
    <Explore
      clock={clock}
      controls={<Row>{TOPICS.map((topic) => <Act key={topic} on={sent?.topic === topic} onClick={() => setSent({ topic, at: clock.time })}>{topic}</Act>)}</Row>}
      note={
        !arrived
          ? say('Elige un tema para publicar. El sensor no sabe quién lo va a recibir.', 'Pick a topic to publish. The sensor does not know who will receive it.')
          : got.some(Boolean)
            ? say(`Lo recibe: ${names.filter((_, index) => got[index]).join(', ')}. El + vale por un nivel y el # por todos los que siguen.`, `Received by: ${names.filter((_, index) => got[index]).join(', ')}. The + stands for one level and the # for all that follow.`)
            : say('Nadie estaba suscrito a ese tema. El broker lo descarta y no avisa.', 'Nobody was subscribed to that topic. The broker drops it without a word.')
      }
      isBad={arrived && !got.some(Boolean)}
      goal={say('Publica algo que reciba la alarma.', 'Publish something the alarm receives.')}
      reached={arrived && got[2]}
    >
      <Draw height={170} label={say('Un sensor, el broker y tres suscriptores', 'A sensor, the broker and three subscribers')}>
        <path d="M76 85H130" stroke={LINE} strokeWidth={2} />
        {FILTERS.map((filter, index) => {
          const y = 30 + index * 55
          const lit = arrived && got[index]
          const at = Math.max(0, progress - 1)
          return (
            <g key={filter}>
              <path d={`M194 85L232 ${y}`} stroke={lit ? GREEN : LINE} strokeWidth={2} />
              <Cell x={232} y={y - 21} w={102} h={42} color={lit ? GREEN : LINE} fill={lit ? '#0c3a1a' : undefined} />
              <Text x={283} y={y - 4} anchor="middle">{names[index]}</Text>
              <Text x={283} y={y + 12} anchor="middle" mono size={11} color={AMBER}>{filter}</Text>
              {got[index] && progress > 1 && progress < 2 ? <circle cx={194 + 38 * at} cy={85 + (y - 85) * at} r={6} fill={CYAN} /> : null}
            </g>
          )
        })}
        <Cell x={6} y={64} w={70} h={42} color={CYAN}>Sensor</Cell>
        <Cell x={130} y={60} w={64} h={50} color={AMBER}>broker</Cell>
        {sent && progress < 1 ? <circle cx={76 + 54 * progress} cy={85} r={6} fill={CYAN} /> : null}
      </Draw>
    </Explore>
  )
}

type Firmware = { name: string; good: boolean }

export function Ota() {
  const say = useSay()
  const clock = useClock()
  const [slots, setSlots] = useState<Array<Firmware | null>>([{ name: 'v1', good: true }, null])
  const [active, setActive] = useState(0)
  const [load, setLoad] = useState<{ firmware: Firmware; at: number } | null>(null)
  const [event, setEvent] = useState<'start' | 'cut' | 'updated' | 'back'>('start')
  const other = 1 - active
  const progress = load ? Math.min(1, (clock.time - load.at) / 3000) : 0
  const ready = progress === 1
  const download = (firmware: Firmware) => { setLoad({ firmware, at: clock.time }); setEvent('start') }
  const reboot = () => {
    setSlots(slots.map((slot, index) => (index === other ? load!.firmware : slot)))
    if (load!.firmware.good) setActive(other)
    setEvent(load!.firmware.good ? 'updated' : 'back')
    setLoad(null)
  }
  return (
    <Explore
      clock={clock}
      controls={
        <Row>
          {load ? (
            <>
              <Act disabled={ready} onClick={() => { setSlots(slots.map((slot, index) => (index === other ? null : slot))); setLoad(null); setEvent('cut') }}>{say('Cortar la energía', 'Cut the power')}</Act>
              <Act disabled={!ready} onClick={reboot}>{say('Reiniciar con la nueva', 'Reboot into the new one')}</Act>
            </>
          ) : (
            <>
              <Act onClick={() => download({ name: 'v2', good: true })}>{say('Descargar v2', 'Download v2')}</Act>
              <Act onClick={() => download({ name: 'v3', good: false })}>{say('Descargar v3, con un fallo', 'Download v3, with a bug')}</Act>
            </>
          )}
        </Row>
      }
      facts={[[say('Corriendo', 'Running'), `${slots[active]!.name}, slot ${'AB'[active]}`]]}
      note={
        load
          ? say('Se escribe en el otro espacio. La versión que corre no se toca.', 'It is written into the other slot. The running version is not touched.')
          : {
              start: say('Hay dos espacios: uno corre y el otro espera la próxima versión.', 'There are two slots: one runs and the other waits for the next version.'),
              cut: say('Quedó a medias, pero el aparato arranca igual: la versión anterior sigue entera.', 'It was left half done, but the device still boots: the old version is intact.'),
              updated: say('La nueva arrancó, se probó a sí misma y se confirmó.', 'The new one booted, tested itself and was confirmed.'),
              back: say('La v3 no logró confirmarse, así que el bootloader volvió sola a la versión que funcionaba.', 'v3 could not confirm itself, so the bootloader went back to the working version alone.'),
            }[event]
      }
      goal={say('Instala la versión con el fallo y mira cómo se recupera.', 'Install the buggy version and watch it recover.')}
      reached={event === 'back'}
    >
      <Draw height={130} label={say('Dos espacios de firmware', 'Two firmware slots')}>
        {[0, 1].map((index) => {
          const x = 14 + index * 164
          const filling = load && index === other
          const slot = slots[index]
          return (
            <g key={index}>
              <Text x={x} y={20} color={index === active ? GREEN : MUTED}>Slot {'AB'[index]} {index === active ? say('(corriendo)', '(running)') : ''}</Text>
              <rect x={x} y={30} width={148} height={70} rx={6} fill="var(--bg-elevated)" stroke={index === active ? GREEN : LINE} strokeWidth={2} />
              {filling ? <rect x={x + 2} y={32} width={144 * progress} height={66} rx={4} fill={CYAN} opacity={0.45} /> : null}
              <Text x={x + 74} y={74} anchor="middle" mono size={22}>{filling ? `${Math.floor(progress * 100)}%` : (slot?.name ?? '–')}</Text>
              {slot && !slot.good && !filling ? <Text x={x + 74} y={118} anchor="middle" color={RED}>{say('no arrancó', 'did not boot')}</Text> : null}
            </g>
          )
        })}
      </Draw>
    </Explore>
  )
}

/** Stages that start one after another. Some can be broken to see where it stops. */
function Chain({ stages, stopAt, time, label }: { stages: string[]; stopAt: number; time: number; label: string }) {
  const reached = Math.floor(time / 600) % (stages.length + 3)
  const row = (index: number) => Math.floor(index / 3)
  return (
    <Draw height={row(stages.length - 1) * 58 + 62} label={label}>
      {stages.map((stage, index) => {
        const isStop = index === stopAt && reached >= index
        const lit = index < Math.min(reached, stopAt)
        const x = 6 + (index % 3) * 112
        const y = 10 + row(index) * 58
        return (
          <g key={stage}>
            {index % 3 < 2 && index < stages.length - 1 ? <path d={`M${x + 96} ${y + 21}h16`} stroke={lit ? GREEN : LINE} strokeWidth={3} /> : null}
            <Cell x={x} y={y} w={96} h={42} color={isStop ? RED : lit ? GREEN : LINE} fill={isStop ? '#4a1515' : lit ? '#0c3a1a' : undefined}>{stage}</Cell>
          </g>
        )
      })}
    </Draw>
  )
}

export function SecureBoot() {
  const say = useSay()
  const clock = useClock()
  const [secure, setSecure] = useState(false)
  const [tampered, setTampered] = useState(false)
  const stages = ['ROM', 'Bootloader', 'Firmware']
  return (
    <Explore
      clock={clock}
      controls={
        <Row>
          <Act on={tampered} onClick={() => setTampered(!tampered)}>{say('Cambiar el firmware por uno falso', 'Swap in fake firmware')}</Act>
          <Act on={secure} onClick={() => setSecure(!secure)}>{say('Arranque seguro', 'Secure boot')} {secure ? 'ON' : 'OFF'}</Act>
        </Row>
      }
      isBad={tampered && !secure}
      note={
        tampered
          ? secure
            ? say('La firma no coincide con la clave pública guardada en el chip. No arranca.', 'The signature does not match the public key kept in the chip. It does not boot.')
            : say('El firmware falso corre como si nada. Nadie comprobó de dónde viene.', 'The fake firmware runs as if nothing happened. Nobody checked where it came from.')
          : say('Cada etapa comprueba la siguiente antes de darle el control. La ROM no se puede cambiar: ahí empieza la confianza.', 'Each stage checks the next one before handing over. The ROM cannot be changed: that is where trust starts.')
      }
      goal={say('Consigue que el chip rechace el firmware falso.', 'Get the chip to reject the fake firmware.')}
      reached={tampered && secure}
    >
      <Chain stages={stages} stopAt={tampered && secure ? 2 : 3} time={clock.time} label={say('Cadena de arranque', 'Boot chain')} />
    </Explore>
  )
}

export function LinuxBoot() {
  const say = useSay()
  const clock = useClock()
  const [broken, setBroken] = useState(-1)
  const stages = ['ROM', 'SPL', 'U-Boot', 'Kernel + DT', 'init', 'App']
  const clues = [
    '',
    say('Consola en silencio: la ROM no encontró el primer cargador en la tarjeta.', 'Silent console: the ROM did not find the first loader on the card.'),
    say('Ves el texto del SPL y nada más: no encontró U-Boot o falló la RAM.', 'You see the SPL text and nothing else: it did not find U-Boot, or the RAM failed.'),
    say('Se queda en "Starting kernel...": sospecha del device tree o de la consola elegida.', 'It stops at "Starting kernel...": suspect the device tree or the chosen console.'),
    say('"Kernel panic: VFS: Unable to mount root fs": falta la raíz o su driver.', '"Kernel panic: VFS: Unable to mount root fs": the root or its driver is missing.'),
    say('Linux está vivo y puedes entrar. Revisa los registros de tu servicio.', 'Linux is alive and you can log in. Check the logs of your service.'),
  ]
  const [seen, setSeen] = useState<number[]>([])
  return (
    <Explore
      clock={clock}
      controls={
        <Row>
          {stages.slice(1).map((stage, index) => (
            <Act key={stage} on={broken === index + 1} onClick={() => { setBroken(broken === index + 1 ? -1 : index + 1); setSeen([...new Set([...seen, index])]) }}>
              {say('Falla', 'Break')} {stage}
            </Act>
          ))}
        </Row>
      }
      isBad={broken > 0}
      note={broken > 0 ? clues[broken] : say('Cada etapa carga la siguiente en memoria y le da el control. Rompe una y mira qué pista deja.', 'Each stage loads the next one into memory and hands over. Break one and see the clue it leaves.')}
      goal={say('Mira la pista de tres etapas distintas.', 'See the clue of three different stages.')}
      reached={seen.length >= 3}
    >
      <Chain stages={stages} stopAt={broken > 0 ? broken : 6} time={clock.time} label={say('Arranque de Linux', 'Linux boot')} />
    </Explore>
  )
}

async function sha256(text: string): Promise<number[] | null> {
  // Browsers only offer it on secure pages
  if (!globalThis.crypto?.subtle) return null
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))]
}

const ORIGINAL = 'firmware v1'

export function Hash() {
  const say = useSay()
  const [text, setText] = useState(ORIGINAL)
  const [hashes, setHashes] = useState<{ before: number[]; now: number[] } | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let isOld = false
    void Promise.all([sha256(ORIGINAL), sha256(text)]).then(([before, now]) => {
      if (isOld) return
      if (before && now) setHashes({ before, now })
      else setFailed(true)
    })
    return () => { isOld = true }
  }, [text])
  const changed = hashes ? hashes.now.flatMap((byte, index) => Array.from({ length: 8 }, (_, bit) => ((byte ^ hashes.before[index]) >> (7 - bit)) & 1)) : []
  const count = changed.reduce((sum, bit) => sum + bit, 0)
  return (
    <Explore
      controls={<Field label={say('Cambia el texto', 'Change the text')} value={text} max={24} onChange={setText} />}
      facts={hashes ? [['SHA-256', `${hashes.now.slice(0, 6).map((byte) => byte.toString(16).padStart(2, '0')).join('')}…`], [say('Bits distintos', 'Different bits'), `${count} / 256`]] : []}
      note={
        failed
          ? say('Tu navegador solo calcula SHA-256 en páginas https.', 'Your browser only computes SHA-256 on https pages.')
          : count > 0
            ? say('Cambiaste muy poco y se movió cerca de la mitad de los bits. Así se nota hasta el cambio más pequeño.', 'You changed very little and about half of the bits moved. Even the smallest change shows.')
            : say('Es el hash real del texto. Cada cuadro es uno de sus 256 bits.', 'This is the real hash of the text. Each square is one of its 256 bits.')
      }
      goal={say('Cambia una sola letra y mira cuántos bits se mueven.', 'Change a single letter and see how many bits move.')}
      reached={count > 0}
    >
      <Draw height={92} label={say('Bits del hash que cambiaron', 'Hash bits that changed')}>
        {Array.from({ length: 256 }, (_, index) => (
          <rect key={index} className="explore__bar" x={10 + (index % 32) * 10} y={6 + Math.floor(index / 32) * 10} width={8} height={8} rx={1.5} fill={changed[index] ? AMBER : GREEN} opacity={changed[index] ? 1 : 0.35} />
        ))}
      </Draw>
    </Explore>
  )
}

export function Advertise() {
  const say = useSay()
  const clock = useClock()
  const [interval, setInterval] = useState(100)
  // About 15 µC per advertising event, over a 2 µA sleep current
  const current = 2 + 15000 / interval
  const find = (interval * 3) / 1000
  const wave = (clock.time % Math.max(300, interval)) / 900
  return (
    <Explore
      clock={clock}
      controls={<Slider label={say('Se anuncia cada', 'Advertises every')} value={interval} min={20} max={4000} step={20} show={interval < 1000 ? `${interval} ms` : `${(interval / 1000).toFixed(1)} s`} onChange={setInterval} />}
      facts={[[say('Corriente media', 'Average current'), `≈ ${current.toFixed(0)} µA`], [say('Una pila CR2032 dura', 'A CR2032 lasts'), say(`≈ ${(220000 / current / 720).toFixed(0)} meses`, `≈ ${(220000 / current / 720).toFixed(0)} months`)], [say('El teléfono lo ve en', 'The phone sees it in'), `≈ ${find.toFixed(1)} s`]]}
      note={
        interval < 300
          ? say('Aparece al instante en el teléfono, pero la pila se acaba pronto.', 'It shows up on the phone at once, but the battery runs out soon.')
          : interval > 2000
            ? say('La pila dura mucho, pero quien abre la app espera varios segundos.', 'The battery lasts long, but whoever opens the app waits several seconds.')
            : say('Un punto medio razonable para un sensor.', 'A fair middle point for a sensor.')
      }
      goal={say('Más de un año de pila y que aparezca en 3 s o menos.', 'Over a year of battery and found in 3 s or less.')}
      reached={220000 / current / 720 > 12 && find <= 3}
    >
      <Draw height={120} label={say('Un sensor que se anuncia a un teléfono', 'A sensor advertising to a phone')}>
        {wave < 1 ? [0, 1, 2].map((n) => <circle key={n} cx={70} cy={60} r={18 + wave * 190 - n * 14 > 18 ? 18 + wave * 190 - n * 14 : 18} fill="none" stroke={CYAN} strokeWidth={2} opacity={Math.max(0, 1 - wave) * (1 - n * 0.3)} />) : null}
        <Cell x={42} y={42} w={56} h={36} color={CYAN}>BLE</Cell>
        <rect x={264} y={18} width={48} height={84} rx={7} fill="var(--bg-elevated)" stroke={wave > 0.9 || clock.time > interval * 3 ? GREEN : MUTED} strokeWidth={2.5} />
        <circle cx={288} cy={92} r={4} fill={MUTED} />
      </Draw>
    </Explore>
  )
}

/** Two languages for the same data. */
export function Packet() {
  const say = useSay()
  const [binary, setBinary] = useState(false)
  const json = '{"t":23.5,"h":61,"bat":3.71}'
  const bytes = ['EB', '00', '3D', '7E', '0E']
  const cells = binary ? bytes : [...json]
  const perDay = (cells.length + 13) * 1440
  return (
    <Explore
      controls={<Choice label={say('Formato', 'Format')} options={[[false, 'JSON'], [true, say('Binario', 'Binary')]]} value={binary} onChange={setBinary} />}
      facts={[[say('Datos', 'Payload'), `${cells.length} bytes`], [say('Un envío por minuto, al día', 'One per minute, per day'), `${(perDay / 1024).toFixed(0)} kB`]]}
      note={
        binary
          ? say('5 bytes: temperatura × 10 en 16 bits, humedad en 8 y milivoltios en 16. Sin documentar el orden, nadie más lo entiende.', '5 bytes: temperature × 10 in 16 bits, humidity in 8 and millivolts in 16. Without documenting the order, nobody else can read it.')
          : say('Se lee a simple vista y se puede ampliar sin romper nada, pero cada letra es un byte en la radio.', 'You can read it at a glance and extend it without breaking anything, but each letter is a byte on the radio.')
      }
      goal={say('Encuentra el formato que envía cinco veces menos.', 'Find the format that sends five times less.')}
      reached={binary}
    >
      <Draw height={118} label={say('Bytes del mensaje', 'Bytes of the message')}>
        {cells.map((cell, index) => <Cell key={index} x={binary ? 20 + index * 62 : 8 + (index % 10) * 33} y={binary ? 40 : 8 + Math.floor(index / 10) * 35} w={binary ? 52 : 29} h={29} size={14} color={binary ? [AMBER, AMBER, CYAN, GREEN, GREEN][index] : LINE}>{cell}</Cell>)}
      </Draw>
    </Explore>
  )
}
