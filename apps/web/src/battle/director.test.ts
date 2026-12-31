import { describe, expect, test } from 'vitest'
import { viewBond, type Library } from '@luismlorenzana/uma-engine'
import { advise, KINGDOMS, POWERS, prepare, replay, result, SKILL_IDS, STAND_INS, type Fight, type Foe, type Move, type QuestOrder } from '@quest/rules/battle'
import { Director, raisedOf, type Stage } from './director'
import { fill, foeNames, linesOf, NOTHING_WRITTEN, readLines } from './lines'
import type { Sounds, SoundSlot } from './sound'
import { endingOf, foeName, scriptOf, type Cue } from './words'
import { endLines } from './Overlay'

/** A stage that takes no time and writes down what it was asked for. */
function fake() {
  const asked: string[] = [], played: SoundSlot[] = []
  const stage = new Proxy({}, { get: (_, name: string) => (...args: unknown[]) => { if (name !== 'wait' && name !== 'settles' && name !== 'drips') asked.push([name, ...args.filter((a) => typeof a !== 'object')].join(' ')); return Promise.resolve() } }) as Stage
  const sounds: Sounds = { play: (slot) => { played.push(slot) }, layers() {}, hush() {}, music: (slot) => { if (slot) played.push(slot) }, close() {} }
  return { stage, sounds, asked, played }
}
const five = STAND_INS.map((h) => h.id)
const order = (encounter: string, more: Partial<QuestOrder> = {}): QuestOrder => ({ party: encounter.startsWith('first.') || encounter === 'town.bout' ? [five[0]!] : encounter.startsWith('road.two') ? five.slice(0, 2) : five, bonds: [], encounter, seed: 5, lunch: 1, ...more })
function directs(o: QuestOrder, more: { taught?: string[]; again?: boolean } = {}) {
  const f = fake(), start = prepare(o), said: string[] = [], pops: string[] = [], taught: string[] = []
  const d = new Director(start, f.stage, { lines: linesOf(start, (id) => id), sounds: f.sounds, lesson: 0, onTaught: (what) => { taught.push(what) }, ...more })
  d.subscribe(() => { const { line, pops: now } = d.snapshot(); if (said.at(-1) !== line) said.push(line); for (const p of now) if (!pops.includes(`${p.key}:${p.text}`)) pops.push(`${p.key}:${p.text}`) })
  return { ...f, d, said, pops, taught }
}
async function plays(o: QuestOrder, choose: (s: Fight) => Move, more = {}) {
  const f = directs(o, more)
  await f.d.opens()
  for (let n = 0; !f.d.snapshot().fight.over; n++) { if (n > 160) throw new Error('This fight never ends'); expect(await f.d.act(choose(f.d.snapshot().fight))).toBe(true) }
  return f
}
const well = (s: Fight) => advise(s, { big: true })!
const button = (s: Fight): Move => ({ do: 'attack', kind: s.heroines[0]!.arm, target: s.foes[0]!.id, focus: 0 })
/** Where in the list something was first asked for. */
const at = (asked: readonly string[], what: string) => asked.findIndex((a) => a.startsWith(what))

const EVERY = [...KINGDOMS.map((k) => `first.${k}`), 'road.two', 'road.two+caught', 'road.five+behind+pie', 'road.five+caught', 'town.bout', 'cellar.shift+wet', 'cellar.nap+behind', 'cellar.eel+flooded', 'yard.three', 'yard.eight', 'yard.champion',
  ...POWERS.map((p) => `road.${p}`), 'boss.bridge', 'boss.arclight.outer.lieutenant-1', 'boss.arclight.inner.lieutenant-1', 'boss.arclight.outer.herald-1']

