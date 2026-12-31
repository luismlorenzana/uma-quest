// Quest's story in play (docs/story.md, "What each chapter fights"): every chapter's two fights read from its own foes and its five's
// kingdom, the capital's Herald and a home's two Queens tuned by bots, and Deed from battles, dungeons and crownings.
import { describe, expect, test } from 'vitest'
import { BOTS, play, rate, type Bot } from './bots'
import { chapterBattle, chapterEncounter, deedOf, earnedHabits, encounterFor, encounterOf, FIRST_SKILLS, fightsAsTen, kingdomOfChapter, POWERS, prepare, sheetOf, skillsOf, SLOTS, STAND_INS, startTrip, type QuestOrder, type Trip } from './index'

const five = STAND_INS.map((s) => s.id), sisters = five.map((_, i) => `sister-${i + 1}`), all = [...five, ...sisters]
const partners = Object.fromEntries(five.map((id, i) => [id, sisters[i]!]))
const learned = Object.fromEntries(all.map((id) => [id, skillsOf(sheetOf(id).way).slice(2, 5)])), habits = Object.fromEntries(all.map((id) => [id, earnedHabits([...FIRST_SKILLS[sheetOf(id).way], ...skillsOf(sheetOf(id).way).slice(2, 5)])]))

describe('a chapter’s fights', () => {
  test('its battle word says whose chapter it is, which one, and which of its two fights', () => {
    expect(chapterBattle('party/3/lieutenant/objective')).toEqual({ owner: 'party', who: '3', kind: 'lieutenant', fight: 'objective', chapter: 'party/3/lieutenant' })
    expect(chapterBattle('home/corvenna/node/road')).toMatchObject({ owner: 'home', who: 'corvenna', kind: 'node', fight: 'road' })
    expect(chapterBattle('story/finale/objective')).toMatchObject({ owner: 'story', kind: 'finale', chapter: 'story/finale' })
    expect([chapterBattle('opening'), chapterBattle('party/3/lieutenant'), chapterBattle('road.horde')]).toEqual([undefined, undefined, undefined])
    expect([kingdomOfChapter('party', '3'), kingdomOfChapter('pair', '2'), kingdomOfChapter('home', 'sylvane'), kingdomOfChapter('story', '')]).toEqual(['corvenna', 'corvenna', 'sylvane', undefined])
  })
  test('each of the four acts fights what docs/story.md says, from the chapter’s own foes', () => {
    const fights = (kind: string, owner = 'party/1', foes: string[] = []) => [chapterEncounter(`${owner}/${kind}/road`, foes, 'aldenmark'), chapterEncounter(`${owner}/${kind}/objective`, foes, 'aldenmark')]
    expect(fights('road')).toEqual(['road.horde', 'boss.bridge'])
    expect(fights('lieutenant', 'party/1', ['arclight.outer.lieutenant-1'])).toEqual(['road.horde', 'boss.arclight.outer.lieutenant-1'])
    expect(fights('lieutenant', 'party/2')).toEqual(['road.covenant', 'boss.arclight.inner.lieutenant-1'])
    expect(fights('board-1')).toEqual(['road.covenant', 'road.horde+caught'])
    expect(fights('board-2')).toEqual(['road.horde', 'road.covenant+caught'])
    expect(fights('graduation', 'home/aldenmark', ['arclight.inner.herald-2'])).toEqual(['road.covenant', 'boss.arclight.inner.herald-2'])
    expect(fights('graduation', 'home/aldenmark')).toEqual(['road.covenant', 'boss.arclight.inner.herald-2'])
    expect(fights('herald', 'pair/1', ['arclight.outer.herald-1', 'arclight.outer.lieutenant-1', 'arclight.inner.lieutenant-1'])).toEqual(['road.horde', 'ten.arclight.outer.herald-1,arclight.outer.lieutenant-1,arclight.inner.lieutenant-1'])
    expect(fights('herald', 'pair/1')).toEqual(['road.horde', 'ten.arclight'])
    expect(fights('crowning')).toEqual(['boss.bridge', 'defend.aldenmark'])
    expect(fights('node', 'home/aldenmark', ['arclight.outer.queen', 'arclight.inner.queen'])).toEqual(['road.covenant', 'queens.arclight.outer.queen,arclight.inner.queen'])
    expect(fights('node', 'home/aldenmark', ['arclight.outer.queen'])).toEqual(['road.covenant', 'boss.arclight.outer.queen'])
    expect(fights('finale', 'story', ['virelai.inner.queen'])).toEqual(['dimmed.3', 'boss.virelai.inner.queen'])
    expect(fights('finale', 'story')).toEqual(['dimmed.3', 'dimmed.4'])
    expect(fights('training')).toEqual([undefined, undefined])
    // Another kingdom's: Sylvane's road is the Fang's, its bridge its own.
    expect(chapterEncounter('party/9/road/objective', [], 'sylvane')).toBe('boss.bridge.sylvane')
  })
  test('every fight a chapter can ask for is one the rules have, and the ten-fights take the sister five', () => {
    const kingdoms = ['aldenmark', 'corvenna', 'sunreach', 'northmarch', 'sylvane'] as const
    for (const k of kingdoms) for (const kind of ['road', 'lieutenant', 'board-1', 'board-2', 'graduation', 'herald', 'crowning', 'node', 'finale']) for (const fight of ['road', 'objective']) {
      const id = chapterEncounter(`party/1/${kind}/${fight}`, [], k)!
      expect(() => encounterOf({ encounter: id }), `${k} ${kind} ${fight}: ${id}`).not.toThrow()
    }
    expect(['ten.arclight', 'queens.arclight.outer.queen,arclight.inner.queen', 'boss.arclight.outer.queen', 'boss.bridge', 'dimmed.4'].map(fightsAsTen)).toEqual([true, true, true, false, false])
    // The story's word finds its fight, and anything else her opening's street.
    expect(encounterFor('party/1/lieutenant/objective', 'place/aldenmark', { foes: ['arclight.outer.lieutenant-1'], kingdom: 'aldenmark' })).toBe('boss.arclight.outer.lieutenant-1')
    expect(encounterFor('party/1/training/objective', 'place/aldenmark')).toBe('first.aldenmark.again')
  })
})

