import { useState } from 'react'

import { Act, Cell, Choice, Draw, Explore, Row, Slider, Text } from '../kit'
import { AMBER, CYAN, GREEN, LINE, MUTED, RED, bitsOf, hex, useClock, useSay } from '../tools'

export function Wrap() {
  const say = useSay()
  const [raw, setRaw] = useState(5)
  const [signed, setSigned] = useState(true)
  const [jumped, setJumped] = useState(false)
  const read = (value: number) => (signed && value > 7 ? value - 16 : value)
  const move = (by: number) => {
    const next = (raw + by + 16) % 16
    if (signed && raw === 7 && next === 8) setJumped(true)
    setRaw(next)
  }
  const edge = signed ? 8 : 0

  return (
    <Explore
      controls={
        <>
          <Row>
            <Act onClick={() => move(-1)}>− 1</Act>
            <Act onClick={() => move(1)}>+ 1</Act>
          </Row>
          <Choice label={say('Se lee', 'Read as')} options={[[true, say('Con signo', 'Signed')], [false, say('Sin signo', 'Unsigned')]]} value={signed} onChange={setSigned} />
        </>
      }
      facts={[[say('Bits', 'Bits'), bitsOf(raw, 4).join('')], [say('Valor', 'Value'), String(read(raw))]]}
      note={say(
        `Con 4 bits solo hay 16 posiciones, y después de la última viene la primera. La raya roja es el salto: de ${read((edge + 15) % 16)} a ${read(edge)}.`,
        `With 4 bits there are only 16 places, and after the last one comes the first. The red mark is the jump: from ${read((edge + 15) % 16)} to ${read(edge)}.`,
      )}
      goal={say('Con signo, suma 1 hasta pasar del número más grande al más pequeño.', 'Signed, add 1 until the biggest number becomes the smallest.')}
      reached={jumped}
    >
      <Draw height={250} label={say('Rueda de 16 valores', 'Wheel with 16 values')}>
        {Array.from({ length: 16 }, (_, value) => {
          const angle = (value / 16) * Math.PI * 2 - Math.PI / 2
          const [x, y] = [170 + Math.cos(angle) * 100, 125 + Math.sin(angle) * 100]
          return (
            <g key={value}>
              <circle cx={x} cy={y} r={17} fill={value === raw ? GREEN : 'var(--bg-elevated)'} stroke={read(value) < 0 ? AMBER : CYAN} strokeWidth={1.5} />
              <Text x={x} y={y + 4} anchor="middle" mono color={value === raw ? '#04120c' : undefined}>{read(value)}</Text>
            </g>
          )
        })}
        <g transform={`rotate(${((edge - 0.5) / 16) * 360} 170 125)`}>
          <path d="M170 4V46" stroke={RED} strokeWidth={3} />
        </g>
        <Text x={170} y={122} anchor="middle" mono size={28} color={GREEN}>{read(raw)}</Text>
        <Text x={170} y={146} anchor="middle" mono size={15} color={MUTED}>{bitsOf(raw, 4).join('')}</Text>
      </Draw>
    </Explore>
  )
}