describe('the director', () => {
  test.each(EVERY)('plays all of %s, and ends on exactly the fight the rules made', async (encounter) => {
    const whole = encounter.startsWith('yard') || encounter.startsWith('boss')
    const { d, said, pops, asked } = await plays(order(encounter, whole ? {
      bonds: five.map((id) => viewBond(id, { tier: 'true-love', bar: 100 })), partyCrown: true, guest: true, invited: 2, learned: Object.fromEntries(five.map((id) => [id, SKILL_IDS])), vitals: Object.fromEntries(five.map((id) => [id, { hp: 9999, sp: 9999, ring: 100 }])),
    } : {}), well)
    const { fight, busy } = d.snapshot()
    expect(busy).toBe(false)
    expect(fight).toEqual(replay(fight.order, fight.moves))
    expect(asked.at(-1)).toBe(`ends ${fight.over === 'won'}`)
    // Nothing on the screen was ever left for somebody to fill in.
    for (const line of [...said, ...pops]) expect(line).not.toMatch(/[{}]|undefined|null|NaN/)
    expect(said.length).toBeGreaterThan(2)
  })
  test('plays the first fight in order: the Crown, the lift, the Break, the end', async () => {
    const { asked, played, taught, said, d } = await plays(order('first.aldenmark'), well)
    expect(result(d.snapshot().fight)?.won).toBe(true)
    expect([at(asked, 'crownArrives'), at(asked, 'raises bruiser trough'), at(asked, 'holds'), at(asked, 'breaks'), at(asked, 'ends')]).toEqual([...new Set([at(asked, 'crownArrives'), at(asked, 'raises bruiser trough'), at(asked, 'holds'), at(asked, 'breaks'), at(asked, 'ends')])].sort((a, b) => a - b))
    expect(at(asked, 'crownArrives')).toBeGreaterThan(at(asked, 'goes bruiser'))
    expect(asked).not.toContain('lands bruiser trough')
    // Whoever's gone over to the other side is home before anybody else moves.
    asked.forEach((a, i) => { if (/^(approach|goes)/.test(a)) expect(asked.slice(i + 1).find((b) => /^(home|approach|raises|holds|goes|lands|ends)/.test(b))).toBe(`home ${a.split(' ')[1]!}`) })
    for (const slot of ['effect/crown.ring', 'effect/shield.chip.1', 'effect/break', 'music/won'] as const) expect(played).toContain(slot)
    expect(new Set(taught)).toEqual(new Set(['bounced', 'chip', 'crown', 'lift', 'hold', 'break']))
    expect(said.some((l) => l.includes('*Everything* she’s got'))).toBe(true)
  })
  test('and the lost one, to the trough', async () => {
    const { asked, d } = await plays(order('first.aldenmark'), button)
    expect(asked.slice(-4)).toEqual(['lands bruiser trough', `hurts ${five[0]!} 0.6`, `kneels ${five[0]!}`, 'ends false'])
    expect(d.snapshot().fight.heroines[0]!.hp).toBe(0)
  })
  test('explains a thing once, and never on another try', async () => {
    const first = await plays(order('first.aldenmark'), well), second = await plays(order('first.aldenmark'), well, { taught: first.taught }), again = await plays(order('first.aldenmark.again'), well, { again: true })
    expect(new Set(first.taught).size).toBe(first.taught.length)
    expect([second.taught, again.taught]).toEqual([[], []])
  })
  test('takes one move at a time, and none the rules refuse', async () => {
    const { d } = directs(order('first.aldenmark')), hit = button(d.snapshot().fight)
    expect(await d.act({ ...hit, focus: 2 } as Move)).toBe(false)
    expect(await Promise.all([d.act(hit), d.act(hit)])).toEqual([true, false])
    expect(d.snapshot().fight.moves).toHaveLength(1)
  })
  test('three Focus is one moment: her name for it across the screen, and one number at the end', async () => {
    const f = directs(order('yard.champion', { vitals: {} })), titles = new Set<string>(), sums: string[] = []
    f.d.subscribe(() => { const { title, pops } = f.d.snapshot(); if (title) titles.add(title.text); for (const p of pops) if (p.tone === 'sum') sums.push(p.text) })
    for (let n = 0; n < 60 && !f.d.snapshot().fight.over && !sums.length; n++) {
      const s = f.d.snapshot().fight, her = s.heroines.find((h) => h.id === s.turns[s.turn])!
      await f.d.act(her.focus >= 3 ? { do: 'attack', kind: her.arm, target: 'champion', focus: 3 } : { do: 'guard' })
    }
    const { events } = f.d.snapshot().fight, hits = events.filter((e) => e.kind === 'hit')
    expect(hits).toHaveLength(4)
    expect(titles).toContain('Everything she’s got')
    expect(sums).toContain(String(hits.reduce((n, e) => n + e.amount, 0)))
  })
  test('asks only for sounds the engine can take', async () => {
    const { played } = await plays(order('road.five'), well)
    for (const slot of played) expect(slot).toMatch(/^(?:music|place|effect|ui)\/[a-z0-9]+(?:[.-][a-z0-9]+)*$/)
  })
  test('goes on from the turn it was left on, with everything as it was', async () => {
    const { d } = directs(order('first.aldenmark'))
    for (let i = 0; i < 3; i++) await d.act(well(d.snapshot().fight))
    const left = d.snapshot().fight, later = new Director(replay(left.order, left.moves), fake().stage, { lines: linesOf(left, () => 'Bryn'), sounds: fake().sounds, lesson: 0 })
    expect(later.snapshot().fight).toEqual(left)
    expect(later.snapshot().line).toBe('Where was I? Oh, yes. *There.*')
    await later.opens()
    expect(later.snapshot().busy).toBe(false)
  })
})

