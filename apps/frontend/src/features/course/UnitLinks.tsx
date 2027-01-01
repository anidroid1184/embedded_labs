import { useLocale } from '@/shared/i18n'
import type { UnitLink } from './types'

export function LinkList({ links }: { links: UnitLink[] }) {
  const { t } = useLocale()
  return (
    <ul className="link-list">
      {links.map((link) => (
        <li key={link.url}>
          <a href={link.url} target="_blank" rel="noreferrer">
            {link.title}
          </a>
          <span>
            {t(`links.${link.kind}`)}, {t(`links.${link.lang}`)}
          </span>
          <p>{link.note}</p>
        </li>
      ))}
    </ul>
  )
}

/** Where to keep reading after the unit. */
export function UnitLinks({ links }: { links: UnitLink[] }) {
  const { t } = useLocale()
  if (links.length === 0) return null
  return (
    <details className="unit-links">
      <summary>{t('links.more', { n: links.length })}</summary>
      <LinkList links={links} />
    </details>
  )
}