describe('the capital’s Herald', () => {
  test('every Herald has a fight by her slot, alone against a five', () => {
    for (const s of SLOTS.filter((x) => x.rank === 'herald')) {
      const fight = prepare({ party: five, bonds: [], encounter: `boss.${s.id}`, seed: 3 }), her = fight.foes.find((f) => f.boss)!
      expect([her.slot, her.rank, her.power]).toEqual([s.id, 'herald', s.power])
    }
  })
  test('a five that plays well wins each power’s Herald about three times in four, and nobody wins with one button', () => {
    const rates = POWERS.map((power) => { const slot = SLOTS.find((s) => s.rank === 'herald' && s.power === power && s.n === 2)!.id; return [power, rate(`boss.${slot}`, BOTS.player, 100, { learned, habits })] as const })
    console.table(Object.fromEntries(rates.map(([p, r]) => [p, `${Math.round(r.won * 100)}% in ${r.rounds.toFixed(1)}`])))
    for (const [power, r] of rates) { expect(r.won, power).toBeGreaterThan(0.62); expect(r.won, power).toBeLessThan(0.9) }
    for (const power of POWERS) expect(rate(`boss.${SLOTS.find((s) => s.rank === 'herald' && s.power === power && s.n === 2)!.id}`, BOTS.masher, 10, { learned, habits }).won, power).toBe(0)
  }, 300_000)
})

describe('a home’s two Queens', () => {
  const COURTS = ['arclight', 'nacre', 'cindervale', 'far-meridian', 'virelai']
  test('both at once, each her own question, with no court but each other', () => {
    const s = prepare({ party: five, bonds: [], encounter: 'queens.arclight.outer.queen,arclight.inner.queen', seed: 3, partners })
    expect(s.foes.map((f) => [f.id, f.slot, f.rank])).toEqual([['queen-1', 'arclight.outer.queen', 'queen'], ['queen-2', 'arclight.inner.queen', 'queen']])
    expect(() => encounterOf({ encounter: 'queens.arclight.outer.queen,arclight.outer.queen' })).toThrow()
    expect(() => encounterOf({ encounter: 'queens.arclight.outer.queen,arclight.outer.herald-1' })).toThrow()
  })
  test('ten that play well win each home’s pair about three times in four, and nobody with one button', () => {
    const won = (court: string, bot: Bot = BOTS.player, n = 60) => Array.from({ length: n }, (_, i) => play({ party: five, bonds: [], encounter: `queens.${court}.outer.queen,${court}.inner.queen`, seed: i * 31 + 1, partners, learned, habits } as QuestOrder, bot)).filter((f) => f.over === 'won').length / n
    const rates = COURTS.map((c) => [c, won(c)] as const)
    console.table(Object.fromEntries(rates.map(([c, r]) => [c, Math.round(r * 100)])))
    for (const [court, r] of rates) { expect(r, court).toBeGreaterThan(0.62); expect(r, court).toBeLessThan(0.9) }
    for (const court of COURTS) expect(won(court, BOTS.masher, 10), court).toBe(0)
  }, 300_000)
})

describe('Deed', () => {
  test('a third for three different battles won, a third for a dungeon cleared, a third for a castle crowned', () => {
    const road = startTrip('party/1', five, 1, [], 'aldenmark'), at = (beat: Trip['beat']): Trip => ({ ...road, beat })
    expect(deedOf()).toBe(0)
    expect(deedOf(['a', 'b', 'a'])).toBeCloseTo(2 / 9, 3)
    expect(deedOf(['a', 'b', 'c'])).toBeCloseTo(1 / 3, 3)
    expect(deedOf(['a', 'b', 'c'], { 'party/1': at('gate') })).toBeCloseTo(2 / 3, 3)
    expect(deedOf(['a', 'b', 'c'], { 'party/1': at('crowned') })).toBe(1)
    expect(deedOf([], { 'party/1': at('dungeon') })).toBe(0)
  })
})
