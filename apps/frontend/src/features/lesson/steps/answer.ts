/** What every step with a right answer reports. */
export type AnswerProps = {
  /** Called once, with the tries it took. */
  onSolved: (attempts: number) => void
  onMiss: () => void
}
