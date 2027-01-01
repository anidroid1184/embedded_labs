/** Each level needs twice the XP of the one before. The names are the same in every language. */
const LEVELS = [
  { name: 'Bit', from: 0 },
  { name: 'Nibble', from: 128 },
  { name: 'Byte', from: 256 },
  { name: 'Word', from: 512 },
  { name: 'Double Word', from: 1024 },
  { name: 'Kilobyte', from: 2048 },
  { name: 'Megabyte', from: 4096 },
  { name: 'Gigabyte', from: 8192 },
  { name: 'Terabyte', from: 16384 },
]

export function levelFor(xp: number) {
  const index = LEVELS.findLastIndex((level) => xp >= level.from)
  const { name, from } = LEVELS[index]
  const next = LEVELS[index + 1]
  return {
    number: index + 1,
    name,
    next,
    /** 0 to 1, up to the next level. */
    fill: next ? (xp - from) / (next.from - from) : 1,
  }
}
