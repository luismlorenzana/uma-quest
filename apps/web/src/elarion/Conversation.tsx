import { canonTextOnlySpeaker, resolveDialogue, sameContent, sceneArt, sceneOf, wardrobeLook, type ArtCue, type CampaignInput, type Choices, type Command, type ContentRef, type Scene } from '@quest/domain/elarion'
import { useEffect, useState, type ReactNode } from 'react'
import { ArtView, ElarionPresentation, useArtPreload } from './ArtView'
import { ElarionDialogue } from './ElarionDialogue'
import { useCrownbearerWords } from './Crownbearer'
import { readCampaignRelease, type LoadedRelease } from './pack'

type Props = {
  input: CampaignInput
  art?: ArtCue
  scene: Scene
  choices: Choices
  cursor: number
  send: (command: Command) => void
  consumer?: string
}

function Words({ input, art, speaker, expression, text, identity = '', consumer = 'dialogue' }: {
  input: CampaignInput; art?: ArtCue; speaker?: string; expression?: string; text: string; identity?: string; consumer?: string
}) {
  const words = useCrownbearerWords()
  const name = speaker && (input.actors[speaker]?.name ?? input.speakers[speaker])
  return <div className="e-words" aria-live="polite">
    {speaker && !canonTextOnlySpeaker(input, speaker) && <ElarionDialogue actor={speaker} label={name ?? speaker} appearance={art?.actors?.[speaker]}
      presentation={input.presentation} expression={expression} identity={identity} consumer={consumer} />}
    {name && <span>{name}</span>}<p>{words(text)}</p>
  </div>
}

export function Conversation({ input, art, scene, choices, cursor, send, consumer }: Props) {
  const words = useCrownbearerWords()
  const beats = resolveDialogue(scene.steps, choices)
  const beat = beats[cursor]
  const following = beats[cursor + 1]
  const next = following && 'text' in following ? following : undefined
  useArtPreload(next?.speaker && !canonTextOnlySpeaker(input, next.speaker) ? wardrobeLook(input.presentation, next.speaker, art?.actors?.[next.speaker], undefined, next.expression).portrait : undefined)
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
              onClick={() => send({ kind: 'choose', id: beat.choice, option: option.id })}>{words(option.label)}</button>
          ))}</div>
        </>
      ) : (
        <>
          <Words input={input} art={art} speaker={beat.speaker} expression={beat.expression} text={beat.text} consumer={consumer} identity={scene.name + ':' + cursor} />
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
      {beat && ('choice' in beat ? <Words input={input} art={art} text={answer?.label ?? beat.prompt} /> : <Words input={input} art={art} speaker={beat.speaker} expression={beat.expression} text={beat.text} consumer="replay" identity={scene.name + ':' + cursor} />)}
      {cursor + 1 === beats.length && outcome && outcome !== 'read' && <p>{outcome === 'accepted' ? 'Accepted' : 'Declined'}</p>}
      <div className="e-actions">
        {cursor + 1 < beats.length && <button type="button" className="e-button e-primary" onClick={() => setCursor(cursor + 1)}>Next</button>}
        <button type="button" className="e-button" onClick={close}>Back to journal</button>
      </div>
    </section>
  )
}

export function ChapterReplay({ current, pinned, chapter, choices, close }: {
  current: LoadedRelease; pinned: ContentRef; chapter: string; choices: Choices; close: () => void
}) {
  return <SavedReplay current={current} pinned={pinned} close={close}>{release =>
    <ConversationReplay input={release.input} scene={sceneOf(release.input, chapter)}
      art={sceneArt(release.input, chapter)} choices={choices} close={close} />
  }</SavedReplay>
}

export function SavedReplay({ current, pinned, close, children }: {
  current: LoadedRelease; pinned: ContentRef; close: () => void; children: (release: LoadedRelease) => ReactNode
}) {
  const [saved, setSaved] = useState<LoadedRelease>()
  const [failed, setFailed] = useState(false)
  const release = sameContent(current.ref, pinned) ? current : saved && sameContent(saved.ref, pinned) ? saved : undefined
  useEffect(() => {
    if (sameContent(current.ref, pinned)) return
    let open = true
    void readCampaignRelease(pinned).then(value => { if (open) setSaved(value) }, () => { if (open) setFailed(true) })
    return () => { open = false }
  }, [current.ref, pinned])
  if (!release) return <section className="e-panel">
    <p role="status">{failed ? 'Saved episode unavailable' : 'Opening saved episode…'}</p>
    <button className="e-button" type="button" onClick={close}>Back to journal</button>
  </section>
  return <ElarionPresentation release={release}>{children(release)}</ElarionPresentation>
}
