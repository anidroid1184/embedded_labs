import type { Locale } from '../../i18n'

/** Replaces every { es, en } inside value with one language. */
export function localize(value: unknown, locale: Locale): unknown {
  if (Array.isArray(value)) return value.map((item) => localize(item, locale))
  if (value === null || typeof value !== 'object') return value

  const entries = Object.entries(value)
  if (entries.length > 0 && entries.every(([key]) => key === 'es' || key === 'en')) {
    return (value as Partial<Record<Locale, string>>)[locale] ?? entries[0][1]
  }
  return Object.fromEntries(entries.map(([key, item]) => [key, localize(item, locale)]))
}
