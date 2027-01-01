import { useState } from 'react'

import { useLocale } from '@/shared/i18n'
import { EXPERIMENT_GROUPS, type ExperimentId } from './catalog'
import { Experiment } from './Experiment'

/** All the experiments of the course, outside the lessons. */
export function ExperimentList() {
  const { locale, t } = useLocale()
  const [group, setGroup] = useState(EXPERIMENT_GROUPS[0])
  const [id, setId] = useState<ExperimentId>(EXPERIMENT_GROUPS[0].items[0].id)

  return (
    <div className="experiments">
      <label className="board-select">
        {t('experiment.topic')}
        <select
          value={group.id}
          onChange={(event) => {
            const next = EXPERIMENT_GROUPS.find((item) => item.id === event.target.value)!
            setGroup(next)
            setId(next.items[0].id)
          }}
        >
          {EXPERIMENT_GROUPS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title[locale]}
            </option>
          ))}
        </select>
      </label>
      <div className="examples">
        {group.items.map((item) => (
          <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id)}>
            {item.title[locale]}
          </button>
        ))}
      </div>
      <Experiment key={id} id={id} />
    </div>
  )
}
