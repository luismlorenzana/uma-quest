import { describe, expect, test } from 'vitest'
import {
  actorOf, advise, boutOrder, comesOff, CRACKS, leadKind, MANNERS, oddsOf, PEOPLE, PERSON_IDS, prepare, priceOf, ROUND, SASHES, sheetOf, smithPrice, STAND_INS, startTown, step, talks, townDeed,
  townRefusal, townStep, volunteers, waysOf, WAYS, type HeroineId, type Town, type TownCommand, type Way,
} from './index'

const ids = STAND_INS.map((s) => s.id), by = (way: Way) => ids.find((id) => sheetOf(id).way === way)!
const town = (more: Partial<Town> = {}): Town => ({ ...startTown({ seed: 1, leader: ids[0]!, party: ids, gold: 65, pie: 'left' }), ...more })
const attempt = (who: keyof typeof PEOPLE, way: Way, how: 'properly' | 'cheekily', her: HeroineId = by(way)): TownCommand => ({ do: 'try', who, her, way, how })
/** A town where this cheeky try comes off, or doesn't. */
const where = (works: boolean, who: keyof typeof PEOPLE, way: Way, more: Partial<Town> = {}) => { for (let seed = 1; seed < 500; seed++) { const t = town({ seed, ...more }); if (comesOff(t, who, by(way), way) === works) return t } throw new Error('No such town') }

describe('who holds what', () => {
  test('all five path actions are here, every crack is held, and everybody has something', () => {
    const deals = PERSON_IDS.flatMap((id) => Object.entries(PEOPLE[id].deals))
    expect(PERSON_IDS).toHaveLength(8)
    expect(new Set(deals.map(([way]) => way))).toEqual(new Set(WAYS))
    expect(deals.flatMap(([, d]) => (d.prize.kind === 'crack' ? [d.prize.crack] : [])).sort()).toEqual([...CRACKS].sort())
    for (const id of PERSON_IDS) { expect(Object.keys(PEOPLE[id].deals).length).toBeGreaterThan(0); expect(PEOPLE[id].likes).not.toBe(PEOPLE[id].ick); expect(MANNERS).toContain(PEOPLE[id].likes) }
  })
  test('a real Heroine’s own sheet sets her Way and her odds, and the bout takes only hers', () => {
    const her = 'heroine-x', sheet = { ...STAND_INS[0]!, id: her, way: 'mage' as const, manner: 'deadpan' as const }
    const t = town({ party: [her, ...ids.slice(1)], sheets: [sheet] })
    expect(waysOf(t, her)).toEqual(['mage'])
    expect(oddsOf(t, 'barkeep', her)).toBe(85)
    expect(boutOrder(t, her).sheets).toEqual([sheet])
  })
})

describe('properly', () => {
  test('always works, and costs what it says', () => {
    for (const who of PERSON_IDS) for (const [way, deal] of Object.entries(PEOPLE[who].deals) as [Way, { properly: number | string }][]) {
      if (typeof deal.properly !== 'number') continue
      for (let seed = 1; seed < 20; seed++) {
        const t = town({ seed, gold: 100, scandal: 2 }), after = townStep(t, attempt(who, way, 'properly'))
        expect(after.done).toContain(townDeed(who, way))
        expect(after.scandal).toBeLessThanOrEqual(t.scandal)
        expect(townStep({ ...t, gold: deal.properly - 1 }, attempt(who, way, 'properly')).done).toEqual([])
      }
    }
  })
  test('the porter wants a fair bout, and only a won one gets the key', () => {
    const t = town()
    expect(townRefusal(t, attempt('porter', 'warrior', 'properly'))).toBe('bout')
    expect(townStep(t, { do: 'bout', her: by('warrior'), won: false }).key).toBe(false)
    expect(townStep(t, { do: 'bout', her: by('warrior'), won: true })).toMatchObject({ key: true })
    expect(townRefusal(t, { do: 'bout', her: by('mage'), won: true })).toBe('not-hers')
  })
  test('the Champion’s mum wants a pie delivered first', () => {
    const asked = townStep(town(), attempt('mum', 'summoner', 'properly'))
    expect(asked).toMatchObject({ errand: true, cracks: [] })
    expect(townStep(asked, { do: 'hand-over' })).toMatchObject({ errand: false, cracks: ['mum'] })
    expect(townStep(town(), { do: 'hand-over' }).cracks).toEqual([])
  })
})

