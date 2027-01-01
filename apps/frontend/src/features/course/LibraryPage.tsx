import { useState } from 'react'

import { useLocale } from '@/shared/i18n'
import type { UnitLink } from './types'
import { LinkList } from './UnitLinks'
import { useCourse } from './useCourse'

const KINDS: Array<UnitLink['kind']> = ['course', 'book', 'video', 'tool', 'doc']
const LANGS: Array<UnitLink['lang']> = ['es', 'en']

/** Every link of the course, in the order of the path. */
export function LibraryPage() {
  const { t } = useLocale()
  const { units, failed } = useCourse()
  const [lang, setLang] = useState<UnitLink['lang'] | null>(null)
  const [kind, setKind] = useState<UnitLink['kind'] | null>(null)

  const shown = units
    .map((unit) => ({
      ...unit,
      links: unit.links.filter((link) => (!lang || link.lang === lang) && (!kind || link.kind === kind)),
    }))
    .filter(({ links }) => links.length > 0)
  const count = new Set(shown.flatMap(({ links }) => links.map(({ url }) => url))).size

  return (
    <main className="page-shell library">
      <h1>{t('library.title')}</h1>
      <p>{t('library.about')}</p>
      {failed ? (
        <p className="error" role="alert">
          {t('home.loadingError')}
        </p>
      ) : null}
      <div className="examples library__filters" role="group" aria-label={t('library.language')}>
        {[null, ...LANGS].map((item) => (
          <button key={item ?? 'all'} type="button" aria-pressed={item === lang} onClick={() => setLang(item)}>
            {item ? t(`links.${item}`) : t('library.all')}
          </button>
        ))}
      </div>
      <div className="examples library__filters" role="group" aria-label={t('library.kind')}>
        {[null, ...KINDS].map((item) => (
          <button key={item ?? 'all'} type="button" aria-pressed={item === kind} onClick={() => setKind(item)}>
            {item ? t(`links.${item}`) : t('library.all')}
          </button>
        ))}
      </div>
      <p role="status">{t('library.count', { n: count })}</p>
      {shown.map((unit, index) => (
        <section key={unit.slug} aria-labelledby={`library-${unit.slug}`}>
          {unit.stage !== shown[index - 1]?.stage ? <p className="library__stage">{unit.stage}</p> : null}
          <h2 id={`library-${unit.slug}`}>{unit.title}</h2>
          <LinkList links={unit.links} />
        </section>
      ))}
    </main>
  )
}
