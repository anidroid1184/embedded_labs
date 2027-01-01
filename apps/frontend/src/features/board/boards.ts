import type { BoardId } from '@/shared/minic'

type Text = { es: string; en: string }

/** Sizes in millimeters. x goes away from the USB port, y goes up. */
export type BoardPart = {
  id: string
  name: Text
  about: Text
  box: { x: number; y: number; w: number; d: number; h: number }
  color: string
  look?: 'metal' | 'chip' | 'dip' | 'button' | 'led'
}

export type BoardPin = { label: string; x: number; y: number; gpio?: number }

export type Board = {
  id: BoardId
  name: string
  summary: Text
  size: { w: number; d: number }
  color: string
  headers: boolean
  parts: BoardPart[]
  pins: BoardPin[]
}

const MIL = 0.0254

/** A row of pins, one every 2.54 mm. "13" is a GPIO, "GND" is not. */
function row(labels: string[], x: number, y: number, step: number, gpio: (label: string) => number | undefined): BoardPin[] {
  return labels.map((label, index) => ({ label, x: x + index * step, y, gpio: gpio(label) }))
}

const digits = (label: string) => (/^\d+$/.test(label) ? Number(label) : undefined)

const uno: Board = {
  id: 'uno',
  name: 'Arduino UNO R3',
  summary: {
    es: 'La placa con la que casi todos empiezan. Micro AVR de 8 bits a 16 MHz, 2 KB de RAM y pines de 5 V.',
    en: 'The board almost everyone starts with. An 8-bit AVR micro at 16 MHz, 2 KB of RAM and 5 V pins.',
  },
  size: { w: 68.6, d: 53.4 },
  color: '#0b6a78',
  headers: true,
  parts: [
    {
      id: 'mcu',
      name: { es: 'Microcontrolador ATmega328P', en: 'ATmega328P microcontroller' },
      about: {
        es: 'Ejecuta tu programa. Tiene 32 KB de Flash, 2 KB de RAM y 1 KB de EEPROM.',
        en: 'Runs your program. It has 32 KB of Flash, 2 KB of RAM and 1 KB of EEPROM.',
      },
      box: { x: 46, y: 13.5, w: 35.5, d: 7.4, h: 4.5 },
      color: '#17191c',
      look: 'dip',
    },
    {
      id: 'usb',
      name: { es: 'Conector USB', en: 'USB connector' },
      about: {
        es: 'Da energía a la placa, sube el programa y lleva los mensajes de Serial.',
        en: 'Powers the board, uploads the program and carries the Serial messages.',
      },
      box: { x: 1.8, y: 38, w: 16, d: 12, h: 10.8 },
      color: '#c3c8ce',
      look: 'metal',
    },
    {
      id: 'usb-chip',
      name: { es: 'Chip de USB a serial', en: 'USB to serial chip' },
      about: {
        es: 'Un ATmega16U2 que traduce entre el USB del computador y la UART del micro.',
        en: 'An ATmega16U2 that translates between the computer USB and the UART of the micro.',
      },
      box: { x: 20, y: 38, w: 5, d: 5, h: 1 },
      color: '#17191c',
      look: 'chip',
    },
    {
      id: 'jack',
      name: { es: 'Entrada de 7 a 12 V', en: '7 to 12 V input' },
      about: {
        es: 'Para usar un adaptador o una batería cuando no hay USB.',
        en: 'For a power adapter or a battery when there is no USB.',
      },
      box: { x: 5, y: 7.6, w: 14, d: 9, h: 11 },
      color: '#1f2226',
    },
    {
      id: 'regulator',
      name: { es: 'Regulador de voltaje', en: 'Voltage regulator' },
      about: {
        es: 'Baja el voltaje de la entrada a 5 V. Lo que sobra se vuelve calor.',
        en: 'Brings the input voltage down to 5 V. What is left over becomes heat.',
      },
      box: { x: 17, y: 11.5, w: 6.5, d: 3.6, h: 1.8 },
      color: '#17191c',
      look: 'chip',
    },
    {
      id: 'crystal',
      name: { es: 'Cristal de 16 MHz', en: '16 MHz crystal' },
      about: {
        es: 'Un cuarzo que vibra y marca el ritmo del chip de USB. El micro usa un resonador más pequeño.',
        en: 'A quartz that vibrates and sets the pace of the USB chip. The micro uses a smaller resonator.',
      },
      box: { x: 19, y: 29.5, w: 11, d: 4.5, h: 3.4 },
      color: '#d6dadf',
      look: 'metal',
    },
    {
      id: 'reset',
      name: { es: 'Botón de reset', en: 'Reset button' },
      about: {
        es: 'Reinicia el programa desde setup(). No borra nada.',
        en: 'Starts the program again from setup(). It erases nothing.',
      },
      box: { x: 5.5, y: 49, w: 6, d: 6, h: 3.8 },
      color: '#c9382f',
      look: 'button',
    },
    {
      id: 'led',
      name: { es: 'LED de la placa (L)', en: 'On-board LED (L)' },
      about: {
        es: 'Está unido al pin 13. En el código se llama LED_BUILTIN.',
        en: 'Wired to pin 13. In code it is called LED_BUILTIN.',
      },
      box: { x: 28, y: 42.5, w: 2.4, d: 1.4, h: 0.9 },
      color: '#ffb000',
      look: 'led',
    },
    {
      id: 'icsp',
      name: { es: 'Conector ICSP', en: 'ICSP header' },
      about: {
        es: 'Seis pines para programar el micro directamente, sin bootloader. También lleva el bus SPI.',
        en: 'Six pins to program the micro directly, with no bootloader. It also carries the SPI bus.',
      },
      box: { x: 65, y: 27.9, w: 5, d: 7.6, h: 8 },
      color: '#1f2226',
    },
  ],
  pins: [
    ...row(['SCL', 'SDA', 'AREF', 'GND', '13', '12', '~11', '~10', '~9', '8'], 740 * MIL, 2000 * MIL, 2.54, (label) => digits(label.replace('~', ''))),
    ...row(['7', '~6', '~5', '4', '~3', '2', 'TX 1', 'RX 0'], 1800 * MIL, 2000 * MIL, 2.54, (label) => Number(label.replace(/\D/g, ''))),
    ...row(['–', 'IOREF', 'RESET', '3.3V', '5V', 'GND', 'GND', 'VIN'], 1100 * MIL, 100 * MIL, 2.54, () => undefined),
    ...row(['A0', 'A1', 'A2', 'A3', 'A4', 'A5'], 2000 * MIL, 100 * MIL, 2.54, (label) => 14 + Number(label[1])),
  ],
}

