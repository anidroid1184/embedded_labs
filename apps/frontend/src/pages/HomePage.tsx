import { Link } from 'react-router-dom'

import { HeroBits } from '../components/HeroBits'
import { LearningPath } from '../components/path/LearningPath'
import { useLocale } from '../i18n'
import { useCourse } from '../lib/course/useCourse'
import { courseStats } from '../lib/student/stats'
import { useStudent } from '../student/context'

export function HomePage() {
  const { t } = useLocale()
  const { units, failed } = useCourse()
  const { progress, ready } = useStudent()
  const { next, steps, lessonsDone, lessonsTotal } = courseStats(units, progress)

  return (
    <main className="home">
      <section className="home__hero">
        <div className="home__hero-copy">
          <h1>{t('home.headline')}</h1>
          <p className="lede">{t('home.lede')}</p>
          <div className="home__actions">
            {next && ready ? (
              <Link className="btn btn--primary" to={`/lessons/${next.slug}`} data-testid="cta">
                {steps === 0 ? t('home.cta.start') : t('home.cta.continue', { title: next.title })}
              </Link>
            ) : null}
            <a
              className="btn btn--ghost"
              href="#path"
              onClick={(event) => {
                event.preventDefault()
                document.getElementById('path')?.scrollIntoView()
              }}
            >
              {next ? t('home.cta.path') : t('home.cta.done')}
            </a>
          </div>
        </div>
        <HeroBits />
      </section>

      <section id="path" className="home__path">
        <h2>{t('path.title')}</h2>
        {failed ? (
          <p className="error" role="alert">
            {t('home.loadingError')}
          </p>
        ) : (
          <p className="home__path-sub">
            {t('path.sub', { done: lessonsDone, total: lessonsTotal })}
          </p>
        )}
        <LearningPath units={units} progress={progress} nextSlug={ready ? next?.slug : undefined} />
      </section>
    </main>
  )
}
