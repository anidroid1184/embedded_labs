import type { DebugTask } from '@/features/course/types'

/** Puts the repair in place of the faulty line, with its indentation. */
export function applyFix({ source, line }: Pick<DebugTask, 'source' | 'line'>, fix: string): string {
  const lines = source.split('\n')
  const indent = /^\s*/.exec(lines[line - 1])![0]
  lines[line - 1] = indent + fix.trim()
  return lines.join('\n')
}