const esp32: Board = {
  id: 'esp32',
  name: 'ESP32-DevKitC',
  summary: {
    es: 'Dos núcleos a 240 MHz, 520 KB de RAM, Wi-Fi y Bluetooth. Sus pines son de 3,3 V: 5 V los daña.',
    en: 'Two cores at 240 MHz, 520 KB of RAM, Wi-Fi and Bluetooth. Its pins are 3.3 V: 5 V damages them.',
  },
  size: { w: 54.4, d: 27.9 },
  color: '#15181c',
  headers: false,
  parts: [
    {
      id: 'mcu',
      name: { es: 'Módulo ESP32-WROOM-32', en: 'ESP32-WROOM-32 module' },
      about: {
        es: 'Bajo la tapa metálica están el ESP32, su memoria Flash y el cristal. La tapa bloquea interferencias.',
        en: 'Under the metal lid are the ESP32, its Flash memory and the crystal. The lid blocks interference.',
      },
      box: { x: 38, y: 13.95, w: 17.5, d: 16, h: 3.1 },
      color: '#c3c8ce',
      look: 'metal',
    },
    {
      id: 'antenna',
      name: { es: 'Antena', en: 'Antenna' },
      about: {
        es: 'Una pista de cobre en zigzag para Wi-Fi y Bluetooth. No le pongas metal cerca.',
        en: 'A zigzag copper track for Wi-Fi and Bluetooth. Keep metal away from it.',
      },
      box: { x: 50.6, y: 13.95, w: 6.4, d: 17, h: 0.9 },
      color: '#a8813a',
    },
    {
      id: 'usb',
      name: { es: 'Conector USB', en: 'USB connector' },
      about: {
        es: 'Da energía y sube el programa.',
        en: 'Powers the board and uploads the program.',
      },
      box: { x: 1.8, y: 13.95, w: 5.6, d: 7.6, h: 2.7 },
      color: '#c3c8ce',
      look: 'metal',
    },
    {
      id: 'usb-chip',
      name: { es: 'Chip de USB a serial', en: 'USB to serial chip' },
      about: {
        es: 'Traduce entre el USB y la UART0, que usa los pines TX y RX.',
        en: 'Translates between USB and UART0, which uses the TX and RX pins.',
      },
      box: { x: 12.5, y: 13.95, w: 5, d: 5, h: 0.9 },
      color: '#0a0b0d',
      look: 'chip',
    },
    {
      id: 'regulator',
      name: { es: 'Regulador de 3,3 V', en: '3.3 V regulator' },
      about: {
        es: 'Convierte los 5 V del USB en los 3,3 V del ESP32. El Wi-Fi pide picos de corriente grandes.',
        en: 'Turns the 5 V from USB into the 3.3 V of the ESP32. Wi-Fi asks for large bursts of current.',
      },
      box: { x: 21.5, y: 13.95, w: 3.5, d: 6.5, h: 1.7 },
      color: '#0a0b0d',
      look: 'chip',
    },
    {
      id: 'boot',
      name: { es: 'Botón BOOT', en: 'BOOT button' },
      about: {
        es: 'Pone el GPIO 0 en 0. Si lo mantienes al reiniciar, el chip espera un programa nuevo.',
        en: 'Pulls GPIO 0 to 0. Hold it during a reset and the chip waits for a new program.',
      },
      box: { x: 5.5, y: 21.5, w: 3.2, d: 4.2, h: 2 },
      color: '#e6edf3',
      look: 'button',
    },
    {
      id: 'reset',
      name: { es: 'Botón EN', en: 'EN button' },
      about: { es: 'Apaga y enciende el chip: es el reset.', en: 'Turns the chip off and on: it is the reset.' },
      box: { x: 5.5, y: 6.4, w: 3.2, d: 4.2, h: 2 },
      color: '#e6edf3',
      look: 'button',
    },
    {
      id: 'led',
      name: { es: 'LED de energía', en: 'Power LED' },
      about: {
        es: 'Solo dice que hay corriente: el programa no puede controlarlo.',
        en: 'It only says there is power: the program cannot control it.',
      },
      box: { x: 17.5, y: 6.5, w: 1.6, d: 0.9, h: 0.7 },
      color: '#ff3333',
      look: 'led',
    },
  ],
  pins: [
    ...row(['5V', 'CMD', 'D3', 'D2', '13', 'GND', '12', '14', '27', '26', '25', '33', '32', '35', '34', 'VN', 'VP', 'EN', '3V3'], 3.6, 26.6, 2.54, (label) => ({ VN: 39, VP: 36 })[label] ?? digits(label)),
    ...row(['CLK', 'D0', 'D1', '15', '2', '0', '4', '16', '17', '5', '18', '19', 'GND', '21', 'RX', 'TX', '22', '23', 'GND'], 3.6, 1.3, 2.54, (label) => ({ RX: 3, TX: 1 })[label] ?? digits(label)),
  ],
}

