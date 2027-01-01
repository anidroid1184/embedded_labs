import { useLocale } from '@/shared/i18n'
import { useGlossary } from './useGlossary'

/** The words a lesson teaches, closed until someone needs them. */
export function LessonTerms({ lesson }: { lesson: string }) {
  const { t } = useLocale()
  const terms = useGlossary().filter((term) => term.lesson === lesson)
  if (terms.length === 0) return null
  return (
    <details className="deep-dive">
      <summary>{t('glossary.ofLesson')}</summary>
      <dl className="terms">
        {terms.map(({ id, term, meaning }) => (
          <div key={id}>
            <dt>{term}</dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
