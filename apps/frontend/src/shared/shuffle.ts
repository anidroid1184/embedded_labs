/** A shuffled copy that never keeps the original order. */
export function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  const same = copy.every((item, index) => item === items[index])
  return same ? [...copy.slice(1), ...copy.slice(0, 1)] : copy
}
