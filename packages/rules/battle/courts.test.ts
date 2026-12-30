// The courts (docs/realm.md, "The courts"): an envoy a week at the Crown's table, the courts taking turns; help, a claim or a promise;
// nothing ever lost by saying no.
import { createRules, type Save } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import { answered, COURT, courtOf, envoyOf, kept, noCourts, REALM_ORDER, rpg, STAND_INS, startTrip, tripStep, type Envoy, type RpgCommand, type RpgState, type Trip } from './index'

const five = STAND_INS.map((s) => s.id)
const life = { id: 'life', version: 1, start: () => null, apply: () => ({ state: null }), hear: (s: null) => s,
  bond: (_: null, heroine: string) => ({ heroine, tier: 'met' as const, bar: 0, lights: 0 as const, earned: { friend: false, trusted: false, dating: false, trueLove: false }, perks: { friend: false, trusted: false, dating: false, trueLove: false }, ties: [] }) }
const rules = createRules('quest', [life, rpg]), slice = (s: Save) => s.state['rpg'] as RpgState, send = (s: Save, c: RpgCommand): Save => rules.send(s, c, 1)
const begin = (more: Partial<RpgState> = {}): Save => {
  const s = rules.begin({ owner: 'me', player: { name: 'Rook' } as never, packs: [], id: 'one', seed: 'seed', at: 0 } as never)
  return { ...s, state: { ...s.state, rpg: { ...slice(s), ...more } } }
}
const onTheRoad = { 'party/1': startTrip('party/1', five, 1) }
/** The first week, from this one, whose envoy asks this. */
const weekWhen = (want: (e: Envoy) => boolean, courts = noCourts(), from = 0) => { for (let w = from; w < from + 400; w++) { const e = envoyOf(courts, onTheRoad, w); if (e && want(e)) return e } throw new Error('none') }

describe('the envoy', () => {
  test('comes once a five has set out, a court a week in the canon’s order, and goes once she’s answered', () => {
    expect(envoyOf(noCourts(), {}, 3)).toBeNull()
    expect(REALM_ORDER.map((_, i) => courtOf(i))).toEqual(REALM_ORDER)
    const e = envoyOf(noCourts(), onTheRoad, 7)!
    expect(e.court).toBe(courtOf(7))
    expect(envoyOf(answered(noCourts(), e, false), onTheRoad, 7)).toBeNull()
    expect(envoyOf(answered(noCourts(), e, false), onTheRoad, 8)).not.toBeNull()
  })
  test('saying no costs nothing: only the week is answered', () => {
    const e = weekWhen((x) => x.ask.kind === 'help')
    expect(answered(noCourts(), e, false)).toEqual({ ...noCourts(), answered: [e.week] })
  })
  test('help taken puts the court owed a favour; its next envoy claims it, and granted, its next help comes doubled', () => {
    const help = weekWhen((x) => x.ask.kind === 'help' && x.ask.gift === 'gold')
    const owed = answered(noCourts(), help, true)
    expect(owed).toMatchObject({ owed: [help.court], purse: { [help.court]: COURT.gold } })
    const claim = envoyOf(owed, onTheRoad, help.week + REALM_ORDER.length)!
    expect(claim).toMatchObject({ court: help.court, ask: { kind: 'claim', gold: COURT.claim } })
    // Refused, the favour stands, and the court claims again.
    expect(envoyOf(answered(owed, claim, false), onTheRoad, claim.week + REALM_ORDER.length)!.ask.kind).toBe('claim')
    const paid = answered(owed, claim, true)
    expect(paid).toMatchObject({ owed: [], doubled: [help.court], purse: { [help.court]: COURT.gold - COURT.claim } })
    const next = weekWhen((x) => x.court === help.court && x.ask.kind === 'help', paid, claim.week + 1)
    if (next.ask.kind === 'help') expect(next.ask.gift === 'gold' ? next.ask.gold : next.ask.gift === 'grade' ? next.ask.grades : next.ask.charms).toBe(next.ask.gift === 'gold' ? COURT.gold * COURT.doubled : COURT.doubled)
  })
})

describe('in the save', () => {
  test('a grade or a charm from a court is the five’s straight away', () => {
    const grade = weekWhen((x) => x.ask.kind === 'help' && x.ask.gift === 'grade'), charm = weekWhen((x) => x.ask.kind === 'help' && x.ask.gift === 'charm')
    const g = slice(send(begin({ trips: onTheRoad }), { type: 'rpg/court', week: grade.week, yes: true }))
    if (grade.ask.kind === 'help' && grade.ask.gift === 'grade') expect(g.armoury![grade.ask.grade]).toBe(2)
    const c = slice(send(begin({ trips: onTheRoad }), { type: 'rpg/court', week: charm.week, yes: true }))
    if (charm.ask.kind === 'help' && charm.ask.gift === 'charm') expect(c.owned![charm.ask.charm]).toBe(1)
    expect(() => send(begin(), { type: 'rpg/court', week: 1, yes: true })).toThrow()
  })
  test('a court’s gold goes to the next road in its kingdom, and a granted claim is paid at its town', () => {
    const s = send(begin({ trips: onTheRoad, courts: { ...noCourts(), purse: { corvenna: 30, sunreach: -30 } } }), { type: 'rpg/set-out', road: 'party/3', party: five, kingdom: 'corvenna' })
    expect(slice(s).trips!['party/3']!.road.gold).toBe(30)
    expect(slice(s).courts!.purse).toEqual({ sunreach: -30 })
    const owing = slice(send(s, { type: 'rpg/set-out', road: 'party/5', party: five, kingdom: 'sunreach' })).trips!['party/5']!
    expect(owing.owes).toBe(30)
    const there = tripStep({ ...owing, road: { ...owing.road, gold: 50, won: ['toll', 'talker'], talker: 'beaten' } }, { do: 'arrive' })
    expect(there.below!.town.gold).toBe(20)
  })
  test('a crowning settles its kingdom’s promise: kept, the court sends a charm; broken, nothing’s lost', () => {
    const crowning: Trip = { ...startTrip('party/1', five, 1), beat: 'crowning' }
    const promised = (promise: 'cards-alone' | 'talker-unfought') => begin({ trips: { 'party/1': crowning }, courts: { ...noCourts(), promises: { aldenmark: { promise, week: 4 } } } })
    const keptIt = slice(send(promised('cards-alone'), { type: 'rpg/trip', road: 'party/1', command: { do: 'crown', law: 'law/own-1' } }))
    expect(keptIt.courts).toMatchObject({ promises: {}, settled: { court: 'aldenmark', promise: 'cards-alone', kept: true } })
    expect(Object.values(keptIt.owned ?? {}).reduce((n, x) => n + (x ?? 0), 0)).toBe(1)
    const broke = slice(send(promised('talker-unfought'), { type: 'rpg/trip', road: 'party/1', command: { do: 'crown', law: 'law/own-1' } }))
    expect(broke.courts).toMatchObject({ promises: {}, settled: { kept: false } })
    expect(broke.owned ?? {}).toEqual({})
    expect(kept('cards-alone', crowning)).toBe(true)
  })
})