export function Widths() {
  const say = useSay()
  const [value, setValue] = useState(200)
  const boxes: Array<[string, number]> = [['uint8_t', 8], ['uint16_t', 16], ['uint32_t', 32]]
  return (
    <Explore
      controls={<Slider label={say('Número que guardas', 'Number you store')} value={value} min={0} max={70000} step={1} show={value.toLocaleString('en-US')} onChange={setValue} />}
      note={
        value > 255
          ? say(`uint8_t solo guarda los 8 bits de abajo. Lo demás se pierde sin avisar: ${value} se vuelve ${value % 256}.`, `uint8_t only keeps the 8 lowest bits. The rest is lost without warning: ${value} becomes ${value % 256}.`)
          : say('Cabe en los tres. Súbelo y mira cuál se rompe primero.', 'It fits in all three. Raise it and see which one breaks first.')
      }
      isBad={value > 255}
      goal={say('Encuentra un número que tampoco quepa en uint16_t.', 'Find a number that does not fit in uint16_t either.')}
      reached={value > 65535}
    >
      <Draw height={135} label={say('El mismo número en tres tamaños', 'The same number in three sizes')}>
        {boxes.map(([name, bits], row) => {
          const kept = value % 2 ** bits
          const ok = kept === value
          const width = bits * 5
          return (
            <g key={name}>
              <Text x={4} y={row * 44 + 28} mono color={MUTED}>{name}</Text>
              <rect x={76} y={row * 44 + 8} width={width} height={30} rx={4} fill="var(--bg-elevated)" stroke={ok ? GREEN : RED} strokeWidth={2} />
              <Text x={76 + width + 10} y={row * 44 + 29} mono size={14} color={ok ? GREEN : RED}>{kept}</Text>
              <Text x={76 + width / 2} y={row * 44 + 27} anchor="middle" size={11} color={MUTED}>{bits}</Text>
            </g>
          )
        })}
      </Draw>
    </Explore>
  )
}

export function Pointer() {
  const say = useSay()
  const [wide, setWide] = useState(false)
  const [cells, setCells] = useState([10, 20, 30, 40, 50])
  const [at, setAt] = useState(0)
  const step = wide ? 4 : 1
  const outside = at < 0 || at > 4
  const address = 0x100 + at * step

  return (
    <Explore
      controls={
        <>
          <Row>
            <Act disabled={at <= -1} onClick={() => setAt(at - 1)}>p--</Act>
            <Act disabled={at >= 5} onClick={() => setAt(at + 1)}>p++</Act>
            <Act disabled={outside} onClick={() => setCells(cells.map((cell, index) => (index === at ? 99 : cell)))}>*p = 99</Act>
          </Row>
          <Choice label={say('Tipo', 'Type')} options={[[false, 'uint8_t'], [true, 'uint32_t']]} value={wide} onChange={setWide} />
        </>
      }
      facts={[[say('p vale', 'p holds'), hex(address, 3)], [say('*p vale', '*p is'), outside ? '?' : String(cells[at])]]}
      isBad={outside}
      note={
        outside
          ? say('p salió del arreglo. Leer o escribir aquí toca memoria de otra variable.', 'p left the array. Reading or writing here touches the memory of another variable.')
          : say(`p++ no suma 1 a la dirección: suma el tamaño del tipo, que aquí es ${step}.`, `p++ does not add 1 to the address: it adds the size of the type, ${step} here.`)
      }
      goal={say('Escribe 99 en a[3] usando solo el puntero.', 'Write 99 into a[3] using only the pointer.')}
      reached={cells[3] === 99}
    >
      <Draw height={135} label={say('Arreglo en memoria y un puntero', 'An array in memory and a pointer')}>
        {cells.map((cell, index) => (
          <g key={index}>
            <Text x={63 + index * 54} y={20} anchor="middle" mono size={11} color={MUTED}>{hex(0x100 + index * step, 3)}</Text>
            <Cell x={38 + index * 54} y={28} w={50} h={38} size={15} color={index === at ? GREEN : LINE}>{cell}</Cell>
            <Text x={63 + index * 54} y={82} anchor="middle" mono size={11} color={MUTED}>a[{index}]</Text>
          </g>
        ))}
        <g className="explore__slide" style={{ transform: `translateX(${63 + at * 54}px)` }}>
          <path d="M0 112V90M-5 96L0 88L5 96" stroke={outside ? RED : GREEN} strokeWidth={2.5} fill="none" />
          <Text x={0} y={128} anchor="middle" mono size={14} color={outside ? RED : GREEN}>p</Text>
        </g>
      </Draw>
    </Explore>
  )
}

