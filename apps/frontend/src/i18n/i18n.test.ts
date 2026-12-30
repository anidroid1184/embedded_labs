import { describe, expect, it } from 'vitest'

import { localize } from '../lib/course/localize'
import { normalizeLocale } from './locales'

describe('i18n helpers', () => {
  it('normalizes locale codes', () => {
    expect(normalizeLocale('es-CO')).toBe('es')
    expect(normalizeLocale('en-US')).toBe('en')
    expect(normalizeLocale(null)).toBe('en')
  })

  it('picks one language at any depth and keeps everything else', () => {
    const step = {
      title: { es: 'Peso', en: 'Weight' },
      table: { rows: [[{ es: 'Sí', en: 'Yes' }, '128']] },
      challenge: { target: 5 },
    }
    expect(localize(step, 'es')).toEqual({
      title: 'Peso',
      table: { rows: [['Sí', '128']] },
      challenge: { target: 5 },
    })
  })
})
