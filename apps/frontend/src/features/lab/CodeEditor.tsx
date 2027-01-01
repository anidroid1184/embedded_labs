import { useRef, type KeyboardEvent } from 'react'

import { useLocale } from '@/shared/i18n'

type CodeEditorProps = {
  value: string
  onChange: (value: string) => void
  /** Symbols that are hard to find on a phone keyboard. */
  keys: string[]
  errorLine?: number
}

const TAB = '  '

export function CodeEditor({ value, onChange, keys, errorLine }: CodeEditorProps) {
  const { t } = useLocale()
  const area = useRef<HTMLTextAreaElement>(null)
  const lines = value.split('\n')

  function insert(text: string) {
    const element = area.current
    if (!element) return
    const { selectionStart, selectionEnd } = element
    onChange(value.slice(0, selectionStart) + text + value.slice(selectionEnd))
    requestAnimationFrame(() => {
      element.focus()
      element.setSelectionRange(selectionStart + text.length, selectionStart + text.length)
    })
  }

  function onKeyDown(event: KeyboardEvent) {
    // Escape and then Tab leaves the editor, so the keyboard never gets trapped
    if (event.key === 'Tab' && !event.shiftKey && !area.current?.dataset.leaving) {
      event.preventDefault()
      insert(TAB)
    }
    if (event.key === 'Enter') {
      const before = value.slice(0, area.current?.selectionStart).split('\n').at(-1) ?? ''
      const indent = /^\s*/.exec(before)![0] + (before.trimEnd().endsWith('{') ? TAB : '')
      if (indent) {
        event.preventDefault()
        insert(`\n${indent}`)
      }
    }
    if (area.current) area.current.dataset.leaving = event.key === 'Escape' ? 'yes' : ''
  }

  return (
    <div className="editor">
      <div className="editor__box">
        <div className="editor__numbers" aria-hidden="true">
          {lines.map((_, index) => (
            <span key={index} className={index + 1 === errorLine ? 'is-error' : undefined}>
              {index + 1}
            </span>
          ))}
        </div>
        <textarea
          ref={area}
          aria-label={t('lab.editor')}
          value={value}
          rows={lines.length}
          wrap="off"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          data-testid="code-editor"
        />
      </div>
      <div className="editor__keys" role="group" aria-label={t('lab.symbols')}>
        {keys.map((key) => (
          <button key={key} type="button" onPointerDown={(event) => event.preventDefault()} onClick={() => insert(key)}>
            {key}
          </button>
        ))}
      </div>
    </div>
  )
}
