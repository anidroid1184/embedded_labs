import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useLocale } from '@/shared/i18n'
import { playSound } from '@/shared/sound'
import { Confetti } from '@/features/game/Confetti'
import { Mascot } from '@/features/game/Mascot'
import { bestScore } from '@/features/game/progress'
import { useGame } from '@/features/game/useGame'
import { useStudent } from '@/features/student/context'
import type { ArcadeGame } from '@/features/student/types'
import { ArcadeRound } from './ArcadeRound'
import { GAMES } from './games'

type Result = { game: ArcadeGame; score: number; record: boolean }

export function ArcadePage() {
  const { t } = useLocale()
  const { rounds, addRound, ready, failed } = useStudent()
  const { stats } = useGame()
  const [playing, setPlaying] = useState<ArcadeGame | null>(null)
  const [result, setResult] = useState<Result | null>(null)

  if (!ready) return null

  function start(game: ArcadeGame) {
    setResult(null)
    setPlaying(game)
  }

  function end(game: ArcadeGame, score: number) {
    playSound('done')
    setPlaying(null)
    setResult({ game, score, record: score > bestScore(rounds, game) })
    if (score > 0) void addRound({ game, score })
  }

  if (playing) {
    return (
      <main className="page-shell arcade">
        <button type="button" className="back-link" onClick={() => setPlaying(null)}>
          {t('arcade.quit')}
        </button>
        <h1>{t(`arcade.${playing}`)}</h1>
        <p>{t(`arcade.${playing}.how`)}</p>
        <ArcadeRound game={playing} onEnd={(score) => end(playing, score)} />
      </main>
    )
  }

  return (
    <main className="page-shell arcade">
      <h1>{t('arcade.title')}</h1>
      <p>{t('arcade.sub')}</p>
      {failed ? (
        <p className="error" role="alert">
          {t('player.saveError')}
        </p>
      ) : null}
      {result ? (
        <section className="arcade-result" role="status" data-testid="arcade-result">
          {result.record ? <Confetti /> : null}
          <Mascot mood={result.score > 0 ? 'happy' : 'sad'} />
          <div>
            <h2>{t('arcade.points', { n: result.score })}</h2>
            <p>{result.record ? t('arcade.record') : t('arcade.again')}</p>
          </div>
          <button type="button" className="btn btn--primary" onClick={() => start(result.game)}>
            {t('arcade.replay')}
          </button>
        </section>
      ) : null}
      <ul className="arcade__games">
        {GAMES.map(({ id, lesson }) => {
          const teaches = stats.lessons.find((state) => state.lesson.slug === lesson)
          const best = bestScore(rounds, id)
          const open = teaches?.complete === true
          return (
            <li key={id} className={open ? undefined : 'is-locked'}>
              <h2>{t(`arcade.${id}`)}</h2>
              <p>{t(`arcade.${id}.how`)}</p>
              <p className="arcade__best">
                {best > 0 ? t('arcade.best', { n: best }) : t('arcade.noBest')}
              </p>
              {open ? (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => start(id)}
                  data-testid={`play-${id}`}
                >
                  {t('arcade.play')}
                </button>
              ) : (
                <Link className="btn btn--ghost" to={`/lessons/${lesson}`}>
                  {t('arcade.unlock', { title: teaches?.lesson.title ?? '' })}
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </main>
  )
}
