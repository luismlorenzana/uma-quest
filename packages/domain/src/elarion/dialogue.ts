export type Reply = { id: string; label: string; then: readonly Dialogue[] }
export type Dialogue =
  | { text: string; speaker?: string }
  | { choice: string; prompt: string; options: readonly Reply[] }
  | { when: string; is: string; then: readonly Dialogue[]; else?: readonly Dialogue[] }
export type Beat = Exclude<Dialogue, { when: string }>
export type Choices = Readonly<Record<string, string>>

/** Present the selected reply before the scene's original continuation. Pause even at a nested unread choice. */
export function resolveDialogue(steps: readonly Dialogue[], choices: Choices): Beat[] {
  const result: Beat[] = []
  function append(part: readonly Dialogue[]): boolean {
    for (const step of part) {
      if ('when' in step) {
        if (!append(choices[step.when] === step.is ? step.then : step.else ?? [])) return false
      } else {
        result.push(step)
        if ('choice' in step) {
          const option = step.options.find(o => o.id === choices[step.choice])
          if (!option || !append(option.then)) return false
        }
      }
    }
    return true
  }
  append(steps)
  return result
}
