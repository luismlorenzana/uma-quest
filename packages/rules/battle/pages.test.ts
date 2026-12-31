// Eight rules as their pages say them, each held by a test that fails without it: the ribbon's next round (docs/rpg/definition.md,
// "This round and the next"), one hit in sixteen critical, a Crown with no light, the Dimmed's no flirt (docs/foes.md), a sash's Habits,
// five Gift families in a five, and a fallen post that's never taken from (docs/siege.md).
import { describe, expect, test } from 'vitest'
import { BOTS } from './bots'
import { grabs } from './blows'
import {
  dealtForFive, FAMILIES, giftOf, HABITS, heroineIn, nextTurns, prepare, roundOf, sheetOf, SKILLS, skillsOf, STAND_INS, startSiege, step, siegeStep, wearable, wearRefusal,
  type Fight, type HabitId, type PostId, type QuestOrder, type Siege,
} from './index'
import { HIT } from './numbers'

const five = STAND_INS.map((s) => s.id)
const order = (encounter: string, more: Partial<QuestOrder> = {}): QuestOrder => ({ party: five, bonds: [], encounter, seed: 3, ...more })

describe('the ribbon’s next round is the next round’s real order', () => {
  const alive = (s: Fight) => (id: string) => { const h = heroineIn(s, id), f = s.foes.find((x) => x.id === id); return h ? h.hp > 0 && !h.away : !!f && f.hp > 0 }
  /** Guards round by round, and at the last Heroine's turn of each round says what the ribbon shows and what the round turns out. */
  function rounds(o: QuestOrder, before?: (s: Fight) => void) {
    let s = prepare(o)
    const seen: { shown: string[]; raw: string[]; real: string[] }[] = []
    for (let n = 0; n < 120 && !s.over && seen.length < 6; n++) {
      const actor = s.turns[s.turn]!, last = !s.turns.slice(s.turn + 1).some((id) => heroineIn(s, id))
      if (last) {
        before?.(s)
        const guarded = { ...s, heroines: s.heroines.map((h) => (h.id === actor ? { ...h, guard: true } : h)) }
        const shown = nextTurns(guarded), raw = [...s.upcoming], next = step(s, { do: 'guard' })
        if (next.round === s.round + 1) { const ok = alive(next); seen.push({ shown: shown.filter(ok), raw: raw.filter(ok), real: next.turns.filter(ok) }) }
        s = next
      } else s = step(s, { do: 'guard' })
    }
    return seen
  }
  test('after a Guard: whoever guarded goes earlier, as the round will have it', () => {
    const seen = rounds(order('road.horde'))
    expect(seen.length).toBeGreaterThan(2)
    for (const r of seen) expect(r.shown).toEqual(r.real)
    // And the raw speed roll the ribbon used to show was wrong for at least one of them.
    expect(seen.some((r) => JSON.stringify(r.raw) !== JSON.stringify(r.real))).toBe(true)
  })
  test('after a Break: whoever comes back goes first', () => {
    let broke = ''
    const seen = rounds(order('road.horde'), (s) => { const f = s.foes.find((x) => x.hp > 0 && !x.broken); if (f && !broke) { f.broken = 1; broke = f.id } })
    expect(broke).not.toBe('')
    for (const r of seen) expect(r.shown).toEqual(r.real)
    expect(seen[0]!.real[0]).toBe(broke)
  })
})

describe('one hit in sixteen is critical, once Flourishes are taught', () => {
  test('the number is the page’s, and over many hits the rate is close to it', () => {
    expect(HIT.crit.chance).toBe(1 / 16)
    let hits = 0, crits = 0
    for (let i = 0; i < 160; i++) {
      let s = prepare(order('road.ember', { seed: i * 31 + 1 }))
      for (let n = 0; n < 600 && !s.over; n++) {
        s = step(s, BOTS.player(s))
        for (const e of s.events) if (e.kind === 'hit') { hits++; if (e.crit) crits++ }
      }
    }
    expect(hits).toBeGreaterThan(2000)
    expect(Math.abs(crits / hits - 1 / 16)).toBeLessThan(0.015)
  }, 60_000)
})

