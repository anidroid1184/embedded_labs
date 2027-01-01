import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { useLocale } from '@/shared/i18n'
import { localize } from '@/shared/i18n/localize'
import { BoardExplorer } from '@/features/board/BoardExplorer'
import { ExperimentList } from '@/features/explore/ExperimentList'
import { AsmRunner } from './AsmRunner'
import { CodeRunner } from './CodeRunner'
import { ASM_EXAMPLES, CODE_EXAMPLES } from './examples'
import type { BoardId } from '@/shared/minic'

const TABS = ['code', 'asm', 'boards', 'experiments'] as const
type Tab = (typeof TABS)[number]

const savedKey = (tab: Tab) => `embedded_labs_lab_${tab}`

type Work = { source: string; board?: BoardId }

/** The student's own program, or the first example. */
function readWork(tab: 'code' | 'asm'): Work {
  try {
    const saved = JSON.parse(localStorage.getItem(savedKey(tab)) ?? 'null') as Work | null
    if (typeof saved?.source === 'string') return saved
  } catch {
    // damaged: start over
  }
  return tab === 'asm' ? ASM_EXAMPLES[0] : CODE_EXAMPLES[0]
}

function Workbench({ tab }: { tab: 'code' | 'asm' }) {
  const { locale, t } = useLocale()
  const [work, setWork] = useState(() => readWork(tab))
  // A new example starts the runner from zero
  const [opened, setOpened] = useState(0)
  const examples: Array<Work & { id: string; name: { es: string; en: string } }> =
    tab === 'asm' ? ASM_EXAMPLES : CODE_EXAMPLES

  function save(next: Work) {
    setWork(next)
    localStorage.setItem(savedKey(tab), JSON.stringify({ source: next.source, board: next.board }))
  }

  return (
    <>
      <p>{t(`lab.${tab}.about`)}</p>
      <div className="examples" role="group" aria-label={t('lab.examples')}>
        {examples.map((example) => (
          <button
            key={example.id}
            type="button"
            onClick={() => {
              save(example)
              setOpened(opened + 1)
            }}
          >
            {localize(example.name, locale) as string}
          </button>
        ))}
      </div>
      {tab === 'code' ? (
        <label className="board-select">
          {t('board.choose')}
          <select
            value={work.board ?? ''}
            onChange={(event) => {
              save({ ...work, board: (event.target.value || undefined) as BoardId | undefined })
              setOpened(opened + 1)
            }}
          >
            <option value="">{t('lab.noBoard')}</option>
            <option value="uno">Arduino UNO</option>
            <option value="esp32">ESP32</option>
            <option value="pico">Raspberry Pi Pico</option>
          </select>
        </label>
      ) : null}
      {tab === 'asm' ? (
        <AsmRunner key={opened} source={work.source} onSourceChange={(source) => save({ ...work, source })} />
      ) : (
        <CodeRunner
          key={opened}
          source={work.source}
          board={work.board}
          onSourceChange={(source) => save({ ...work, source })}
        />
      )}
    </>
  )
}

/** Free practice: the simulators and the boards, without a lesson around them. */
export function LabPage() {
  const { t } = useLocale()
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((item) => item === params.get('tab')) ?? 'code'

  return (
    <main className="page-shell lab">
      <h1>{t('lab.title')}</h1>
      <div className="tabs" role="group" aria-label={t('lab.title')}>
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={item === tab}
            onClick={() => setParams({ tab: item }, { replace: true })}
            data-testid={`tab-${item}`}
          >
            {t(`lab.${item}`)}
          </button>
        ))}
      </div>
      {tab === 'boards' ? <BoardExplorer /> : null}
      {tab === 'experiments' ? <ExperimentList /> : null}
      {tab === 'code' || tab === 'asm' ? <Workbench key={tab} tab={tab} /> : null}
    </main>
  )
}
