// Where a party is (Q22, SP71), for the map's picker and Home's Continue: in words, and as the screen to open. No stage
// code here, so Home can use it without loading the map.
import { isBuilt, placeById, placeName, type Save } from '@quest/domain'

/** Where a party stands, in words: a town, or floor n of its run. */
export function standsAt(save: Save, partyId: string): string {
  const p = save.parties.find((x) => x.id === partyId)
  if (!p) return ''
  return p.run ? `${placeName(p.run.dungeonId)}, floor ${p.run.waystone}` : placeName(p.at)
}

/** Where a party's screen is: its run's dungeon, or the built town it stands in (else the home town). */
export function routeOf(save: Save, partyId: string): string {
  const p = save.parties.find((x) => x.id === partyId)
  if (!p) return '/map'
  if (p.run) return `/dungeon/${p.run.dungeonId}`
  const kind = placeById(p.at)?.kind
  return isBuilt(p.at) && (kind === 'town' || kind === 'hub') ? `/town/${p.at}` : '/town/warrior-1'
}
