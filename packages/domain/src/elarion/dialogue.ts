export type Reply = { id: string; label: string; then: readonly Dialogue[] }
export type Dialogue =
  | { text: string; speaker?: string; expression?: string }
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

export type DialogueCursor = { cursor: number; choices: Record<string, string> }
export type DialogueCommand = { kind: 'next' | 'skip' } | { kind: 'choose'; id: string; option: string }

export function stepDialogue(steps: readonly Dialogue[], state: DialogueCursor, command: DialogueCommand) {
  const beats = resolveDialogue(steps, state.choices)
  const beat = beats[state.cursor]
  if (!beat) return null
  if ('choice' in beat) {
    if (command.kind !== 'choose' || command.id !== beat.choice || !beat.options.some(o => o.id === command.option)) return null
    const progress = { cursor: state.cursor + 1, choices: { ...state.choices, [beat.choice]: command.option } }
    return { progress, finished: !resolveDialogue(steps, progress.choices)[progress.cursor] }
  }
  if (command.kind === 'choose') return null
  const nextChoice = command.kind === 'skip' ? beats.findIndex((entry, i) => i > state.cursor && 'choice' in entry) : -1
  const cursor = command.kind === 'next' ? state.cursor + 1 : nextChoice >= 0 ? nextChoice : beats.length
  return { progress: { cursor, choices: state.choices }, finished: cursor >= beats.length }
}
