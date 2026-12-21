import {
  canEditLoadouts, contactActor, contactAtHost, contactVisits, contactsOf, deferredCourtship, districtChapters, districtRoster, discoveredHeroines,
  GIFT_LABEL, relationshipOf, rosterSeason, sceneOf, TECHNIQUE_LABEL, TECHNIQUES, wardrobeLook, WEAPON_LABEL, WEAPONS,
  type Campaign, type CampaignInput, type Command, type Technique, type Weapon,
} from '@quest/domain/elarion'
import { useState } from 'react'
import { ArtView } from './ArtView'
import { ContactCard } from './ContactsView'

type Props = {
  input: CampaignInput
  campaign: Campaign
  district: string
  send: (command: Command) => void
  selected?: string
  select: (actor?: string) => void
  openChapter: (chapter: string) => void
  openDates: (actor: string) => void
}

export function HeroinesView({ input, campaign, district, send, selected, select, openChapter, openDates }: Props) {
  const [search, setSearch] = useState('')
  const known = discoveredHeroines(input, campaign)
  const local = districtRoster(input, campaign, district)
  const contacts = Object.entries(contactsOf(input)).filter(([, contact]) => contact.district === district)
  const chapters = districtChapters(input, campaign)
  const actor = selected && known.has(selected) ? input.actors[selected] : undefined
  const matching = Object.values(input.actors).filter(candidate =>
    known.has(candidate.id) && candidate.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))

  if (!actor) {
    return <section aria-label="Heroines">
      <h2>Heroines</h2>
      {known.size > 0 && <label className="e-heroine-search">Search <input type="search" className="e-button"
        value={search} onChange={event => setSearch(event.currentTarget.value)} /></label>}
      <div className="e-grid">
        {matching.map(candidate => <button key={candidate.id} className="e-button e-card" type="button" onClick={() => select(candidate.id)}>
          <strong>{candidate.name}</strong>
          {local.some(fighter => fighter.id === candidate.id) && <span>{input.districts[district]!.name}</span>}
        </button>)}
        {!search && chapters.flatMap(id => {
          const chapter = input.chapters[id]!
          const face = chapter.kind === 'scene' && chapter.opening ? input.actors[input.seats[chapter.opening]!.actor] : undefined
          return face && !known.has(face.id)
            ? [<button key={id} type="button" className="e-button e-card" onClick={() => openChapter(id)}>
              <strong>Meet {face.name}</strong><span>{input.districts[district]!.name}</span>
            </button>] : []
        })}
        {!search && contacts.flatMap(([id, contact]) => {
          const face = contactActor(input, contact)
          return !known.has(face.id) && contactVisits(input, campaign, id).some(visit => visit.id === 'introduction')
            ? [<button key={id} type="button" className="e-button e-card"
              onClick={() => send({ kind: 'begin-contact', contact: id, event: 'introduction' })}>
              <strong>Meet {face.name}</strong><span>{input.districts[district]!.name}</span>
            </button>] : []
        })}
      </div>
      {search && !matching.length ? <p>No matching heroines.</p> : !known.size && <p>Meet the fives on the road.</p>}
    </section>
  }

  const look = wardrobeLook(input.presentation, actor.id, undefined, rosterSeason(campaign))
  const bond = campaign.sister?.bonds[actor.id]
  const loadout = campaign.loadouts[actor.id] ?? actor
  const editable = canEditLoadouts(input, campaign)
  const routes = input.schema === 2 ? Object.values(input.crownwheel.dates)
    .filter(route => input.seats[route.seat]?.actor === actor.id) : []
  const invitation = Object.keys(input.chapters).find(id => deferredCourtship(input, campaign, id)?.actor === actor.id)
  const availableContact = contacts.find(([, contact]) => contactActor(input, contact).id === actor.id
    && contactAtHost(input, campaign, contact))
  return <section className="e-panel e-heroine-profile" aria-label={actor.name}>
    <button type="button" className="e-button" onClick={() => select()}>Back to Heroines</button>
    <ArtView binding={look.portrait} backup={look.portraitBackup} className="e-portrait" fallback />
    <h2>{actor.name}</h2><p className="e-muted">{GIFT_LABEL[actor.gift]}</p>
    {campaign.sister && <p>Vow {bond?.vow ?? 0}/100{bond && ' · Rank ' + bond.rank}</p>}
    {bond && routes[0] && <p className="e-muted">{routes[0].perks[bond.rank - 1]}</p>}
    {invitation && <button type="button" className="e-button"
      onClick={() => send({ kind: 'revisit-courtship', id: invitation })}>Revisit courtship</button>}
    {routes.length > 0 && <button type="button" className="e-button" onClick={() => openDates(actor.id)}>Dates</button>}
    {chapters.filter(id => relationshipOf(input, id)?.actor === actor.id).map(id =>
      <button type="button" className="e-button" key={id} onClick={() => openChapter(id)}>{sceneOf(input, id).name}</button>)}
    {availableContact && <ContactCard input={input} campaign={campaign} send={send} id={availableContact[0]} contact={availableContact[1]} showIdentity={false} />}
    {local.some(candidate => candidate.id === actor.id) && <>
      <label>Weapon<select className="e-button" disabled={!editable} value={loadout.weapon}
        onChange={event => send({ kind: 'loadout', id: actor.id, loadout: { weapon: event.currentTarget.value as Weapon, technique: loadout.technique } })}>
        {WEAPONS.map(weapon => <option key={weapon} value={weapon}>{WEAPON_LABEL[weapon]}</option>)}
      </select></label>
      <label>Technique<select className="e-button" disabled={!editable} value={loadout.technique}
        onChange={event => send({ kind: 'loadout', id: actor.id, loadout: { weapon: loadout.weapon, technique: event.currentTarget.value as Technique } })}>
        {TECHNIQUES.map(technique => <option key={technique} value={technique}>{TECHNIQUE_LABEL[technique]}</option>)}
      </select></label>
    </>}
  </section>
}
