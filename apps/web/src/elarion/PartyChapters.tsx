import { availableDistricts, districtChapters, districtMap, kingdomOf, sceneOf, type Campaign, type CampaignInput, type WorldEvidence } from '@quest/domain/elarion'
import { useState } from 'react'

export function PartyChapters({ input, campaign, evidence, open, selectDistrict }: {
  input: CampaignInput
  campaign: Campaign
  evidence?: WorldEvidence
  open: (id: string) => void
  selectDistrict: (district: string) => void
}) {
  const [selected, setSelected] = useState<string>()
  if (input.schema !== 2 || !input.heroineRoutes || !campaign.sister) return null
  const routes = input.heroineRoutes
  const parties = Object.entries(input.districts).filter(([, party]) => party.seats.some(seat => routes[seat]))
  const available = availableDistricts(input, campaign)
  const local = selected && input.districts[selected]
  const ready = districtChapters(input, campaign, evidence)

  return <section className="e-panel" aria-label="Party chapters">
    {local ? <>
      <button type="button" className="e-button" onClick={() => setSelected(undefined)}>Back to parties</button>
      <h2>{local.name}</h2>
      <div className="e-grid">{local.seats.flatMap(seat => {
        const route = routes[seat]
        if (!route) return []
        const actor = input.actors[input.seats[seat]!.actor]!
        const complete = campaign.read.includes(route.opening)
        const map = districtMap(input, input.chapters[route.opening]!.district)
        const place = kingdomOf(input)?.routes[route.opening]?.location ?? map.places[map.chapters[route.opening] ?? map.start]!.name
        return [<button key={seat} type="button" className="e-button e-card" disabled={!ready.includes(route.opening)}
          onClick={() => open(route.opening)}>
          <strong>{actor.name}</strong><span>{sceneOf(input, route.opening).name} · {place}</span>
          {complete && <span>Completed</span>}
        </button>]
      })}</div>
    </> : <>
      <h2>Parties</h2>
      <div className="e-grid">{parties.map(([id, party]) =>
        <button key={id} type="button" className="e-button e-card" disabled={!available.includes(id)} onClick={() => {
          setSelected(id)
          if (campaign.sister?.district !== id) selectDistrict(id)
        }}>{party.name}</button>)}</div>
    </>}
  </section>
}