export function Stack() {
  const say = useSay()
  const [frames, setFrames] = useState<number[]>([1])
  const used = frames.reduce((sum, size) => sum + size, 0)
  const crashed = used > 8
  // Each frame starts where the ones before it end
  const top = (index: number) => 10 + frames.slice(0, index).reduce((sum, size) => sum + size, 0) * 22
  return (
    <Explore
      controls={
        <Row>
          <Act disabled={crashed} onClick={() => setFrames([...frames, 1])}>{say('Llamar a una función', 'Call a function')}</Act>
          <Act disabled={crashed} onClick={() => setFrames([...frames, 3])}>{say('Con un arreglo grande', 'With a big array')}</Act>
          <Act disabled={frames.length < 2} onClick={() => setFrames(crashed ? [1] : frames.slice(0, -1))}>{crashed ? say('Reiniciar', 'Reset') : 'return'}</Act>
        </Row>
      }
      facts={[[say('Funciones abiertas', 'Open functions'), String(frames.length)], [say('Pila usada', 'Stack used'), `${used * 256} B`]]}
      isBad={crashed}
      note={
        crashed
          ? say('La pila llegó a las variables globales y las pisó. El chip no avisa: el programa empieza a fallar sin sentido.', 'The stack reached the globals and wrote over them. The chip gives no warning: the program just starts to misbehave.')
          : say('Cada llamada apila sus variables y return las quita. Siempre sale primero la última que entró.', 'Each call piles up its variables and return removes them. The last one in is always the first one out.')
      }
      goal={say('Desborda la pila para ver qué hay debajo.', 'Overflow the stack to see what lies below.')}
      reached={crashed}
    >
      <Draw height={235} label={say('La pila crece hacia las variables globales', 'The stack grows toward the globals')}>
        <rect x={110} y={10} width={130} height={216} fill="none" stroke={LINE} strokeWidth={2} />
        <Cell x={112} y={186} w={126} h={38} color={crashed ? RED : CYAN}>{say('globales', 'globals')}</Cell>
        {frames.map((size, index) => {
          const y = top(index)
          return (
            <Cell key={index} x={112} y={y} w={126} h={size * 22 - 2} color={y + size * 22 > 186 ? RED : GREEN} fill={y + size * 22 > 186 ? '#4a1515' : undefined}>
              {index === 0 ? 'main()' : size > 1 ? 'char b[700]' : `f${index}()`}
            </Cell>
          )
        })}
        <Text x={102} y={24} anchor="end" color={MUTED}>{say('fin de la RAM', 'end of RAM')}</Text>
        <Text x={102} y={222} anchor="end" color={MUTED}>{say('inicio', 'start')}</Text>
        <path d="M256 20V170M250 162l6 10l6-10" stroke={GREEN} strokeWidth={2} fill="none" />
        <Text x={268} y={100} color={GREEN}>{say('crece', 'grows')}</Text>
      </Draw>
    </Explore>
  )
}

export function Endian() {
  const say = useSay()
  const [big, setBig] = useState(false)
  const bytes = ['12', '34', '56', '78']
  return (
    <Explore
      controls={<Choice label={say('Orden', 'Order')} options={[[false, 'Little-endian'], [true, 'Big-endian']]} value={big} onChange={setBig} />}
      note={
        big
          ? say('Primero el byte de más valor, como lo escribes en papel. Así viajan los datos en muchas redes.', 'Highest byte first, the way you write it on paper. Many networks send data this way.')
          : say('Primero el byte de menos valor. Así guardan los datos ARM, AVR y ESP32.', 'Lowest byte first. This is how ARM, AVR and ESP32 store data.')
      }
      goal={say('Haz que el byte 0x12 quede en la primera dirección.', 'Make the byte 0x12 land on the first address.')}
      reached={big}
    >
      <Draw height={150} label={say('Cuatro bytes de un número en la memoria', 'Four bytes of a number in memory')}>
        <Text x={4} y={34} mono color={MUTED}>uint32</Text>
        <Text x={4} y={118} mono color={MUTED}>RAM</Text>
        {bytes.map((byte, index) => (
          <g key={byte}>
            <rect x={68 + index * 66} y={96} width={58} height={34} rx={4} fill="none" stroke={LINE} strokeDasharray="4 3" />
            <Cell x={68 + index * 66} y={12} w={58} h={34} size={15} color={MUTED}>0x{byte}</Cell>
            <Text x={97 + index * 66} y={146} anchor="middle" mono size={11} color={MUTED}>+{index}</Text>
            <g className="explore__slide" style={{ transform: `translateX(${68 + (big ? index : 3 - index) * 66}px)` }}>
              <Cell x={0} y={96} w={58} h={34} size={15} color={index === 0 ? AMBER : GREEN}>0x{byte}</Cell>
            </g>
          </g>
        ))}
      </Draw>
    </Explore>
  )
}

