// docs/world.md, "The capitals and their academies", and docs/life.md, "Evenings in the capitals": the walk, the map and the week tell
// Life what the roads opened, the week lists only what's open, a castle home's door waits for its crowning, the capitals' places,
// Quest's two days a week there, and nothing here takes a visit it didn't before.
import type { World } from '@luismlorenzana/uma-engine'
import { calendarOf, life, STRANGER, viewOf, whoIsAt, type LifeState } from '@luismlorenzana/uma-life'
import { describe, expect, it } from 'vitest'
import { CAPITAL, CAPITAL_AREAS, capitalOf, castleHomeOf, STAND_INS, startTrip, type Trip } from '@quest/rules/battle'
import { openAreas, opensFor, stillShut } from './capitals'

const five = STAND_INS.map((s) => s.id)
const world: World = { game: 'quest', player: { name: 'Rook' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined, bond: (her) => viewOf(her, STRANGER) }
const crowned: Trip = { ...startTrip('party/3', five, 3, [], 'corvenna'), beat: 'crowned' }

describe('what’s open', () => {
  it('an older save’s roads open their capital and castle home the first time anything looks, once each', () => {
    expect(opensFor({ 'party/3': crowned }, [])).toEqual([{ type: 'life/open', place: capitalOf('corvenna') }, { type: 'life/open', place: castleHomeOf('corvenna') }])
    expect(opensFor({ 'party/3': crowned }, [capitalOf('corvenna'), castleHomeOf('corvenna')])).toEqual([])
    expect(opensFor({}, [])).toEqual([])
  })
  it('the week lists only the areas that are open: a shut capital isn’t among them', () => {
    const shut = openAreas([]).map((a) => a.id)
    expect(shut).not.toContain(capitalOf('corvenna'))
    expect(openAreas([capitalOf('corvenna')]).map((a) => a.id)).toContain(capitalOf('corvenna'))
  })
  it('a castle home’s door isn’t there until its crowning', () => {
    expect(stillShut(castleHomeOf('corvenna'), [capitalOf('corvenna')])).toBe(true)
    expect(stillShut(castleHomeOf('corvenna'), [capitalOf('corvenna'), castleHomeOf('corvenna')])).toBe(false)
  })
})

describe('a capital', () => {
  it('has its yard where the trainees work, and a table at its inn and at the castle home', () => {
    for (const a of CAPITAL_AREAS) {
      const [yard, bath, inn, home] = a.spots
      expect([yard!.work, 'table' in bath!, 'table' in inn! && inn.table, 'table' in home! && home.table]).toEqual([true, false, true, true])
    }
  })
  it('has its kingdom’s Heroines there two days a week once it’s open, and never while it’s shut', () => {
    const her = 'her-3', start: LifeState = { ...life.start(world), cast: { [her]: { party: 3, area: 'mirrorgate' } }, bonds: { [her]: { ...STRANGER, tier: 'met', steps: 1 } } }
    const days = (opened: string[]) => Array.from({ length: calendarOf('quest').weekdays.length }, (_, i) => i + 7)
      .filter((day) => whoIsAt({ ...start, day, opened }, 'quest', capitalOf('corvenna')).some((w) => w.heroine === her)).length
    expect(days([capitalOf('corvenna')])).toBe(CAPITAL.days)
    expect(days([])).toBe(0)
  })
  it('takes a visit for a meal there as a meal anywhere does, and nothing more', () => {
    const her = 'her-3', at = capitalOf('corvenna')
    const state: LifeState = { ...life.start(world), cast: { [her]: { party: 3, area: 'mirrorgate' } }, bonds: { [her]: { ...STRANGER, tier: 'met', steps: 1 } }, opened: [at] }
    const there = Array.from({ length: 12 }, (_, i) => i + 7).find((day) => whoIsAt({ ...state, day }, 'quest', at).some((w) => w.heroine === her))!
    const inCapital = life.apply({ ...state, day: there, at }, { type: 'life/visit', with: [her], as: 'eat' }, world).state
    const atHome = life.apply(state, { type: 'life/visit', with: [her], as: 'eat' }, world).state
    expect(inCapital.visitsLeft).toBe(state.visitsLeft - 1)
    expect(atHome.visitsLeft).toBe(inCapital.visitsLeft)
    expect(inCapital.evening ?? null).toBe(state.evening ?? null)
  })
})