describe('cheekily', () => {
  test('her type is most of it, and it’s the same however you get there', () => {
    const t = town()
    expect(oddsOf(t, 'smith', by('warrior'))).toBe(85)
    expect(oddsOf(t, 'porter', by('warrior'))).toBe(25)
    expect(oddsOf(t, 'smith', by('spellblade'))).toBe(50)
    // Waiting, or trying somebody else first, never changes how it'd go.
    const later = townStep(townStep(t, attempt('barkeep', 'healer', 'properly')), attempt('washerwoman', 'spellblade', 'cheekily'))
    expect(comesOff(later, 'smith', by('warrior'), 'warrior')).toBe(comesOff(t, 'smith', by('warrior'), 'warrior'))
  })
  test('over many towns it comes off as often as it says', () => {
    for (const [who, way, odds] of [['smith', 'warrior', 85], ['porter', 'warrior', 25], ['barkeep', 'healer', 50], ['mum', 'summoner', 85]] as const) {
      const n = Array.from({ length: 2000 }, (_, seed) => comesOff(town({ seed }), who, by(way), way)).filter(Boolean).length / 20
      expect(Math.abs(n - odds)).toBeLessThan(4)
    }
  })
  test('better odds never turn a win into a loss', () => {
    for (let seed = 0; seed < 300; seed++) if (comesOff(town({ seed }), 'smith', by('mage'), 'warrior')) expect(comesOff(town({ seed }), 'smith', by('warrior'), 'warrior')).toBe(true)
  })
  test('she knows whose pie that was', () => {
    expect(oddsOf(town({ pie: 'left' }), 'mum', by('summoner'))).toBe(85)
    for (const pie of ['taken', 'eaten'] as const) expect(oddsOf(town({ pie }), 'mum', by('summoner'))).toBe(60)
  })
  test('failing costs a point of Scandal and that one try, and leaves the proper way open', () => {
    const t = where(false, 'clerk', 'spellblade'), after = townStep(t, attempt('clerk', 'spellblade', 'cheekily'))
    expect(after).toMatchObject({ scandal: 1, gold: t.gold, cracks: [], known: ['clerk'] })
    expect(townRefusal(after, attempt('clerk', 'spellblade', 'cheekily'))).toBe('blown')
    expect(townStep(after, attempt('clerk', 'spellblade', 'properly')).cracks).toEqual(['clause'])
  })
  test('working is free, and nobody talks', () => {
    const t = where(true, 'smith', 'warrior')
    expect(townStep(t, attempt('smith', 'warrior', 'cheekily'))).toMatchObject({ scandal: 0, gold: t.gold, cracks: ['hammer'] })
  })
})

describe('Scandal', () => {
  test('at three nobody falls for anything, until a round or the washing-up', () => {
    const t = town({ scandal: 3 })
    for (const who of PERSON_IDS) for (const v of volunteers(t, who)) expect(townRefusal(t, attempt(who, v.way, 'cheekily', v.her))).toBe('scandal')
    expect(townStep(t, { do: 'round' })).toMatchObject({ scandal: 0, gold: t.gold - ROUND })
    expect(townStep({ ...t, gold: 0, tab: true }, { do: 'round' })).toMatchObject({ scandal: 0, gold: 0, tab: false })
    expect(townStep({ ...t, gold: 0 }, { do: 'round' }).scandal).toBe(3)
    expect(townStep({ ...t, gold: 0 }, { do: 'wash-up' }).scandal).toBe(2)
  })
  test('the artist only talks to people the town’s talking about', () => {
    expect(talks(town({ scandal: 1 }), 'artist')).toBe(false)
    expect(townRefusal(town({ scandal: 1 }), attempt('artist', 'mage', 'properly'))).toBe('not-talking')
    expect(townStep(town({ scandal: 2 }), attempt('artist', 'spellblade', 'properly'))).toMatchObject({ scandal: 1, bag: ['portrait'] })
  })
})

describe('sashes and shopping', () => {
  test('a sash lends her its Way’s action, to one woman at a time and never her own Way', () => {
    let t = townStep(town(), { do: 'sash', way: 'warrior', her: by('mage') })
    expect(volunteers(t, 'guard').map((v) => v.her).sort()).toEqual([by('mage'), by('warrior')].sort())
    expect(oddsOf(t, 'guard', by('mage'))).toBe(85)
    t = townStep(t, { do: 'sash', way: 'warrior', her: by('healer') })
    expect(t.sashes).toEqual({ [by('healer')]: 'warrior' })
    t = townStep(t, { do: 'sash', way: 'healer', her: by('warrior') })
    expect(Object.keys(t.sashes)).toHaveLength(2)
    // A second sash on the same woman takes the place of her first.
    expect(townStep(t, { do: 'sash', way: 'healer', her: by('mage') }).sashes).toEqual({ [by('healer')]: 'warrior', [by('mage')]: 'healer' })
    expect(townRefusal(t, { do: 'sash', way: 'warrior', her: by('warrior') })).toBe('not-hers')
    // All five hang behind the bar; anything else isn't a sash.
    expect(townRefusal(t, { do: 'sash', way: 'mage', her: by('healer') })).toBeNull()
    expect(townRefusal(t, { do: 'sash', way: 'bard' as never, her: by('healer') })).toBe('nothing-there')
    expect(SASHES).toEqual(['warrior', 'spellblade', 'mage', 'summoner', 'healer'])
  })
  test('the smith gives half price once her shoulder’s seen to', () => {
    const t = townStep(town(), attempt('smith', 'healer', 'properly'))
    expect(priceOf(t, 'packed-lunch')).toBe(6)
    expect(townStep(t, { do: 'buy', good: 'packed-lunch' })).toMatchObject({ gold: t.gold - 6, bag: ['packed-lunch'] })
    expect(townRefusal({ ...t, gold: 3 }, { do: 'buy', good: 'packed-lunch' })).toBe('gold')
    expect(smithPrice(t, 40)).toBe(20)
    expect(townStep(t, { do: 'spend', gold: 20 }).gold).toBe(t.gold - 20)
    expect(townRefusal({ ...t, gold: 3 }, { do: 'spend', gold: 20 })).toBe('gold')
  })
})

