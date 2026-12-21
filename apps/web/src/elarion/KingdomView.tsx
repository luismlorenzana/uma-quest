import {
  completedKingdom, districtChapters, finaleProgress, kingdomOf, sceneOf, type Campaign, type CampaignInput, type WorldEvidence,
} from '@quest/domain/elarion'

export function KingdomView({ input, campaign, evidence, refresh, refreshing, open, openMap }: {
  input: CampaignInput
  campaign: Campaign
  evidence?: WorldEvidence
  refresh: () => void
  refreshing: boolean
  open: (chapter: string) => void
  openMap?: () => void
}) {
  const kingdom = kingdomOf(input)!
  const progress = completedKingdom(input, campaign)!
  const route = districtChapters(input, campaign, evidence)
    .map(id => ({ id, chapter: input.chapters[id]!, site: kingdom.routes[id] }))
  const finale = kingdom.finale
  const realm = finaleProgress(input, campaign, evidence)
  return <section className="e-panel" aria-label="Kingdom itinerary">
    <h2>Kingdom itinerary</h2>
    {openMap && <button type="button" className="e-button" onClick={openMap}>District map</button>}
    <div className="e-actions" aria-label="Kingdom progress">
      <span className="e-place-tag">Crowned fives {progress.crownedFives}/{Object.keys(kingdom.crowns ?? {}).length}</span>
      <span className="e-place-tag">Stronghold crowns {progress.strongholdCrowns}/{Object.keys(kingdom.strongholds ?? {}).length}</span>
      <span className="e-place-tag">Restored Queens {progress.restoredQueens}</span>
    </div>
    {progress.strongholds.map(row => <p key={row.id}>{row.name} · {row.outcome === 'won-over' ? 'Won over' : 'Sent home'}</p>)}
    {route.length ? <div className="e-grid">{route.map(({ id, chapter, site }) =>
      <button type="button" key={id} className="e-button e-card" onClick={() => open(id)}>
        <strong>{chapter.kind === 'scene' ? sceneOf(input, id).name : chapter.name}</strong>
        <span>{site?.location ?? input.districts[chapter.district]!.name}</span>
      </button>)}</div> : <p>No kingdom chapters available in this district.</p>}
    {finale && realm && <section aria-label="First Hall requirements">
      <h3>First Hall</h3>
      <p>{realm.approaches}/{realm.required.approaches} approaches · {realm.crownedFives}/{realm.required.crownedFives} sworn fives · {realm.strongholdCrowns}/{realm.required.strongholdCrowns} stronghold crowns · {realm.restoredQueens}/{realm.required.restoredQueens} restored Queens</p>
      <p>Prism sides {realm.lit}/6</p>
      {evidence?.finaleElsewhere && <p>Continue the expedition that opened the First Hall.</p>}
      <button type="button" className="e-button" disabled={refreshing} onClick={refresh}>
        {refreshing ? 'Checking…' : 'Check realm progress'}
      </button>
    </section>}
  </section>
}