describe('the words', () => {
  test('every street has a line for every moment its fight has, and its own ending', () => {
    const moments: Cue[] = ['opening', 'again', 'resumed', 'crown', 'bounced', 'chip', 'lift', 'hold', 'trough', 'shove', 'stopped', 'break', 'now', 'hurtHer', 'back', 'won', 'lost']
    const won = new Set<string>()
    for (const k of KINGDOMS) {
      const script = scriptOf(`first.${k}`), fight = prepare(order(`first.${k}`))
      for (const cue of moments) expect(script[cue], `${k} · ${cue}`).toBeTruthy()
      expect(script.chip).toHaveLength(4)
      won.add(endingOf(fight).won)
      expect(endingOf(fight).hint).toBeTruthy()
    }
    expect(won.size).toBe(5)
    expect(new Set(KINGDOMS.map((k) => raisedOf(prepare(order(`first.${k}`)).foes[0]!))).size).toBe(5)
  })
  test('a loss to each power is told its own way, with what to try', () => {
    const told = POWERS.map((p) => endingOf(prepare(order(`road.${p}`))))
    expect(new Set(told.map((e) => e.lostText)).size).toBe(POWERS.length)
    expect(new Set(told.map((e) => e.hint)).size).toBe(POWERS.length)
  })
  test('names go in with a capital when they start a sentence', () => {
    expect(fill('{who} sat down. {who} got up, and so did {whom}.', { who: 'the orc', whom: 'the clerk' })).toBe('The orc sat down. The orc got up, and so did the clerk.')
    expect(fill('“*{who}!*”', { who: 'the orc' })).toBe('“*The orc!*”')
  })
  test('two of the same are told apart, and a name from the pack is left alone', () => {
    const { foes } = prepare(order('road.five'))
    expect([...foeNames(foes).values()]).toEqual(['the first toll hand', 'the sergeant', 'the second toll hand', 'the third toll hand'])
    expect(foeNames(foes, new Map([['sergeant', 'Mabbet']])).get('sergeant')).toBe('Mabbet')
    for (const p of POWERS) for (const f of prepare(order(`road.${p}`)).foes) expect(foeName(f)).toMatch(/^the /)
  })
})

