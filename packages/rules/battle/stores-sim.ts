// A year of the kingdom's stores (docs/upkeep.md, "Gathering"), for the tests and the design export: the real kingdom module, day by
// day, with a careful player's roads and gathering. Like bots.ts, it isn't part of the game.
import type { World } from '@luismlorenzana/uma-engine'
import { GATHER, kingdom, type KingdomState } from './kingdom'
import { startTrip, type Trip } from './trip'
import { STAND_INS } from './kinds'
import { UPKEEP } from './upkeep'

const five = STAND_INS.map((s) => s.id)
const crowned = (n: number, k: Parameters<typeof startTrip>[4]): Trip => ({ ...startTrip(`party/${n}`, five, n, [], k), beat: 'crowned' })
const worldOf = (trips: Record<string, Trip> = {}): World => ({ read: (m: string) => (m === 'rpg' ? { trips } : undefined) } as unknown as World)
const start = (w = worldOf()): KingdomState => kingdom.start(w)
const day = (s: KingdomState, d: number, w = worldOf()): KingdomState => kingdom.hear!(s, { type: 'life/day', day: d } as never, w)
const act = (s: KingdomState, c: Parameters<typeof kingdom.apply>[1], w = worldOf()): KingdomState => kingdom.apply(s, c, w).state

/** A year of days (with `free`, a free walk a week too, once a castle's crowned): a road a week, which eats nine rations and the walls' four materials, wears out a mend, and brings five back;
 * gathering once a week; a caravan to each kingdom with a steward whenever one's home; whatever's over a reserve of materials to the
 * forge. Castles are crowned one a week. */
export function simulateYear(roadsAWeek: number, { free = false } = {}) {
  let s = start(), trips: Record<string, Trip> = {}, hungry = 0, short = 0, forged = 0, atCap = 0, weeks = 0, walks = 0
  const byWeek: { rations: number; materials: number }[] = []
  for (let d = 2; d <= 120; d++) {
    const w = worldOf(trips)
    s = day(s, d, w)
    if (d % 6 !== 0) continue
    weeks++
    s = act(s, { type: 'stores/gather' }, w)
    // With `free`, a free walk a week once a castle's crowned (docs/road.md, "Free roads"): three rests and two suppers, the chest, a mend
    // when worn, and the dungeon's hard fight's salvage; no walls, since a free walk has no siege.
    if (free && Object.keys(trips).length) {
      walks++
      const need = { rations: 3 * UPKEEP.rest + 2 * UPKEEP.supper.rations, materials: UPKEEP.mend }
      if ((s.have.rations ?? 0) < need.rations) hungry++
      s = { ...s, have: { rations: Math.max(0, (s.have.rations ?? 0) - need.rations + UPKEEP.chest.rations), materials: Math.max(0, (s.have.materials ?? 0) - need.materials + UPKEEP.chest.materials + UPKEEP.salvage.hard) } }
    }
    for (let r = 0; r < roadsAWeek; r++) {
      const need = { rations: 3 * UPKEEP.rest + 2 * UPKEEP.supper.rations + UPKEEP.walls.rations, materials: UPKEEP.walls.materials + UPKEEP.mend }
      if ((s.have.rations ?? 0) < need.rations) hungry++
      if ((s.have.materials ?? 0) < need.materials) short++
      s = { ...s, have: { rations: Math.max(0, (s.have.rations ?? 0) - need.rations + UPKEEP.chest.rations), materials: Math.max(0, (s.have.materials ?? 0) - need.materials + UPKEEP.chest.materials + UPKEEP.salvage.hard + 2 * UPKEEP.salvage.boss) } }
      const n = Object.keys(trips).length + 1
      if (n <= 40) trips = { ...trips, [`party/${n}`]: crowned(n, (['aldenmark', 'corvenna', 'sunreach', 'northmarch', 'sylvane'] as const)[Math.floor(((n - 1) % 10) / 2)]) }
    }
    const w2 = worldOf(trips)
    // A steward for the next castle without one: one of its five who isn't a steward already or resting.
    for (const t of Object.values(trips)) {
      if (s.stewards?.[t.id]) continue
      const her = t.road.party.find((id) => !Object.values(s.stewards ?? {}).includes(id) && !(s.resting?.[id] ?? 0))
      if (her) { s = act(s, { type: 'stores/steward', castle: t.id, her }, w2); break }
    }
    for (const [castle, her] of Object.entries(s.stewards ?? {})) {
      const k = trips[castle]!.road.kingdom!
      if (!s.away.some((a) => a.run === `caravan-${k}`)) { try { s = act(s, { type: 'stores/caravan', kingdom: k, with: her }, w2) } catch { /* that kingdom's is out */ } }
    }
    // Over a reserve of twelve, the forge has the rest.
    while ((s.have.materials ?? 0) > 12 + GATHER.forge + 3) { s = { ...s, have: { ...s.have, materials: s.have.materials! - (GATHER.forge + 3) } }; forged++ }
    if ((s.have.rations ?? 0) >= UPKEEP.cap.rations) atCap++
    byWeek.push({ rations: s.have.rations ?? 0, materials: s.have.materials ?? 0 })
  }
  return { hungry, short, forged, atCap, weeks, walks, have: s.have, byWeek }
}