// Bots that play the whole town: each picks from every try the rules would take.
const dice = (seed: number) => () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff }
function tries(t: Town): Extract<TownCommand, { do: 'try' }>[] { return PERSON_IDS.flatMap((who) => volunteers(t, who).flatMap((v) => (['properly', 'cheekily'] as const).map((how) => ({ do: 'try' as const, who, how, ...v })))).filter((c) => !townRefusal(t, c)) }
function wander(seed: number, gold: number, pick: (t: Town, all: ReturnType<typeof tries>, next: () => number) => TownCommand | undefined, turns = 40): Town {
  const next = dice(seed + 7)
  let t = town({ seed, gold, pie: seed % 2 ? 'left' : 'eaten' })
  for (let i = 0; i < turns; i++) {
    if (t.errand) t = townStep(t, { do: 'hand-over' })
    if (t.stash === 'known') t = townStep(t, { do: 'dig' })
    const c = pick(t, tries(t), next)
    if (!c) break
    const after = townStep(t, c)
    expect(after.gold).toBeGreaterThanOrEqual(0)
    expect(after.scandal).toBeLessThanOrEqual(3)
    t = after
  }
  return t
}
const cracks = (all: readonly Town[]) => all.reduce((n, t) => n + t.cracks.length, 0) / all.length
const wants = (c: { who: keyof typeof PEOPLE; way: Way }) => (PEOPLE[c.who].deals[c.way]!.prize.kind === 'crack' ? 3 : PEOPLE[c.who].deals[c.way]!.prize.kind === 'gold' ? 2 : 1)
/** Reads people: cheekily when she's somebody's type, properly for what matters, and a round before it gets silly. */
const thoughtful = (t: Town, all: ReturnType<typeof tries>): TownCommand | undefined => {
  if (t.scandal >= 3) return townRefusal(t, { do: 'round' }) ? { do: 'wash-up' } : { do: 'round' }
  const good = all.filter((c) => (c.how === 'cheekily' ? oddsOf(t, c.who, c.her) >= 60 : wants(c) >= 2))
  return good.sort((a, b) => wants(b) - wants(a) || Number(b.how === 'cheekily') - Number(a.how === 'cheekily'))[0]
}
/** Tries it on with everybody, whoever they are, and never pays. */
const shameless = (_: Town, all: ReturnType<typeof tries>, next: () => number): TownCommand | undefined => { const free = all.filter((c) => c.how === 'cheekily'); return free[Math.floor(next() * free.length)] }

describe('a whole visit', () => {
  test('reading people opens nearly everything, and shamelessness opens about half', () => {
    const well = Array.from({ length: 200 }, (_, i) => wander(i, 25, thoughtful)), badly = Array.from({ length: 200 }, (_, i) => wander(i, 25, shameless))
    expect(cracks(well)).toBeGreaterThan(2.6)
    expect(cracks(badly)).toBeLessThan(1.6)
    expect(cracks(badly)).toBeGreaterThan(0.7)
  })
  test('the key can always be had, broke and disgraced or not', () => {
    for (let i = 0; i < 100; i++) {
      const t = wander(i, 0, shameless)
      if (t.key) continue
      expect(townRefusal(t, { do: 'bout', her: by('warrior'), won: true })).toBeNull()
    }
  })
  test('the same visit always ends the same way', () => { for (let i = 0; i < 20; i++) expect(wander(i, 65, shameless)).toEqual(wander(i, 65, shameless)) })
  test('a refused command changes nothing', () => {
    const t = town({ gold: 0 })
    for (const c of [attempt('clerk', 'spellblade', 'properly'), attempt('clerk', 'warrior', 'cheekily'), attempt('smith', 'warrior', 'cheekily', by('mage')), { do: 'dig' }, { do: 'buy', good: 'packed-lunch' }, { do: 'spend', gold: 20 }, { do: 'wash-up' }, { do: 'round' }] as TownCommand[]) expect(townStep(t, c)).toBe(t)
  })
})

describe('the porter’s fair bout', () => {
  const win = (id: string, how: 'careful' | 'one-button', n = 60) => Array.from({ length: n }, (_, i) => {
    let s = prepare(boutOrder(town({ seed: i }), id))
    while (!s.over) s = step(s, how === 'careful' ? advise(s)! : { do: 'attack', kind: leadKind(actorOf(s)!), target: 'porter', focus: 0 })
    return s.over === 'won'
  }).filter(Boolean).length / n
  test('any of the five can win it by saving Focus', () => { for (const id of ids) expect(win(id, 'careful')).toBeGreaterThan(0.8) })
  test('pressing one button mostly doesn’t', () => { expect(ids.reduce((t, id) => t + win(id, 'one-button'), 0) / 5).toBeLessThan(0.35) })
})