export function Volatile() {
  const say = useSay()
  const clock = useClock()
  const [isVolatile, setVolatile] = useState(false)
  const [flag, setFlag] = useState(0)
  const copy = isVolatile ? flag : 0
  const out = copy === 1
  return (
    <Explore
      clock={clock}
      controls={
        <>
          <Choice label={say('Declarada', 'Declared')} options={[[false, 'int flag;'], [true, 'volatile int flag;']]} value={isVolatile} onChange={(next) => { setVolatile(next); setFlag(0) }} />
          <Row>
            <Act disabled={flag === 1} onClick={() => setFlag(1)}>{say('Interrupción: flag = 1', 'Interrupt: flag = 1')}</Act>
            <Act disabled={flag === 0} onClick={() => setFlag(0)}>{say('Reiniciar', 'Reset')}</Act>
          </Row>
        </>
      }
      isBad={flag === 1 && !out}
      note={
        out
          ? say('El bucle volvió a leer la memoria, vio el 1 y siguió.', 'The loop read the memory again, saw the 1 and moved on.')
          : flag
            ? say('La memoria ya tiene 1, pero el bucle sigue mirando la copia que guardó en un registro. Se queda ahí para siempre.', 'The memory already holds 1, but the loop keeps looking at the copy it saved in a register. It stays there forever.')
            : isVolatile
              ? say('volatile obliga a leer la memoria en cada vuelta.', 'volatile forces a read from memory on every turn.')
              : say('El compilador no ve a nadie cambiar flag dentro del bucle, así que la lee una sola vez.', 'The compiler sees nobody change flag inside the loop, so it reads it only once.')
      }
      goal={say('Consigue que el programa salga del while.', 'Get the program out of the while.')}
      reached={out}
    >
      <Draw height={130} label={say('Memoria, registro y bucle', 'Memory, register and loop')}>
        <Text x={50} y={22} anchor="middle" color={MUTED}>RAM</Text>
        <Cell x={15} y={32} w={70} h={42} size={17} color={flag ? GREEN : LINE}>flag {flag}</Cell>
        <Text x={165} y={22} anchor="middle" color={MUTED}>{say('registro', 'register')}</Text>
        <Cell x={130} y={32} w={70} h={42} size={17} color={copy ? GREEN : LINE}>r0 {copy}</Cell>
        <path d="M88 53H126" stroke={isVolatile ? CYAN : LINE} strokeWidth={2.5} strokeDasharray="6 5" strokeDashoffset={isVolatile ? -clock.time / 40 : 0} />
        <g transform={`rotate(${out ? 0 : clock.time / 4} 275 53)`}>
          <circle cx={275} cy={53} r={26} fill="none" stroke={out ? GREEN : AMBER} strokeWidth={4} strokeDasharray={out ? undefined : '120 44'} />
        </g>
        <Text x={275} y={57} anchor="middle" mono>{out ? 'OK' : 'while'}</Text>
        <Text x={170} y={114} anchor="middle" mono color={out ? GREEN : MUTED}>while (flag == 0) {'{ }'}</Text>
      </Draw>
    </Explore>
  )
}

