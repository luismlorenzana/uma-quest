import {
  canEditLoadouts, contactActor, contactAtHost, contactVisits, contactsOf, deferredCourtship, districtChapters, districtRoster, discoveredHeroines,
  chapterNeeds, GIFT_LABEL, heroineOpeningSeat, heroineRouteFor, heroineTier, relationshipOf, rosterSeason, sceneOf, TECHNIQUE_LABEL, TECHNIQUES, wardrobeLook, WEAPON_LABEL, WEAPONS,
  type Campaign, type CampaignInput, type Command, type Technique, type Weapon,
} from '@quest/domain/elarion'
import { useState } from 'react'
import { ArtView } from './ArtView'
import { ContactCard } from './ContactsView'
import type { CanonIdentity } from './canon-roster'

type Props = {
  input: CampaignInput
  campaign: Campaign
  canonRoster?: ReadonlyMap<string, CanonIdentity>
  district: string
  send: (command: Command) => void
  selected?: string
  select: (actor?: string) => void
  openChapter: (chapter: string) => void
  openDates: (actor: string) => void
}

export function HeroinesView({ input, campaign, canonRoster, district, send, selected, select, openChapter, openDates }: Props) {
  const name = (actor: { id: string; name: string }) => canonRoster?.get(actor.id)?.displayName ?? actor.name
  const [search, setSearch] = useState('')
  const known = discoveredHeroines(input, campaign)
  const local = districtRoster(input, campaign, district)
  const contacts = Object.entries(contactsOf(input)).filter(([, contact]) => contact.district === district)
  const chapters = districtChapters(input, campaign)
  const selectedRoute = selected ? heroineRouteFor(input, selected) : undefined
  const meetChapter = selectedRoute && chapters.includes(selectedRoute.opening) ? selectedRoute.opening : undefined
  const actor = selected && (known.has(selected) || meetChapter) ? input.actors[selected] : undefined
  const matching = Object.values(input.actors).filter(candidate =>
    known.has(candidate.id) && name(candidate).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))

  if (!actor) {
    return <section aria-label="Heroines">
      <h2>Heroines</h2>
      {known.size > 0 && <label className="e-heroine-search">Search <input type="search" className="e-button"
        value={search} onChange={event => setSearch(event.currentTarget.value)} /></label>}
      <div className="e-grid">
        {matching.map(candidate => <button key={candidate.id} className="e-button e-card" type="button" onClick={() => select(candidate.id)}>
          <strong data-canon-id={canonRoster?.get(candidate.id)?.id}>{name(candidate)}</strong>
          {local.some(fighter => fighter.id === candidate.id) && <span>{input.districts[district]!.name}</span>}
        </button>)}
        {!search && chapters.flatMap(id => {
          const seat = heroineOpeningSeat(input, id)
          const face = seat ? input.actors[input.seats[seat]!.actor] : undefined
          const route = face && heroineRouteFor(input, face.id)
          if (route && route.opening !== id) return []
          return face && !known.has(face.id)
            ? [<button key={id} type="button" className="e-button e-card" onClick={() => {
              if (heroineRouteFor(input, face.id)?.opening === id) select(face.id)
              else openChapter(id)
            }}>
              <strong>Meet {name(face)}</strong><span>{input.districts[district]!.name}</span>
            </button>] : []
        })}
        {!search && contacts.flatMap(([id, contact]) => {
          const face = contactActor(input, contact)
          return !known.has(face.id) && contactVisits(input, campaign, id).some(visit => visit.id === 'introduction')
            ? [<button key={id} type="button" className="e-button e-card"
              onClick={() => send({ kind: 'begin-contact', contact: id, event: 'introduction' })}>
              <strong>Meet {name(face)}</strong><span>{input.districts[district]!.name}</span>
            </button>] : []
        })}
      </div>
      {search && !matching.length ? <p>No matching heroines.</p> : !known.size && <p>Meet the fives on the road.</p>}
    </section>
  }

  if (!known.has(actor.id) && meetChapter) {
    return <section className="e-panel e-heroine-profile" aria-label={name(actor)}>
      <button type="button" className="e-button" onClick={() => select()}>Back to Heroines</button>
      <h2 data-canon-id={canonRoster?.get(actor.id)?.id}>{name(actor)}</h2>
      <button type="button" className="e-button" onClick={() => openChapter(meetChapter)}>Start chapter · {sceneOf(input, meetChapter).name}</button>
    </section>
  }

  const route = selectedRoute
  const tier = route && heroineTier(campaign, route)
  const opening = route && chapters.includes(route.opening) ? route.opening : undefined
  const milestones = route ? [route.friend.chapter, route.trusted.chapter, route.courtship.chapter, route.commitment.chapter] : []
  const ending = route && !campaign.read.includes(route.ending) ? route.ending : undefined
  const endingNeed = ending ? chapterNeeds(input, ending).find(id => !campaign.read.includes(id) && !campaign.completed.includes(id)) : undefined
  const endingChapter = endingNeed && input.chapters[endingNeed]
  const endingRank = ending ? relationshipOf(input, ending)?.rank : undefined
  const look = wardrobeLook(input.presentation, actor.id, undefined, rosterSeason(campaign))
  const bond = campaign.sister?.bonds[actor.id]
  const loadout = campaign.loadouts[actor.id] ?? actor
  const editable = canEditLoadouts(input, campaign)
  const routes = input.schema === 2 ? Object.values(input.crownwheel.dates)
    .filter(route => input.seats[route.seat]?.actor === actor.id) : []
  const invitation = Object.keys(input.chapters).find(id => deferredCourtship(input, campaign, id)?.actor === actor.id)
  const availableContact = contacts.find(([, contact]) => contactActor(input, contact).id === actor.id
    && contactAtHost(input, campaign, contact))
  return <section className="e-panel e-heroine-profile" aria-label={name(actor)}>
    <button type="button" className="e-button" onClick={() => select()}>Back to Heroines</button>
    <ArtView binding={look.portrait} backup={look.portraitBackup} className="e-portrait" fallback />
    <h2 data-canon-id={canonRoster?.get(actor.id)?.id}>{name(actor)}</h2><p className="e-muted">{GIFT_LABEL[actor.gift]}</p>
    {route && <p aria-label="Relationship tier">{tier ?? 'Met'}</p>}
    {opening && <button type="button" className="e-button" onClick={() => openChapter(opening)}>Start chapter · {sceneOf(input, opening).name}</button>}
    {campaign.sister && <p>Vow {bond?.vow ?? 0}/100{bond && ' · Rank ' + bond.rank}</p>}
    {bond && routes[0] && <p className="e-muted">{routes[0].perks[bond.rank - 1]}</p>}
    {invitation && <button type="button" className="e-button"
      onClick={() => send({ kind: 'revisit-courtship', id: invitation })}>Revisit courtship</button>}
    {routes.length > 0 && <button type="button" className="e-button" onClick={() => openDates(actor.id)}>Dates</button>}
    {chapters.filter(id => id !== ending && (milestones.includes(id) || relationshipOf(input, id)?.actor === actor.id)).map(id =>
      <button type="button" className="e-button" key={id} onClick={() => openChapter(id)}>{sceneOf(input, id).name}</button>)}
    {ending && (chapters.includes(ending)
      ? <button type="button" className="e-button" onClick={() => openChapter(ending)}>Personal ending · {sceneOf(input, ending).name}</button>
      : tier === 'True Love' && <p>{endingChapter && endingNeed ? 'Complete ' + (endingChapter.kind === 'scene' ? sceneOf(input, endingNeed).name : endingChapter.name)
        : endingRank && (bond?.rank ?? 0) < endingRank ? 'Reach bond rank ' + endingRank
          : input.chapters[ending]!.district !== district ? 'Return to ' + input.districts[input.chapters[ending]!.district]!.name
            : 'Complete the remaining ending requirements.'}</p>)}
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
