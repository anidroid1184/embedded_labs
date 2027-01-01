import { lazy, Suspense } from 'react'

import { useLocale } from '@/shared/i18n'
import { experimentTitle, type ExperimentId } from './catalog'

// The drawings are only downloaded when a lesson has one
const Widget = lazy(async () => {
  const { WIDGETS } = await import('./widgets')
  return {
    default: ({ id }: { id: ExperimentId }) => {
      const Found = WIDGETS[id]
      return <Found />
    },
  }
})

export function Experiment({ id }: { id: ExperimentId }) {
  const { locale, t } = useLocale()
  return (
    <section className="experiment" aria-label={experimentTitle(id)[locale]} data-testid={`experiment-${id}`}>
      <p className="eyebrow">{t('experiment.label')}</p>
      <h3>{experimentTitle(id)[locale]}</h3>
      <Suspense fallback={<div className="experiment__loading" />}>
        <Widget key={id} id={id} />
      </Suspense>
    </section>
  )
}