export function Sections() {
  const say = useSay()
  const [code, setCode] = useState(12)
  const [texts, setTexts] = useState(24)
  const [buffers, setBuffers] = useState(5)
  const [inFlash, setInFlash] = useState(false)
  const flash = code + texts
  const ram = buffers + (inFlash ? 0 : texts) + 1
  const bar = (y: number, name: string, size: number, parts: Array<[number, string, string]>) => {
    let x = 54
    const over = parts.reduce((sum, [amount]) => sum + amount, 0) > size
    return (
      <g>
        <Text x={4} y={y + 24} color={over ? RED : undefined}>{name}</Text>
        {parts.map(([amount, label, color]) => {
          const width = (amount / size) * 250
          const shown = Math.max(0, Math.min(width, 334 - x))
          const cell = <rect key={label} className="explore__bar" x={x} y={y} width={shown} height={38} fill={color} opacity={0.8} />
          x += width
          return cell
        })}
        <rect x={54} y={y} width={250} height={38} fill="none" stroke={over ? RED : LINE} strokeWidth={2} />
      </g>
    )
  }
  return (
    <Explore
      controls={
        <>
          <Slider label={say('Código (.text)', 'Code (.text)')} value={code} min={4} max={50} show={`${code} kB`} onChange={setCode} />
          <Slider label={say('Textos y tablas', 'Texts and tables')} value={texts} min={1} max={40} show={`${texts} kB`} onChange={setTexts} />
          <Slider label={say('Buffers en cero (.bss)', 'Zeroed buffers (.bss)')} value={buffers} min={1} max={25} show={`${buffers} kB`} onChange={setBuffers} />
          <Choice label={say('Tablas', 'Tables')} options={[[false, 'char t[]'], [true, 'const char t[]']]} value={inFlash} onChange={setInFlash} />
        </>
      }
      facts={[['Flash', `${flash} / 64 kB`], ['RAM', `${ram} / 20 kB`]]}
      isBad={ram > 20 || flash > 64}
      note={
        inFlash
          ? say('Con const, las tablas se quedan en la flash y la RAM queda libre.', 'With const, the tables stay in flash and the RAM is free.')
          : say('Sin const, cada tabla ocupa dos veces: la copia inicial en flash y la copia que puede cambiar en RAM.', 'Without const, each table takes space twice: the initial copy in flash and the changeable copy in RAM.')
      }
      goal={say('Con 24 kB de tablas o más, haz que todo quepa.', 'With 24 kB of tables or more, make everything fit.')}
      reached={texts >= 24 && ram <= 20 && flash <= 64}
    >
      <Draw height={135} label={say('Flash y RAM ocupadas', 'Flash and RAM in use')}>
        {bar(8, 'Flash', 64, [[code, 'text', CYAN], [texts, 'data', AMBER]])}
        {bar(62, 'RAM', 20, [[1, 'stack', MUTED], [buffers, 'bss', GREEN], [inFlash ? 0 : texts, 'data', AMBER]])}
        {[[CYAN, '.text'], [AMBER, inFlash ? '.rodata' : '.data'], [GREEN, '.bss'], [MUTED, 'stack']].map(([color, label], index) => (
          <g key={label}>
            <rect x={54 + index * 68} y={116} width={10} height={10} fill={color} />
            <Text x={68 + index * 68} y={126} mono size={11}>{label}</Text>
          </g>
        ))}
      </Draw>
    </Explore>
  )
}

