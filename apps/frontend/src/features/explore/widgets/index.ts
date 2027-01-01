import type { ComponentType } from 'react'

import type { ExperimentId } from '../catalog'
import { Crc, Dma, I2c, Spi } from './buses'
import { Door, HBridge, Hysteresis, Pid, Servo, Watchdog } from './control'
import { Decoupling, Divider, Ohm, PullUp } from './electricity'
import { Batch, Battery, Race, RingBuffer, Scheduler } from './firmware'
import { Endian, FlashWear, Pointer, Sections, Spill, Stack, Volatile, Widths, Wrap } from './memory'
import { Advertise, Hash, LinuxBoot, Mqtt, Ota, Packet, SecureBoot } from './network'
import { Adc, Average, Bounce, ClockTree, Irq, Pwm, Timer, Uart } from './signals'

export const WIDGETS: Record<ExperimentId, ComponentType> = {
  ohm: Ohm, divider: Divider, 'pull-up': PullUp, decoupling: Decoupling,
  wrap: Wrap, widths: Widths, pointer: Pointer, stack: Stack, endian: Endian, volatile: Volatile,
  sections: Sections, 'flash-wear': FlashWear, spill: Spill,
  bounce: Bounce, pwm: Pwm, adc: Adc, average: Average, timer: Timer, irq: Irq, uart: Uart, 'clock-tree': ClockTree,
  spi: Spi, i2c: I2c, crc: Crc, dma: Dma,
  'h-bridge': HBridge, servo: Servo, pid: Pid, hysteresis: Hysteresis, door: Door, watchdog: Watchdog,
  'ring-buffer': RingBuffer, scheduler: Scheduler, race: Race, battery: Battery, batch: Batch,
  mqtt: Mqtt, ota: Ota, 'secure-boot': SecureBoot, 'linux-boot': LinuxBoot, hash: Hash, advertise: Advertise, packet: Packet,
}
