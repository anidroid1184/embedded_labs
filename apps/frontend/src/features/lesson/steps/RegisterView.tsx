import type { CSSProperties } from 'react'

import { useLocale } from '@/shared/i18n'
import { formatHex, toBitArray } from '@/shared/bit-engine'
import type { StepRegister } from '@/features/course/types'

/** A register at rest, with its named fields underneath. */
export function RegisterView({ register }: { register: StepRegister }) {
  const { t } = useLocale()
  const { bitWidth, value, fields = [] } = register

  return (
    <figure className="register" style={{ '--bits': bitWidth } as CSSProperties}>
      <figcaption>
        <span>{t('register.label')}</span>
        <span>
          {formatHex(value, bitWidth)} = {value}
        </span>
      </figcaption>
      <div className="register__bits">
        {toBitArray(value, bitWidth).map((bit, index) => (
          <span key={index} className="register__cell">
            <span className="register__index">{bitWidth - 1 - index}</span>
            <span className={`bit-cell ${bit ? 'bit-cell--on' : 'bit-cell--off'}`}>{bit}</span>
          </span>
        ))}
        {fields.map((field) => (
          <span
            key={field.name}
            className="register__field"
            style={{ gridColumn: `${bitWidth - field.high} / ${bitWidth - field.low + 1}` }}
          >
            {field.name}
          </span>
        ))}
      </div>
    </figure>
  )
}