export function FlashWear() {
  const say = useSay()
  const [value, setValue] = useState(0xa5)
  const [erases, setErases] = useState(0)
  const [refused, setRefused] = useState(false)
  const press = (bit: number) => {
    const isOne = ((value >> bit) & 1) === 1
    setRefused(!isOne)
    if (isOne) setValue(value & ~(1 << bit))
  }
  return (
    <Explore
      controls={
        <Row>
          <Act onClick={() => { setValue(0xff); setErases(erases + 1); setRefused(false) }}>{say('Borrar la página', 'Erase the page')}</Act>
        </Row>
      }
      facts={[[say('Byte', 'Byte'), hex(value)], [say('Borrados', 'Erases'), `${erases} / 10 000`]]}
      isBad={refused}
      note={
        refused
          ? say('Un 0 no puede volver a 1 escribiendo. Hay que borrar la página entera.', 'Writing cannot turn a 0 back into a 1. The whole page has to be erased.')
          : say('Toca un 1 para escribir un 0. Borrar pone todo en 1 y gasta un poco la memoria.', 'Tap a 1 to write a 0. Erasing sets everything to 1 and wears the memory a little.')
      }
      goal={say('Cambia 0xA5 por 0x5A.', 'Change 0xA5 into 0x5A.')}
      reached={value === 0x5a}
    >
      <div className="explore__bits">
        {bitsOf(value).map((bit, index) => (
          <button key={index} type="button" className={bit ? 'is-on' : ''} aria-label={`bit ${7 - index}: ${bit}`} onClick={() => press(7 - index)}>
            {bit}
          </button>
        ))}
      </div>
    </Explore>
  )
}

export function Spill() {
  const say = useSay()
  const [text, setText] = useState('ana')
  const [checked, setChecked] = useState(false)
  const written = checked ? text.slice(0, 7) : text
  const memory = Array.from({ length: 12 }, (_, index) => (index < written.length ? written[index] : index === written.length ? '\\0' : index < 8 ? '·' : '0'))
  const admin = memory[8] !== '0' && memory[8] !== '\\0'
  return (
    <Explore
      controls={
        <>
          <div className="explore__field">
            <label>
              {say('Nombre que llega por la red', 'Name that arrives from the network')}
              <input value={text} maxLength={11} autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={(event) => setText(event.target.value.replace(/[^\x21-\x7e]/g, ''))} />
            </label>
          </div>
          <Choice label={say('Copia', 'Copy')} options={[[false, 'strcpy'], [true, 'snprintf']]} value={checked} onChange={setChecked} />
        </>
      }
      facts={[['isAdmin', admin ? say('sí', 'yes') : 'no']]}
      isBad={admin}
      note={
        admin
          ? say('El texto pasó de 8 bytes y cayó sobre isAdmin, la variable vecina. Nadie revisó el tamaño.', 'The text went past 8 bytes and landed on isAdmin, the next variable. Nobody checked the size.')
          : checked
            ? say('snprintf recibe el tamaño del destino y corta lo que no cabe.', 'snprintf takes the size of the destination and cuts what does not fit.')
            : say('strcpy copia hasta encontrar el final del texto, aunque no quepa.', 'strcpy copies until the text ends, even if it does not fit.')
      }
      goal={say('Cambia isAdmin escribiendo solo un nombre. Luego protégelo con snprintf.', 'Change isAdmin by typing only a name. Then protect it with snprintf.')}
      reached={checked && text.length > 8}
    >
      <Draw height={110} label={say('Doce bytes seguidos de memoria', 'Twelve bytes of memory in a row')}>
        {memory.map((char, index) => (
          <Cell key={index} x={4 + index * 28} y={34} w={26} h={34} size={13} color={index < 8 ? CYAN : admin ? RED : GREEN} fill={index >= 8 && admin && index <= written.length ? '#4a1515' : undefined}>
            {char}
          </Cell>
        ))}
        <Text x={4} y={24} mono color={CYAN}>char name[8]</Text>
        <Text x={228} y={24} mono color={admin ? RED : GREEN}>int isAdmin</Text>
        <Text x={4} y={88} mono size={11} color={MUTED}>+0</Text>
        <Text x={228} y={88} mono size={11} color={MUTED}>+8</Text>
      </Draw>
    </Explore>
  )
}
