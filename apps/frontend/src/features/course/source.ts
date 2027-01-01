import type { Locale } from '@/shared/i18n'
import { getBackend, requestJson } from '@/shared/api'
import { localize } from '@/shared/i18n/localize'
import type { LessonDetail, Term, Unit } from './types'

const contentUrl = (file: string) => `${import.meta.env.BASE_URL}content/${file}`

/** The files hold both languages; the API answers in the one requested. */
async function load<T>(apiPath: string, file: string, locale: Locale): Promise<T> {
  if ((await getBackend()) === 'api') {
    return requestJson<T>(`/api/v1/${apiPath}?locale=${locale}`)
  }
  return localize(await requestJson(contentUrl(file)), locale) as T
}

const courses = new Map<Locale, Promise<Unit[]>>()

/** Several screens need the course: it is requested once per language. */
export function loadCourse(locale: Locale): Promise<Unit[]> {
  const saved = courses.get(locale)
  if (saved) return saved
  const course = load<Unit[]>('course', 'course.json', locale)
  courses.set(locale, course)
  course.catch(() => courses.delete(locale))
  return course
}

export const loadLesson = (slug: string, locale: Locale) => {
  const name = encodeURIComponent(slug)
  return load<LessonDetail>(`lessons/${name}`, `lessons/${name}.json`, locale)
}

const glossaries = new Map<Locale, Promise<Term[]>>()

/** The glossary never changes with the student, so it is always a file. */
export function loadGlossary(locale: Locale): Promise<Term[]> {
  const saved = glossaries.get(locale)
  if (saved) return saved
  const glossary = requestJson(contentUrl('glossary.json')).then((terms) => localize(terms, locale) as Term[])
  glossaries.set(locale, glossary)
  glossary.catch(() => glossaries.delete(locale))
  return glossary
}
