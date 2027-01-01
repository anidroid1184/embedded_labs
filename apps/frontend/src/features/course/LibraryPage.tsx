import { useLocale } from '@/shared/i18n'
import { LinkList } from './UnitLinks'
import { useCourse } from './useCourse'

/** Every link of the course, in the order of the path. */
export function LibraryPage() {
  const { t } = useLocale()
  const { units, failed } = useCourse()

  return (
    <main className="page-shell library">
      <h1>{t('library.title')}</h1>
      <p>{t('library.about')}</p>
      {failed ? (
        <p className="error" role="alert">
          {t('home.loadingError')}
        </p>
      ) : null}
      {units.map((unit, index) => (
        <section key={unit.slug} aria-labelledby={`library-${unit.slug}`}>
          {unit.stage !== units[index - 1]?.stage ? <p className="library__stage">{unit.stage}</p> : null}
          <h2 id={`library-${unit.slug}`}>{unit.title}</h2>
          <LinkList links={unit.links} />
        </section>
      ))}
    </main>
  )
}
