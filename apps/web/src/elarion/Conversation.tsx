import { resolveDialogue, wardrobeLook, type ArtCue, type CampaignInput, type Choices, type Command, type Scene } from '@quest/domain/elarion'
import { useState } from 'react'
import { ArtView } from './ArtView'

type Props = {
  input: CampaignInput
  art?: ArtCue
  scene: Scene
  choices: Choices
  cursor: number
  send: (command: Command) => void
}

function Words({ input, art, speaker, text }: { input: CampaignInput; art?: ArtCue; speaker?: string; text: string }) {
  const portrait = speaker ? wardrobeLook(input.presentation, speaker, art?.actors?.[speaker]) : undefined
  const name = speaker && (input.actors[speaker]?.name ?? input.speakers[speaker])
  return <div className="e-words" aria-live="polite">
    {speaker && <ArtView binding={portrait?.portrait} backup={portrait?.portraitBackup} className="e-portrait" fallback />}
    {name && <span>{name}</span>}<p>{text}</p>
  </div>
}

export function Conversation({ input, art, scene, choices, cursor, send }: Props) {
  const beat = resolveDialogue(scene.steps, choices)[cursor]
  if (!beat) return null
  return (
    <section className="e-scene" aria-label={scene.name}>
      <h2>{scene.name}</h2>
      <ArtView binding={art?.splash} className="e-scene-splash" />
      {'choice' in beat ? (
        <>
          <Words input={input} art={art} text={beat.prompt} />
          <div className="e-actions">{beat.options.map(option => (
            <button type="button" className="e-button" key={option.id}
              onClick={() => send({ kind: 'choose', id: beat.choice, option: option.id })}>{option.label}</button>
          ))}</div>
        </>
      ) : (
        <>
          <Words input={input} art={art} speaker={beat.speaker} text={beat.text} />
          <div className="e-actions">
            <button type="button" className="e-button e-primary" onClick={() => send({ kind: 'next' })}>Next</button>
            <button type="button" className="e-button" onClick={() => send({ kind: 'skip' })}>Skip</button>
          </div>
        </>
      )}
    </section>
  )
}

export function ConversationReplay({ input, scene, choices, close, outcome, art }: {
  input: CampaignInput; scene: Scene; choices: Choices; close: () => void; outcome?: 'read' | 'accepted' | 'declined'; art?: ArtCue
}) {
  const [cursor, setCursor] = useState(0)
  const beats = resolveDialogue(scene.steps, choices)
  const beat = beats[cursor]
  const answer = beat && 'choice' in beat ? beat.options.find(o => o.id === choices[beat.choice]) : null
  return (
    <section className="e-scene" aria-label="Scene replay">
      <h2>{scene.name}</h2>
      <ArtView binding={art?.splash} className="e-scene-splash" />
      {beat && ('choice' in beat ? <Words input={input} art={art} text={answer?.label ?? beat.prompt} /> : <Words input={input} art={art} speaker={beat.speaker} text={beat.text} />)}
      {cursor + 1 === beats.length && outcome && outcome !== 'read' && <p>{outcome === 'accepted' ? 'Accepted' : 'Declined'}</p>}
      <div className="e-actions">
        {cursor + 1 < beats.length && <button type="button" className="e-button e-primary" onClick={() => setCursor(cursor + 1)}>Next</button>}
        <button type="button" className="e-button" onClick={close}>Back to journal</button>
      </div>
    </section>
  )
}
