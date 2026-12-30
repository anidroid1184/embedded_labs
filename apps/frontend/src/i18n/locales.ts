export type Locale = 'es' | 'en'

export const LOCALE_STORAGE_KEY = 'embedded_labs_locale'

export function detectDefaultLocale(): Locale {
  if (typeof navigator === 'undefined') return 'en'
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'
}

export function normalizeLocale(value: string | null | undefined): Locale {
  if (value && value.toLowerCase().startsWith('es')) return 'es'
  return 'en'
}

export function readStoredLocale(): Locale | null {
  if (typeof localStorage === 'undefined') return null
  const stored = localStorage.getItem(LOCALE_STORAGE_KEY)
  return stored === null ? null : normalizeLocale(stored)
}

export function storeLocale(locale: Locale): void {
  localStorage.setItem(LOCALE_STORAGE_KEY, locale)
}
