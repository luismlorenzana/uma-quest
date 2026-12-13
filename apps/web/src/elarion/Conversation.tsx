import { resolveDialogue, SCENES, type Choices, type Command, type SceneId } from '@quest/domain/elarion'
import { useState } from 'react'

type Props = {
  scene: SceneId
  choices: Choices
  cursor: number
  send: (command: Command) => void
}

function Words({ speaker, text }: { speaker?: string; text: string }) {
  return <div className="e-words" aria-live="polite">{speaker && <span>{speaker}</span>}<p>{text}</p></div>
}

export function Conversation({ scene, choices, cursor, send }: Props) {
  const chapter = SCENES[scene]
  const beat = resolveDialogue(chapter.steps, choices)[cursor]
  if (!beat) return null
  return (
    <section className="e-scene" aria-label={chapter.name}>
      <h2>{chapter.name}</h2>
      {'choice' in beat ? (
        <>
          <Words text={beat.prompt} />
          <div className="e-actions">{beat.options.map(option => (
            <button type="button" className="e-button" key={option.id}
              onClick={() => send({ kind: 'choose', id: beat.choice, option: option.id })}>{option.label}</button>
          ))}</div>
        </>
      ) : (
        <>
          <Words speaker={beat.speaker} text={beat.text} />
          <div className="e-actions">
            <button type="button" className="e-button e-primary" onClick={() => send({ kind: 'next' })}>Next</button>
            <button type="button" className="e-button" onClick={() => send({ kind: 'skip' })}>Skip</button>
          </div>
        </>
      )}
    </section>
  )
}

export function ConversationReplay({ scene, choices, close }: { scene: SceneId; choices: Choices; close: () => void }) {
  const [cursor, setCursor] = useState(0)
  const chapter = SCENES[scene]
  const beats = resolveDialogue(chapter.steps, choices)
  const beat = beats[cursor]
  const answer = beat && 'choice' in beat ? beat.options.find(o => o.id === choices[beat.choice]) : null
  return (
    <section className="e-scene" aria-label="Scene replay">
      <h2>{chapter.name}</h2>
      {beat && ('choice' in beat ? <Words text={answer?.label ?? beat.prompt} /> : <Words speaker={beat.speaker} text={beat.text} />)}
      <div className="e-actions">
        {cursor + 1 < beats.length && <button type="button" className="e-button e-primary" onClick={() => setCursor(cursor + 1)}>Next</button>}
        <button type="button" className="e-button" onClick={close}>Back to journal</button>
      </div>
    </section>
  )
}
