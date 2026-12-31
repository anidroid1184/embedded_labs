import { useEffect, useRef, useState } from 'react'

import { useLocale } from '@/shared/i18n'
import { playSound } from '@/shared/sound'
import { useStudent } from '@/features/student/context'
import type { Badge } from './badges'
import { Mascot } from './Mascot'
import { PixelArt } from './PixelArt'
import { useGame } from './useGame'

type Toast = { key: string; badge?: Badge; level?: { number: number; name: string } }

const VISIBLE_MS = 5000

/** Announces new levels and badges, only when they were just earned. */
export function RewardToasts() {
  const { t } = useLocale()
  const { earnings } = useStudent()
  const { level, badges } = useGame()
  const [toasts, setToasts] = useState<Toast[]>([])
  const last = useRef({ earnings, level, badges })

  useEffect(() => {
    const before = last.current
    last.current = { earnings, level, badges }
    // Loading, restoring a backup or changing the language earns nothing
    if (before.earnings === earnings) return

    const had = new Set(before.badges.filter((badge) => badge.earned).map((badge) => badge.id))
    const added: Toast[] = badges
      .filter((badge) => badge.earned && !had.has(badge.id))
      .map((badge) => ({ key: badge.id, badge }))
    if (level.number > before.level.number) added.unshift({ key: `level-${level.number}`, level })
    if (added.length === 0) return
    playSound('reward')
    setToasts((current) => [...current, ...added])
  }, [earnings, level, badges])

  useEffect(() => {
    if (toasts.length === 0) return
    const id = window.setTimeout(() => setToasts((current) => current.slice(1)), VISIBLE_MS)
    return () => window.clearTimeout(id)
  }, [toasts])

  return (
    <div className="toasts" role="status">
      {toasts.slice(0, 3).map(({ key, badge, level: reached }) => (
        <div key={key} className="toast" data-testid="toast">
          {badge ? <PixelArt sprite={badge.sprite} /> : <Mascot mood="happy" />}
          <p>
            <span>{badge ? t('toast.badge') : t('toast.level')}</span>
            <strong>
              {badge
                ? t(`badge.${badge.id}`)
                : t('level.name', { n: reached?.number ?? 0, name: reached?.name ?? '' })}
            </strong>
          </p>
        </div>
      ))}
    </div>
  )
}