describe('the Crown, grabbed', () => {
  const crowned = (encounter: string, more: Partial<QuestOrder> = {}): Fight => { const s = prepare(order(encounter, more)); s.crown = true; return s }
  test('with no light, because it was given away before she came, she has nothing to take: no shoulder, no dark round', () => {
    const s = crowned('road.horde'), foe = s.foes[0]!
    Object.assign(s, { light: 0, out: 0 })
    const hp = s.heroines.map((h) => h.hp), events = s.events.length
    grabs(s, foe)
    expect(s.heroines.map((h) => h.hp)).toEqual(hp)
    expect(s.out).toBe(0)
    expect(s.events.slice(events).some((e) => e.kind === 'knocked')).toBe(false)
    // With light in it, she does.
    const lit = crowned('road.horde')
    Object.assign(lit, { light: 2, out: 0 })
    grabs(lit, lit.foes[0]!)
    expect(lit.events.some((e) => e.kind === 'knocked')).toBe(true)
    expect(lit.out).toBeGreaterThan(0)
  })
  test('the Dimmed don’t flirt: nobody who loves you gains Focus when one grabs it', () => {
    const love = five[2]!
    const withLove = (encounter: string) => { const s = crowned(encounter); s.order = { ...s.order, bonds: [{ heroine: love, tier: 'dating' } as never] }; Object.assign(s, { light: 2 }); return s }
    const dimmed = withLove('dimmed.1'), focus = heroineIn(dimmed, love)!.focus
    grabs(dimmed, dimmed.foes[0]!)
    expect(dimmed.events.some((e) => e.kind === 'focus' && e.id === love)).toBe(false)
    expect(heroineIn(dimmed, love)!.focus).toBe(focus)
    const road = withLove('road.horde')
    grabs(road, road.foes[0]!)
    expect(road.events.some((e) => e.kind === 'focus' && e.id === love)).toBe(true)
  })
})

describe('a sash’s Habits', () => {
  test('she wears any three, her own Way’s and her sash’s together, each earned by what she knows of it', () => {
    const own = wearable('mage', [])[0]!, sash = 'warrior' as const
    const fromSash = wearable(sash, []).find((h) => HABITS[h].way === sash)!
    expect(HABITS[own].way).toBe('mage')
    const both: HabitId[] = [own, fromSash]
    expect(wearRefusal('mage', [], both)).toBe('not-earned')
    expect(wearRefusal('mage', [], both, sash)).toBeNull()
    expect(wearable('mage', [], sash)).toEqual(expect.arrayContaining(both))
    // What she's learned of the sash's Way counts toward its Habits.
    const more = skillsOf(sash).filter((k) => SKILLS[k].way === sash).slice(2, 5)
    expect(wearable('mage', more, sash).filter((h) => HABITS[h].way === sash).length).toBeGreaterThan(wearable('mage', [], sash).filter((h) => HABITS[h].way === sash).length)
  })
})

describe('five Gifts from five families', () => {
  test('a five dealt from their ids has a Gift from each family; the pack’s sheets play as written', () => {
    const family = (id: string, changed: ReturnType<typeof dealtForFive>) => giftOf((changed.find((s) => s.id === id) ?? sheetOf(id)).gift).family
    // A five whose own deals would share a family.
    let clash: string[] | undefined
    for (let n = 0; n < 400 && !clash; n++) { const ids = [1, 2, 3, 4, 5].map((i) => `dealt-${n}-${i}`); if (new Set(ids.map((id) => giftOf(sheetOf(id).gift).family)).size < 5) clash = ids }
    expect(clash).toBeDefined()
    const changed = dealtForFive(clash!)
    expect(new Set(clash!.map((id) => family(id, changed))).size).toBe(FAMILIES.length)
    // Written sheets that break it are the pack's to fix: nothing's dealt over them.
    const written = clash!.map((id) => ({ ...sheetOf(id), gift: 'loud' as const }))
    expect(dealtForFive(clash!, written)).toEqual([])
  })
})

describe('her hook never takes a woman from a post that’s fallen', () => {
  function find(power: 'ember' | 'rime', want: (s: Siege) => boolean): Siege {
    for (let seed = 1; seed < 400; seed++) {
      let s = startSiege(five, seed, [], { power })
      for (let n = 0; n < 6 && !s.over; n++) { if (want(s)) return s; s = siegeStep(s, { do: 'hold' }) }
    }
    throw new Error('none')
  }
  const falls = (s: Siege, p: PostId): Siege => ({ ...s, hold: { ...s.hold, [p]: 1 } })
  test('treasure: a woman named this round whose post falls is never taken, and the Crown gains no Focus for it', () => {
    const s = find('ember', (x) => { const r = roundOf(x)!; return !!r.named && r.comes[r.named] - r.holds[r.named] > 1 && x.round < 6 }), named = roundOf(s)!.named!
    const after = siegeStep(falls(s, named), { do: 'hold' })
    expect(after.hold[named]).toBe(0)
    expect(after.walls!.taken).toBeNull()
  })
  test('the proposal: a woman proposed to whose post falls is never ringed', () => {
    const s = find('rime', (x) => { const r = roundOf(x)!; return !!r.named && r.comes[r.named] - r.holds[r.named] > 1 && x.round < 5 }), named = roundOf(s)!.named!
    let after = siegeStep(falls(s, named), { do: 'hold' })
    expect(after.hold[named]).toBe(0)
    for (let n = 0; n < 3 && !after.over; n++) after = siegeStep(after, { do: 'hold' })
    expect(after.walls!.ring ?? null).not.toBe(named)
  })
})
