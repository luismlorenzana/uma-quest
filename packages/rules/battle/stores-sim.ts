// A year of the kingdom's stores (docs/upkeep.md, "Gathering"), for the tests and the design export: the real kingdom module, day by
// day, with a careful player's roads and gathering. Like bots.ts, it isn't part of the game.
import type { World } from '@luismlorenzana/uma-engine'
import { dailyUpkeep, FACILITIES, GATHER, garrisonMeal, kingdom, ROTA, type KingdomState } from './kingdom'
import { startTrip, type Trip } from './trip'
import { STAND_INS } from './kinds'
import { UPKEEP } from './upkeep'

// Each five is its own five women, as in the game.
const fiveOf = (n: number) => STAND_INS.map((s) => `${s.id}#${n}`)
const crowned = (n: number, k: Parameters<typeof startTrip>[4]): Trip => ({ ...startTrip(`party/${n}`, fiveOf(n), n, [], k), beat: 'crowned' })
const worldOf = (trips: Record<string, Trip> = {}): World => ({ read: (m: string) => (m === 'rpg' ? { trips } : undefined) } as unknown as World)
const start = (w = worldOf()): KingdomState => kingdom.start(w)
const day = (s: KingdomState, d: number, w = worldOf()): KingdomState => kingdom.hear!(s, { type: 'life/day', day: d } as never, w)
const act = (s: KingdomState, c: Parameters<typeof kingdom.apply>[1], w = worldOf()): KingdomState => kingdom.apply(s, c, w).state

/** A year of days: a road a week, which eats nine rations and the walls' four materials, wears out a mend, and brings five back;
 * gathering once a week; a caravan to each kingdom with a steward whenever one's home; with `posts`, the castles' facilities posted
 * each week as far as what's over a reserve keeps them (docs/upkeep.md, "Posts"); whatever's over a reserve of materials to the forge.
 * Castles are crowned one a week, and the garrisons eat every day. */
export function simulateYear(roadsAWeek: number, { posts = false } = {}) {
  let s = start(), trips: Record<string, Trip> = {}, hungry = 0, short = 0, forged = 0, atCap = 0, weeks = 0
  let fasting = 0, posted = 0, dark = 0
  const byWeek: { rations: number; materials: number; posted: number }[] = []
  for (let d = 2; d <= 120; d++) {
    const w = worldOf(trips)
    s = day(s, d, w)
    if (s.hungry) fasting++
    for (const here of Object.values(s.posts ?? {})) posted += Object.keys(here).length
    for (const f of Object.values(s.dark ?? {})) dark += f.length
    if (d % 6 !== 0) continue
    weeks++
    s = act(s, { type: 'stores/gather' }, w)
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
      const her = t.road.party.find((id) => !Object.values(s.stewards ?? {}).includes(id) && !(s.resting?.[id] ?? 0) && !Object.values(s.posts ?? {}).some((p) => Object.values(p).includes(id)))
      if (her) { s = act(s, { type: 'stores/steward', castle: t.id, her }, w2); break }
    }
    for (const [castle, her] of Object.entries(s.stewards ?? {})) {
      const k = trips[castle]!.road.kingdom!
      if (!s.away.some((a) => a.run === `caravan-${k}`)) { try { s = act(s, { type: 'stores/caravan', kingdom: k, with: her }, w2) } catch { /* that kingdom's is out */ } }
    }
    // The posts: what's over a reserve (the next road, and the garrisons' week of rations) keeps as many facilities as it can draw for
    // the week, castle by castle; the rest come home.
    const castles = Object.values(trips), week = 6
    if (posts) {
      const spare = {
        rations: (s.have.rations ?? 0) - (3 * UPKEEP.rest + 2 * UPKEEP.supper.rations + UPKEEP.walls.rations) - week * garrisonMeal(castles.length),
        materials: (s.have.materials ?? 0) - (UPKEEP.walls.materials + UPKEEP.mend),
      }
      for (const t of castles) for (const f of FACILITIES) if (s.posts?.[t.id]?.[f]) s = act(s, { type: 'stores/post', castle: t.id, facility: f, her: null }, w2)
      const each = Math.ceil(week * ROTA.on / (ROTA.on + 1)) * ROTA.draw
      for (const t of castles) for (const f of FACILITIES) {
        const store = ROTA.draws[f], free = t.road.party.find((id) => !Object.values(s.stewards ?? {}).includes(id) && !(s.resting?.[id] ?? 0) && !Object.values(s.posts ?? {}).some((p) => Object.values(p).includes(id)))
        if (!free || spare[store] < each) continue
        s = act(s, { type: 'stores/post', castle: t.id, facility: f, her: free }, w2); spare[store] -= each
      }
    }
    // Over a reserve of twelve, the forge has the rest.
    while ((s.have.materials ?? 0) > 12 + GATHER.forge + 3) { s = { ...s, have: { ...s.have, materials: s.have.materials! - (GATHER.forge + 3) } }; forged++ }
    if ((s.have.rations ?? 0) >= UPKEEP.cap.rations) atCap++
    byWeek.push({ rations: s.have.rations ?? 0, materials: s.have.materials ?? 0, posted: Object.values(s.posts ?? {}).reduce((n, p) => n + Object.keys(p).length, 0) })
  }
  return { hungry, short, forged, atCap, weeks, have: s.have, byWeek, fasting, posted, dark, upkeep: dailyUpkeep(s, Object.keys(trips).length) }
}
