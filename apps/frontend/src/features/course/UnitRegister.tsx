type UnitRegisterProps = { bits: boolean[]; label: string }

/** One bit per lesson: a completed lesson is a 1. */
export function UnitRegister({ bits, label }: UnitRegisterProps) {
  return (
    <span className="unit-register" role="img" aria-label={label}>
      {bits.map((on, index) => (
        <span key={index} className={on ? 'is-on' : undefined}>
          {on ? 1 : 0}
        </span>
      ))}
    </span>
  )
}
