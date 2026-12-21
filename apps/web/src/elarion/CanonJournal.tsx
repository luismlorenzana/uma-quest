import { contactJournal, contactsOf, contactScene, kingdomOf, sceneOf, type CampaignReceipt } from '@quest/domain/elarion'
import { useState } from 'react'
import { ChapterReplay, ConversationReplay, SavedReplay } from './Conversation'
import type { ExpeditionSession } from './CanonEntry'

type Memory = { kind: 'chapter'; id: string } | { kind: 'contact'; id: string }
type EncounterReceipt = Extract<CampaignReceipt, { kind: 'battle' }>

export function CanonJournal({ profile, release }: ExpeditionSession) {
  const [memory, setMemory] = useState<Memory>()
  const { input } = release
  const { campaign, receipts } = profile
  const contacts = contactJournal(input, campaign)
  const encounters = receipts.filter((receipt): receipt is EncounterReceipt => receipt.kind === 'battle')
  const close = () => setMemory(undefined)
  if (memory?.kind === 'chapter') {
    const pinned = receipts.find(row => (row.kind === 'relationship' || row.kind === 'chapter') && row.chapter === memory.id)?.ref ?? release.ref
    return <ChapterReplay current={release} pinned={pinned} chapter={memory.id} choices={campaign.choices} close={close} />
  }
  const entry = memory?.kind === 'contact' ? contacts.find(row => row.id === memory.id) : undefined
  if (entry) {
    const pinned = receipts.findLast(row => row.kind === 'contact' && row.contact === entry.contact && row.event === entry.event)?.ref ?? release.ref
    return <SavedReplay current={release} pinned={pinned} close={close}>{saved => {
      const contact = contactsOf(saved.input)[entry.contact]
      const scene = contact && contactScene(contact, entry.event)
      return scene ? <ConversationReplay input={saved.input} scene={scene}
        art={saved.input.presentation?.contacts?.[entry.contact]?.[entry.event]} choices={entry.record.choices}
        outcome={entry.record.outcome} close={close} /> : <>
        <p role="status">Saved episode unavailable</p>
        <button type="button" className="e-button" onClick={close}>Back to journal</button>
      </>
    }}</SavedReplay>
  }

  const routes = kingdomOf(input)?.routes
  return <>
    {campaign.read.length + contacts.length + encounters.length === 0 && <p>No memories yet.</p>}
    <div className="e-grid">
      {campaign.read.map(id => <button type="button" className="e-button e-card" key={id} onClick={() => setMemory({ kind: 'chapter', id })}>
        <strong>{sceneOf(input, id).name}</strong><span>{routes?.[id]?.location ?? input.districts[input.chapters[id]!.district]!.name}</span>
      </button>)}
      {contacts.map(row => <button type="button" className="e-button e-card" key={row.id} onClick={() => setMemory({ kind: 'contact', id: row.id })}>
        <strong>{row.scene.name}</strong><span>{row.actor}</span>
      </button>)}
    </div>
    {encounters.length > 0 && <section className="e-panel"><h3>Encounters</h3>
      <ul>{encounters.map(row => {
        const chapter = input.chapters[row.chapter]
        return <li key={row.revision}>{chapter?.kind === 'encounter' ? chapter.name : row.chapter} · {row.result === 'victory' ? 'Victory' : 'Defeat'}</li>
      })}</ul>
    </section>}
  </>
}
