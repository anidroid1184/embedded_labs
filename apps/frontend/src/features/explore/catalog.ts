/** Every experiment, in the order of the path. The ids are used in content/: do not change them. */
const GROUPS = [
  {
    id: 'numbers',
    title: { es: 'Números y memoria', en: 'Numbers and memory' },
    items: {
      wrap: { es: 'La rueda del desbordamiento', en: 'The overflow wheel' },
      widths: { es: 'Un número que no cabe', en: 'A number that does not fit' },
      pointer: { es: 'Mueve un puntero', en: 'Move a pointer' },
      endian: { es: 'El orden de los bytes', en: 'The order of the bytes' },
      volatile: { es: 'El bucle que no se entera', en: 'The loop that never notices' },
      stack: { es: 'La pila crece', en: 'The stack grows' },
      sections: { es: 'Llena la flash y la RAM', en: 'Fill the flash and the RAM' },
      'flash-wear': { es: 'Escribir y borrar la flash', en: 'Write and erase flash' },
    },
  },
  {
    id: 'circuits',
    title: { es: 'Circuitos', en: 'Circuits' },
    items: {
      ohm: { es: 'LED, resistencia y corriente', en: 'LED, resistor and current' },
      divider: { es: 'Divisor de voltaje', en: 'Voltage divider' },
      'pull-up': { es: 'Un pin al aire', en: 'A floating pin' },
      decoupling: { es: 'El condensador junto al chip', en: 'The capacitor next to the chip' },
    },
  },
  {
    id: 'signals',
    title: { es: 'Señales y tiempo', en: 'Signals and time' },
    items: {
      bounce: { es: 'El botón que rebota', en: 'The bouncing button' },
      pwm: { es: 'PWM y brillo', en: 'PWM and brightness' },
      adc: { es: 'De curva a escalones', en: 'From a curve to steps' },
      average: { es: 'Quitar el ruido', en: 'Remove the noise' },
      timer: { es: 'Programa un timer', en: 'Set up a timer' },
      irq: { es: 'Preguntar o interrumpir', en: 'Ask or interrupt' },
      'clock-tree': { es: 'El árbol de relojes', en: 'The clock tree' },
    },
  },
  {
    id: 'buses',
    title: { es: 'Comunicación', en: 'Communication' },
    items: {
      uart: { es: 'Una letra por el cable', en: 'A letter over the wire' },
      spi: { es: 'El anillo de SPI', en: 'The SPI ring' },
      i2c: { es: 'Busca quién responde en I2C', en: 'Find who answers on I2C' },
      crc: { es: 'Engaña a la suma', en: 'Fool the checksum' },
      dma: { es: 'Copiar sin la CPU', en: 'Copy without the CPU' },
    },
  },
  {
    id: 'control',
    title: { es: 'Motores y control', en: 'Motors and control' },
    items: {
      'h-bridge': { es: 'El puente H', en: 'The H bridge' },
      servo: { es: 'El pulso del servo', en: 'The servo pulse' },
      hysteresis: { es: 'Dos límites en vez de uno', en: 'Two limits instead of one' },
      pid: { es: 'Ajusta un PID', en: 'Tune a PID' },
    },
  },
  {
    id: 'firmware',
    title: { es: 'Firmware', en: 'Firmware' },
    items: {
      door: { es: 'La puerta y sus estados', en: 'The door and its states' },
      'ring-buffer': { es: 'El buffer circular', en: 'The ring buffer' },
      watchdog: { es: 'Cuelga el programa', en: 'Hang the program' },
      scheduler: { es: 'Reparte el procesador', en: 'Share the processor' },
      race: { es: 'Dos tareas y un contador', en: 'Two tasks and a counter' },
      battery: { es: 'Cuánto dura la pila', en: 'How long the battery lasts' },
    },
  },
  {
    id: 'product',
    title: { es: 'Redes, seguridad y producto', en: 'Networks, security and product' },
    items: {
      mqtt: { es: 'Publica un mensaje MQTT', en: 'Publish an MQTT message' },
      advertise: { es: 'Anunciarse por Bluetooth', en: 'Advertise over Bluetooth' },
      packet: { es: 'JSON o binario', en: 'JSON or binary' },
      spill: { es: 'Un nombre demasiado largo', en: 'A name that is too long' },
      hash: { es: 'Cambia una letra', en: 'Change one letter' },
      ota: { es: 'Actualizar sin miedo', en: 'Update without fear' },
      'secure-boot': { es: 'Arranque seguro', en: 'Secure boot' },
      batch: { es: '10 unidades o 10 000', en: '10 units or 10,000' },
      'linux-boot': { es: 'Del encendido a tu programa', en: 'From power-on to your program' },
    },
  },
] as const

type Group = (typeof GROUPS)[number]
type KeysOf<T> = T extends { items: infer I } ? keyof I : never
export type ExperimentId = KeysOf<Group>

type Localized = { es: string; en: string }

export const EXPERIMENT_GROUPS = GROUPS.map(({ id, title, items }) => ({
  id,
  title: title as Localized,
  items: Object.entries(items as Record<string, Localized>).map(([key, name]) => ({ id: key as ExperimentId, title: name })),
}))

export const experimentTitle = (id: ExperimentId): Localized =>
  EXPERIMENT_GROUPS.flatMap(({ items }) => items).find((item) => item.id === id)!.title
