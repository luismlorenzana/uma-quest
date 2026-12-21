import {
  advancingDate, contactActor, contactGoals, contactScene, contactVisits, courtshipAccepted, formationOptions, friendship, recruited, rosterSeason, sceneOf, wardrobeLook,
  type Campaign, type CampaignInput, type Command, type Contact,
} from '@quest/domain/elarion'
import { ArtView } from './ArtView'
import { Conversation } from './Conversation'

type Panel = { input: CampaignInput; campaign: Campaign; send: (command: Command) => void }

export function ContactCard({ input, campaign, send, id, contact, openDates, showIdentity = true }: Panel & {
  id: string; contact: Contact; openDates?: (actor: string) => void; showIdentity?: boolean
}) {
  const actor = contactActor(input, contact)
  const look = wardrobeLook(input.presentation, actor.id, undefined, rosterSeason(campaign))
  const contacts = campaign.sister?.contacts
  const record = contacts?.records[id]
  const options = contactVisits(input, campaign, id)
  const goals = contactGoals(input, campaign, id).filter(visit => visit.id !== 'revisit' && (visit.missing.length || visit.friendshipNeeded))
  const busy = campaign.sister && advancingDate(campaign.sister.wheel) ? 'Finish the date'
    : campaign.scene || contacts?.active ? 'Finish the conversation' : campaign.chapter ? 'Return to the itinerary' : undefined
  const chapterName = (key: string) => {
    const chapter = input.chapters[key]!
    return chapter.kind === 'scene' ? sceneOf(input, key).name : chapter.name
  }
  const courting = courtshipAccepted(contacts, id)
  const hasDate = input.schema === 2 && Object.values(input.crownwheel.dates)
    .some(route => 'contact' in route.consent && route.consent.contact === id)
  return <section className="e-panel e-contact" aria-label={actor.name}>
    <div className="e-contact-name">
      {showIdentity && (input.schema !== 2 || !input.canon || record?.introduction?.outcome === 'read') &&
        <ArtView binding={look.portrait} backup={look.portraitBackup} className="e-portrait" fallback />}
      <div>
        {showIdentity && <h4>{actor.name}</h4>}
        {recruited(campaign, id) ? <p>Recruited · Friendship {friendship(campaign, id, contact)}</p>
          : record?.recruitment?.outcome === 'declined' ? <p>Recruitment declined</p> : null}
        {courting ? <p>Courting</p> : record?.courtship?.outcome === 'declined' ? <p>Courtship declined</p> : null}
      </div>
    </div>
    {options.map(({ id: event, scene }) => <button className="e-button" type="button" key={event}
      onClick={() => send({ kind: 'begin-contact', contact: id, event })}>
      {event === 'recruitment' ? contact.recruitment.invitedBy === 'contact' ? 'Hear invitation' : 'Offer invitation' : scene.name}
    </button>)}
    {busy ? <p className="e-muted">{busy}</p> : goals.map(goal => <div className="e-contact-goal" key={goal.id}>
      <strong>{goal.scene.name}</strong>
      {goal.missing.length > 0 && <p>Complete {goal.missing.map(chapterName).join(', ')}</p>}
      {goal.friendshipNeeded > 0 && <p>{goal.friendshipNeeded} more friendship {goal.friendshipNeeded === 1 ? 'visit' : 'visits'}</p>}
    </div>)}
    {hasDate && openDates && (input.schema !== 2 || !input.canon || record?.introduction?.outcome === 'read') && <button className="e-button" type="button" onClick={() => openDates(actor.id)}>Dates</button>}
  </section>
}

export function ContactConversation({ input, contact, campaign, send }: Panel & { contact: Contact }) {
  const active = campaign.sister!.contacts!.active!
  const scene = contactScene(contact, active.event)!
  const art = input.presentation?.contacts?.[active.contact]?.[active.event]
  if (!active.awaitingDecision) return <Conversation input={input} art={art} scene={scene} choices={active.choices}
    cursor={active.cursor} send={send} consumer="recruitment" />
  return <section className="e-scene" aria-label={scene.name}>
    <h2>{scene.name}</h2>
    <ArtView binding={art?.splash} className="e-scene-splash" />
    <div className="e-actions">
      <button className="e-button e-primary" type="button" onClick={() => send({ kind: 'contact-decision', accept: true })}>
        {active.event === 'courtship' ? 'Agree to court' : contact.recruitment.invitedBy === 'contact' ? 'Accept invitation' : 'Invite to the party'}
      </button>
      <button className="e-button" type="button" onClick={() => send({ kind: 'contact-decision', accept: false })}>Decline</button>
    </div>
  </section>
}

export function FormationPicker({ input, campaign, send, chapter, district }: Panel & { chapter: string; district: string }) {
  const options = formationOptions(input, campaign, chapter, district)
  if (!options.length) return null
  return <section className="e-panel" aria-label="Formation">
    <h3>Formation</h3>
    <div className="e-actions">
      {[...new Set(options.map(option => option.seat))].map(seat => {
        const choices = options.filter(option => option.seat === seat)
        return <label key={seat} className="e-formation-choice">
          {input.actors[input.seats[seat]!.actor]!.name}’s slot
          <select className="e-button" value={choices.find(option => option.selected)?.contact ?? ''}
            onChange={event => send({ kind: 'contact-formation', seat, contact: event.currentTarget.value || null })}>
            <option value="">Keep original</option>
            {choices.map(option => <option key={option.contact} value={option.contact}>{option.actor.name}</option>)}
          </select>
        </label>
      })}
    </div>
  </section>
}