describe('what the pack says', () => {
  const scene = (line: string) => ({ kind: 'scene', data: { title: '', place: 'here', cast: [], steps: [{ narrate: line }] } }), says = (line: string) => ({ kind: 'line', data: { say: 'her', line } })
  const pack: Record<string, unknown> = { 'teller/break/1': scene('Crack.'), 'teller/break/2': scene('Crunch.'), 'teller/focus/1': scene('All of it.'), 'hint/1': scene('Try the other door.'), [`heroine/${five[0]!}/battle/finisher/1`]: says('For my good boots!'), 'foe/arclight.outer.lieutenant-1/losing/1': says('Bed.'), 'foe/arclight.outer.lieutenant-1/answered/1': says('Well!'), 'teller/knocked/1': scene('{who} has it now.'), 'foe/arclight.outer.lieutenant-1': { kind: 'foe', data: { slot: 'arclight.outer.lieutenant-1', name: 'Dame Brannock' } } }
  const library = { find: async (id: string, kind: string) => { const piece = pack[id] as { kind: string } | undefined; return piece?.kind === kind ? piece : undefined } } as unknown as Library

  test('comes before the game’s own, except in the first fight, whose lines teach it', async () => {
    const road = prepare(order('road.horde')), street = prepare(order('first.aldenmark')), hers = linesOf(road, () => 'Bryn', await readLines(library, road)), first = linesOf(street, () => 'Bryn', await readLines(library, street))
    expect([hers.tells('break'), hers.tells('break'), hers.tells('break')]).toEqual(['Crack.', 'Crunch.', 'Crack.'])
    expect(hers.tells('big-turn')).toBe('All of it.')
    expect(hers.tells('kneel', { who: 'x' })).toContain('Bryn')
    expect(hers.tells('knocked', { who: 'bruiser-1' })).toBe('The first toll hand has it now.')
    expect(first.tells('break')).toContain('The orc')
    expect(hers.cry(five[0]!, 'finisher')).toBe('For my good boots!')
    expect(hers.cry(five[1]!, 'finisher')).toBeUndefined()
    expect(hers.hint(road, 1)).toBe(endingOf(road).hint)
    expect(hers.hint(road, 2)).toBe('Try the other door.')
  })
  test('has a foe’s name, and what she says when she wins', async () => {
    const boss = prepare(order('boss.arclight.outer.lieutenant-1')), lines = linesOf(boss, () => undefined, await readLines(library, boss)), foe = boss.foes[0] as Foe
    expect(lines.name('boss')).toBe('Dame Brannock')
    expect([lines.foe(foe, 'losing'), lines.foe(foe, 'answered'), lines.foe(foe, 'flirt')]).toEqual(['Bed.', 'Well!', undefined])
    expect(linesOf(boss, () => undefined, NOTHING_WRITTEN).name('boss')).toBe('the Lieutenant')
  })
})

describe('the Dimmed on screen (docs/foes.md, "The Dimmed")', () => {
  test('the storyteller says nothing from the first line to the last, the end card included, and each beaten one comes apart', async () => {
    const f = await plays(order('dimmed.1'), well)
    expect(f.said.filter(Boolean)).toEqual([])
    const end = f.d.snapshot().fight
    expect(endLines(end, !!result(end)?.won, linesOf(end, (id) => id), 0)).toEqual([])
    const beaten = end.foes.filter((x) => x.hp <= 0).map((x) => x.id)
    expect(beaten.length).toBeGreaterThan(0)
    for (const id of beaten) expect(f.asked).toContain(`comesApart ${id}`)
    expect(f.asked.some((a) => a.startsWith('beaten '))).toBe(false)
  })
  test('anybody else is never killed: she sits down where she is, and her fight’s end card has its line', async () => {
    const f = await plays(order('road.horde'), well), end = f.d.snapshot().fight
    expect(f.asked.some((a) => a.startsWith('beaten '))).toBe(true)
    expect(f.asked.some((a) => a.startsWith('comesApart '))).toBe(false)
    expect(endLines(end, !!result(end)?.won, linesOf(end, (id) => id), 0).length).toBe(1)
  })
})

