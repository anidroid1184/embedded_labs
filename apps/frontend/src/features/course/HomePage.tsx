import { Link } from 'react-router-dom'

import { HeroBits } from './HeroBits'
import { LearningPath } from './LearningPath'
import { useLocale } from '@/shared/i18n'
import { useCourse } from './useCourse'
import { PlayerCard } from '@/features/game/PlayerCard'
import { useGame } from '@/features/game/useGame'
import { completedKeys } from '@/features/game/progress'
import { readReviews, reviewQueue } from '@/features/review/review'
import { useStudent } from '@/features/student/context'

export function HomePage() {
  const { t } = useLocale()
  const { failed } = useCourse()
  const { progress, ready } = useStudent()
  const { units, stats } = useGame()
  const completed = completedKeys(progress)
  const due = reviewQueue(units, progress, readReviews()).filter((item) => item.isDue).length
  const { next, steps, lessonsDone, lessonsTotal } = stats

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
        {steps > 0 ? <PlayerCard /> : <HeroBits />}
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
        <p className="home__path-links">
          {completed.size > 0 ? (
            <Link to="/review" data-testid="open-review">
              {due > 0 ? t('review.openDue', { n: due }) : t('review.open')}
            </Link>
          ) : null}
          <Link to="/library">{t('library.open')}</Link>
          <Link to="/glossary">{t('glossary.open')}</Link>
          <Link to="/lab?tab=experiments">{t('experiment.open')}</Link>
          <Link to="/lab">{t('lab.open')}</Link>
        </p>
        <LearningPath units={units} progress={progress} nextSlug={ready ? next?.slug : undefined} />
      </section>
    </main>
  )
}
