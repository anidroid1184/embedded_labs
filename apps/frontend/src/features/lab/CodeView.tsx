import { useEffect, useRef } from 'react'

import { useLocale } from '@/shared/i18n'

type CodeViewProps = {
  source: string
  /** The line about to run. */
  current?: number | null
  error?: number | null
  selected?: number | null
  breakpoints?: ReadonlySet<number>
  onLine?: (line: number) => void
}

const KEYWORDS =
  /^(if|else|while|do|for|switch|case|default|break|continue|return|const|static|volatile|unsigned|void|int|char|bool|float|long|enum|typedef|sizeof|byte|double|\w+_t|#\w+|true|false|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|NULL)$/
const REGISTERS = /^(r\d+|sp|lr|pc)$/i
const PIECES = /(\/\/.*|\/\*.*?\*\/|@.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])'|#?\b0x[\da-f]+|#?-?\b\d[\w.]*|#?\.?[A-Za-z_]\w*:?)/i

function colorOf(piece: string): string | undefined {
  if (/^(\/\/|\/\*|@)/.test(piece)) return 'is-comment'
  if (/^["']/.test(piece)) return 'is-text'
  if (/^#?-?\d/.test(piece)) return 'is-number'
  if (KEYWORDS.test(piece) || REGISTERS.test(piece)) return 'is-word'
  if (piece.endsWith(':') || piece.startsWith('.')) return 'is-label'
  return undefined
}

function Highlighted({ text }: { text: string }) {
  return text.split(PIECES).map((piece, index) => {
    const color = colorOf(piece)
    return color ? (
      <span key={index} className={color}>
        {piece}
      </span>
    ) : (
      piece
    )
  })
}

/** Code that is running or being examined, line by line. */
export function CodeView({ source, current, error, selected, breakpoints, onLine }: CodeViewProps) {
  const { t } = useLocale()
  const list = useRef<HTMLOListElement>(null)

  // Follows the program inside its own box, without moving the page
  useEffect(() => {
    const box = list.current
    const line = current ? (box?.children[current - 1] as HTMLElement | undefined) : undefined
    if (!box || !line) return
    const top = line.offsetTop - box.offsetTop
    if (top < box.scrollTop + 24 || top > box.scrollTop + box.clientHeight - 56) {
      box.scrollTop = top - box.clientHeight / 2
    }
  }, [current])

  return (
    <ol className="code-view" ref={list} tabIndex={0} aria-label={t('lab.code')}>
      {source.split('\n').map((text, index) => {
        const line = index + 1
        const className = [
          line === current ? 'is-current' : '',
          line === error ? 'is-error' : '',
          line === selected ? 'is-selected' : '',
          breakpoints?.has(line) ? 'has-stop' : '',
        ]
          .filter(Boolean)
          .join(' ')
        const number = <span className="code-view__number">{line}</span>
        const code = (
          <code>
            <Highlighted text={text || ' '} />
          </code>
        )
        return (
          <li key={line} className={className} aria-current={line === current ? 'step' : undefined}>
            {onLine ? (
              <button type="button" onClick={() => onLine(line)} data-testid={`code-line-${line}`}>
                {number}
                {code}
              </button>
            ) : (
              <div>
                {number}
                {code}
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