const gp = (label: string) => (/^GP\d+$/.test(label) ? Number(label.slice(2)) : undefined)

const pico: Board = {
  id: 'pico',
  name: 'Raspberry Pi Pico',
  summary: {
    es: 'Dos núcleos ARM Cortex-M0+ a 133 MHz, 264 KB de RAM y pines de 3,3 V. Entiende el ensamblador de esta ruta.',
    en: 'Two ARM Cortex-M0+ cores at 133 MHz, 264 KB of RAM and 3.3 V pins. It speaks the assembly of this path.',
  },
  size: { w: 51, d: 21 },
  color: '#1c6b3c',
  headers: false,
  parts: [
    {
      id: 'mcu',
      name: { es: 'Microcontrolador RP2040', en: 'RP2040 microcontroller' },
      about: {
        es: 'Dos núcleos ARM. No tiene Flash por dentro: el programa vive en el chip de al lado.',
        en: 'Two ARM cores. It has no Flash inside: the program lives in the chip next to it.',
      },
      box: { x: 26.5, y: 10.5, w: 7, d: 7, h: 0.9 },
      color: '#0a0b0d',
      look: 'chip',
    },
    {
      id: 'flash',
      name: { es: 'Memoria Flash de 2 MB', en: '2 MB Flash memory' },
      about: { es: 'Guarda tu programa cuando no hay energía.', en: 'Keeps your program when there is no power.' },
      box: { x: 18.3, y: 13, w: 4, d: 3, h: 0.7 },
      color: '#0a0b0d',
      look: 'chip',
    },
    {
      id: 'crystal',
      name: { es: 'Cristal de 12 MHz', en: '12 MHz crystal' },
      about: {
        es: 'Un PLL multiplica su ritmo hasta los 133 MHz del procesador.',
        en: 'A PLL multiplies its pace up to the 133 MHz of the processor.',
      },
      box: { x: 34, y: 10.5, w: 2.5, d: 3.2, h: 0.8 },
      color: '#d6dadf',
      look: 'metal',
    },
    {
      id: 'usb',
      name: { es: 'Conector USB', en: 'USB connector' },
      about: {
        es: 'Va directo al RP2040, que habla USB sin ayuda.',
        en: 'It goes straight to the RP2040, which speaks USB on its own.',
      },
      box: { x: 1.6, y: 10.5, w: 5.6, d: 7.6, h: 2.7 },
      color: '#c3c8ce',
      look: 'metal',
    },
    {
      id: 'boot',
      name: { es: 'Botón BOOTSEL', en: 'BOOTSEL button' },
      about: {
        es: 'Mantenlo al conectar el USB y la placa aparece como una memoria: copias el programa y listo.',
        en: 'Hold it while plugging in USB and the board shows up as a drive: copy the program and done.',
      },
      box: { x: 12, y: 7, w: 3, d: 4, h: 1.8 },
      color: '#e6edf3',
      look: 'button',
    },
    {
      id: 'led',
      name: { es: 'LED de la placa', en: 'On-board LED' },
      about: { es: 'Está unido al GP25, un pin que no sale a los bordes.', en: 'Wired to GP25, a pin that does not reach the edges.' },
      box: { x: 5.6, y: 4.4, w: 1.6, d: 0.9, h: 0.7 },
      color: '#5cff7a',
      look: 'led',
    },
    {
      id: 'swd',
      name: { es: 'Conector SWD', en: 'SWD connector' },
      about: {
        es: 'Tres pines para conectar un depurador y detener el chip línea por línea.',
        en: 'Three pins to connect a debugger and stop the chip line by line.',
      },
      box: { x: 49.6, y: 10.5, w: 1.8, d: 7, h: 0.6 },
      color: '#d9a441',
    },
  ],
  pins: [
    ...row(['GP0', 'GP1', 'GND', 'GP2', 'GP3', 'GP4', 'GP5', 'GND', 'GP6', 'GP7', 'GP8', 'GP9', 'GND', 'GP10', 'GP11', 'GP12', 'GP13', 'GND', 'GP14', 'GP15'], 1.4, 1.6, 2.54, gp),
    ...row(['VBUS', 'VSYS', 'GND', '3V3_EN', '3V3', 'VREF', 'GP28', 'GND', 'GP27', 'GP26', 'RUN', 'GP22', 'GND', 'GP21', 'GP20', 'GP19', 'GP18', 'GND', 'GP17', 'GP16'], 1.4, 19.4, 2.54, gp),
  ],
}

export const BOARDS: Record<BoardId, Board> = { uno, esp32, pico }

/** The LED each board has on a pin. */
export const ON_BOARD_LED: Partial<Record<BoardId, number>> = { uno: 13, pico: 25 }
