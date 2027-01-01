import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useLocale } from '@/shared/i18n'
import { useGlossary } from './useGlossary'

/** "Interrupción" is found by typing "interrupcion". */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function GlossaryPage() {
  const { locale, t } = useLocale()
  const terms = useGlossary()
  const [search, setSearch] = useState('')
  const wanted = plain(search.trim())
  const inName = (term: string) => plain(term).includes(wanted)
  const found = terms
    .filter(({ term, meaning }) => inName(term) || plain(meaning).includes(wanted))
    .sort((a, b) => Number(inName(b.term)) - Number(inName(a.term)) || a.term.localeCompare(b.term, locale))

  return (
    <main className="page-shell library">
      <h1>{t('glossary.title')}</h1>
      <p>{t('glossary.about', { n: terms.length })}</p>
      <label className="search">
        {t('glossary.search')}
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} data-testid="glossary-search" />
      </label>
      {terms.length > 0 && found.length === 0 ? <p role="status">{t('glossary.none')}</p> : null}
      <dl className="terms terms--page">
        {found.map(({ id, term, meaning, lesson }) => (
          <div key={id}>
            <dt>{term}</dt>
            <dd>
              {meaning}{' '}
              <Link to={`/lessons/${lesson}`} aria-label={`${t('glossary.lesson')}: ${term}`}>
                {t('glossary.lesson')}
              </Link>
            </dd>
          </div>
        ))}
      </dl>
    </main>
  )
}
