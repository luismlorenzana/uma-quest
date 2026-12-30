// Every rule past the first lessons, one by one, in the training yard (docs/rpg/definition.md, "The battle, moment by moment" to
// "Losing, and how hard it is").
import { viewBond } from '@luismlorenzana/uma-engine'
import { describe, expect, test } from 'vitest'
import { BOTS, play, rate } from './bots'
import {
  actorOf, advise, again, ARMS, ARTS, BOND, costOf, CROWN, cueOf, earnedHabits, FAMILIES, FOCUS, GIFT_IDS, giftOf, HABIT_IDS, HABITS, heroineIn, LEANS, LEARNING, lessonPrice, MANNERS, movesOf, partyProblems, prepare,
  readSheet, refusal, replay, result, RING, sheetOf, sheetProblems, SKILL_IDS, SKILLS, skillsOf, STAND_INS, statsAt, statsOf, step, vitalsAfter, WAYS,
  type BattleEvent, type Fight, type Foe, type GiftId, type HabitId, type Heroine, type Move, type QuestOrder, type Sheet, type SkillId, type Way,
} from './index'

const [W, S, M, U, H] = STAND_INS.map((h) => h.id) as [string, string, string, string, string]
const FIVE = [W, S, M, U, H]
/** Five who know everything, in the yard. `sheets` changes some of them. */
const order = (more: Partial<QuestOrder> = {}, encounter = 'yard.three'): QuestOrder => ({
  party: FIVE, bonds: [], encounter, seed: 7, guest: true, invited: 3, learned: Object.fromEntries(FIVE.map((id) => [id, SKILL_IDS])), ...more,
})
const as = (id: string, change: Partial<Sheet>): Sheet => ({ ...sheetOf(id), ...change })
const gifted = (id: string, gift: GiftId, more: Partial<QuestOrder> = {}, encounter?: string) => prepare(order({ sheets: [as(id, { gift })], ...more }, encounter))
/** The same fight, with her turn begun, a full ring and all the SP she wants. A fight is plain data, so a test can set it. */
function turn(s: Fight, id: string, change: Partial<Heroine> = {}): Fight {
  const rest = [...s.heroines, ...s.foes].map((u) => u.id).filter((x) => x !== id)
  return { ...s, events: [], turns: [id, ...rest], turn: 0, heroines: s.heroines.map((h) => (h.id === id ? { ...h, ready: true, focus: 3, sp: h.maxSp, ring: 100, ...change } : h)) }
}
const foes = (s: Fight, change: Partial<Foe>): Fight => ({ ...s, foes: s.foes.map((f) => ({ ...f, ...change })) })
const her = (s: Fight, id: string) => heroineIn(s, id)!
const use = (skill: SkillId, target?: string, focus = 0): Move => ({ do: 'skill', skill, focus, ...(target && { target }) })
const swing = (id: string, focus = 0, target = 'hand-1'): Move => ({ do: 'attack', kind: sheetOf(id).arm, target, focus })
const events = <K extends BattleEvent['kind']>(s: Fight, kind: K) => s.events.filter((e): e is Extract<BattleEvent, { kind: K }> => e.kind === kind)
const dealt = (s: Fight, move: Move, by?: string) => events(step(s, move), 'hit').filter((e) => !by || e.by === by).reduce((n, e) => n + e.amount, 0)
/** How much more one fight's move does than the other's, on the same dice. */
const more = (a: Fight, b: Fight, move: Move) => dealt(a, move) / dealt(b, move)
/** Lets the foes play: she guards, and so does everybody after her, until the round's over. */
function round(s: Fight, move: Move = { do: 'guard' }): Fight { const now = s.round; let next = step(s, move); const all = [...next.events]; while (!next.over && next.round === now) { next = step(next, { do: 'guard' }); all.push(...next.events) } return { ...next, events: all } }
/** One foe, who means to hit `at`. */
const alone = (s: Fight, at: string, power = 1): Fight => ({ ...s, turns: [s.turns[s.turn]!, 'hand-1'], turn: 0, foes: s.foes.map((f, i) => (i ? { ...f, hp: 0, intent: null } : { ...f, intent: { move: 'swing', target: at, power } })) })

describe('every fight there could be', () => {
  // 200 women nobody has written a sheet for, in 40 fives, played with every legal move there is, at random.
  const seen = { skills: new Set<string>(), gifts: new Set<string>(), moves: new Set<string>() }
  test('200 dealt Heroines play any legal move, and nothing ever goes out of bounds', () => {
    // Each five goes twice: fresh, and on its last legs, so there's somebody to stand up.
    for (let go = 0; go < 80; go++) {
      const five = go % 40, weary = go >= 40
      const party = Array.from({ length: 5 }, (_, i) => `dealt-${five * 5 + i}`), sheets = party.map((id, i) => ({ ...sheetOf(id), gift: GIFT_IDS[(five * 5 + i) % 25]! }))
      const pick = <T>(all: readonly T[], n: number) => all[(five * 7 + n * 13) % all.length]!
      const bonds = party.map((id, i) => viewBond(id, { tier: pick(['met', 'friend', 'trusted', 'dating', 'true-love'] as const, i), bar: pick([0, 30, 60, 100], i) }))
      const sashes = Object.fromEntries(sheets.flatMap((h, i) => (pick(WAYS, i) === h.way ? [] : [[h.id, pick(WAYS, i)]])))
      const o: QuestOrder = {
        party, sheets, bonds, sashes, seed: five * 101 + 3, level: 1 + five, encounter: pick(['yard.three', 'yard.eight', 'yard.champion', 'cellar.eel+flooded'], 1), guest: five % 3 > 0, invited: five % 4, partyCrown: five % 2 === 0,
        vitals: Object.fromEntries(party.map((id) => [id, { hp: weary ? 90 : 9999, sp: 9999, ring: 100 }])),
        learned: Object.fromEntries(party.map((id) => [id, SKILL_IDS])), habits: Object.fromEntries(party.map((id, i) => [id, [0, 1, 2].map((n) => pick(HABIT_IDS, i + n))])),
      }
      let s = prepare(o), dice = five + 1
      for (let n = 0; n < 160 && !s.over; n++) {
        const can = movesOf(s)
        dice = (Math.imul(dice, 1103515245) + 12345) & 0x7fffffff
        // Mostly the interesting ones: a kind of move first, then one of that kind.
        const kinds = [...new Set(can.map((m) => (m.do === 'skill' ? m.skill : m.do)))], kind = kinds[(dice >> 9) % kinds.length], some = can.filter((m) => (m.do === 'skill' ? m.skill : m.do) === kind), move = some[(dice >> 16) % some.length]!
        const actor = actorOf(s)!, next = step(s, move)
        expect(next, `${JSON.stringify(move)} changed nothing`).not.toBe(s)
        seen.moves.add(move.do)
        if (move.do === 'skill') seen.skills.add(move.skill)
        if (move.do === 'flourish') seen.gifts.add(actor.gift!)
        s = next
        for (const h of s.heroines) {
          // Nobody goes down twice without getting up.
          const falls = s.events.filter((e) => (e.kind === 'kneel' || e.kind === 'stand') && e.id === h.id).map((e) => e.kind)
          expect(falls.some((e, i) => e === 'kneel' && falls[i - 1] === 'kneel')).toBe(false)
          expect(h.hp >= 0 && h.hp <= h.maxHp && h.sp >= 0 && h.sp <= h.maxSp && h.focus >= 0 && h.focus <= FOCUS.max && h.ring >= 0 && h.ring <= RING.full && h.cushion >= 0).toBe(true)
          for (const v of [h.hp, h.sp, h.focus, h.ring, h.might]) expect(Number.isInteger(v)).toBe(true)
        }
        for (const f of s.foes) expect(f.hp >= 0 && f.hp <= f.maxHp && f.shield >= 0 && f.shield <= f.maxShield).toBe(true)
        expect(s.light >= 0 && s.light <= CROWN.holds).toBe(true)
        expect(s.over || (actorOf(s) && s.foes.some((f) => f.hp > 0) && s.heroines.some((h) => h.hp > 0))).toBeTruthy()
      }
      expect(replay(o, s.moves)).toEqual(s)
      expect(JSON.parse(JSON.stringify(s))).toEqual(s)
    }
    expect([...seen.moves].sort()).toEqual(['attack', 'crown', 'flourish', 'guard', 'party-crown', 'skill', 'strike'])
    expect(SKILL_IDS.filter((id) => !seen.skills.has(id))).toEqual([])
    expect(GIFT_IDS.filter((id) => !seen.gifts.has(id))).toEqual([])
  }, 60_000)
})

describe('how hard it is', () => {
  test('small fights reward speed, and nobody loses one', () => {
    const three = { masher: rate('yard.three', BOTS.masher, 100), spender: rate('yard.three', BOTS.spender, 100), saver: rate('yard.three', BOTS.saver, 100) }
    for (const r of Object.values(three)) expect(r.won).toBe(1)
    expect(three.spender.rounds).toBeLessThan(three.saver.rounds)
    expect(three.masher.rounds).toBeGreaterThan(three.saver.rounds + 1.5)
  })
  test('a crowd can’t be beaten with one button', () => {
    expect(rate('yard.eight', BOTS.masher, 60).won).toBe(0)
    for (const bot of [BOTS.spender, BOTS.saver]) expect(rate('yard.eight', bot, 100).won).toBeGreaterThan(0.9)
  })
  test('a champion rewards saving, by 25 points or more', () => {
    const spender = rate('yard.champion', BOTS.spender, 150), saver = rate('yard.champion', BOTS.saver, 150)
    expect(rate('yard.champion', BOTS.masher, 60).won).toBe(0)
    expect(spender.won).toBeGreaterThan(0.4)
    expect(saver.won - spender.won).toBeGreaterThan(0.25)
    expect(saver.rounds).toBeLessThan(spender.rounds - 1)
  }, 30_000)
  test('bonds and the party crown make a hard fight shorter, and Kindly makes it gentler', () => {
    const lit = { bonds: FIVE.map((id, i) => viewBond(id, { tier: i ? 'trusted' : 'true-love', bar: 100 })) }, plain = rate('yard.champion', BOTS.player, 80)
    expect(rate('yard.champion', BOTS.player, 80, lit).rounds).toBeLessThan(plain.rounds - 0.8)
    expect(rate('yard.champion', BOTS.player, 80, { partyCrown: true }).rounds).toBeLessThan(plain.rounds - 0.4)
    expect(rate('yard.champion', BOTS.spender, 80, { telling: 'kindly' }).won).toBeGreaterThan(rate('yard.champion', BOTS.spender, 80).won + 0.2)
  }, 30_000)
})

describe('the Crown’s light', () => {
  test('gathers one a round, up to three, and all of it goes to one woman for nobody’s turn', () => {
    const s = prepare(order())
    expect(s.light).toBe(1)
    const id = actorOf(s)!.id, given = step({ ...s, light: 3 }, { do: 'crown', to: U })
    expect([given.light, her(given, U).focus - her(s, U).focus, actorOf(given)!.id]).toEqual([0, 3, id])
    expect(refusal(given, { do: 'crown', to: U })).toBe('no-light')
    expect(refusal({ ...s, light: 3, heroines: s.heroines.map((h) => ({ ...h, focus: 5 })) }, { do: 'crown', to: U })).toBe('focus')
  })
  test('isn’t there in a fight that hasn’t taught it', () => {
    const s = prepare(order({}, 'road.five'))
    expect([s.light, refusal(s, { do: 'crown', to: W })]).toEqual([0, 'not-yet-taught'])
  })
  test('when it’s full, a foe goes for it. Left alone she keeps it, and a guard stops her', () => {
    let s = prepare(order())
    while (s.light < 3 || !s.foes.some((f) => f.intent?.move === 'grab')) s = round(turn({ ...s, light: 2, out: 0, heroines: s.heroines.map((h) => ({ ...h, hp: h.maxHp })) }, actorOf(s)!.id))
    const thief = s.foes.find((f) => f.intent?.move === 'grab')!, open = { ...s, turns: [W, thief.id, S], turn: 0, heroines: s.heroines.map((h) => ({ ...h, guard: false, ready: h.id === W })) }
    const lost = step(open, swing(W)), kept = step(open, { do: 'guard' })
    expect(events(lost, 'knocked')).toEqual([{ kind: 'knocked', by: thief.id, lost: 3 }])
    expect([lost.light, lost.foes.find((f) => f.id === thief.id)!.might]).toEqual([0, 4])
    expect(events(kept, 'kept')).toEqual([{ kind: 'kept', id: W, from: thief.id }])
    expect([kept.light, events(kept, 'hurt')[0]]).toMatchObject([3, { id: W, guarded: true }])
    // Daring her works too: she'd rather have the fight.
    expect(step(turn(open, W), use('come-at-me')).foes.some((f) => f.intent?.move === 'grab')).toBe(false)
  })
})

describe('buffs and statuses', () => {
  test('Might, Guard and Haste add time and never size, and the other way takes it off', () => {
    const s = turn(prepare(order()), U), once = step(s, use('parade')), twice = step(turn(once, U), use('parade'))
    expect([her(once, W).might, her(twice, W).might, her(step(turn(twice, U), use('parade')), W).might]).toEqual([3, 6, 6])
    const a = turn({ ...s, heroines: s.heroines.map((h) => ({ ...h, might: 3 })) }, W), b = turn({ ...s, heroines: s.heroines.map((h) => ({ ...h, might: 6 })) }, W), none = turn(s, W)
    expect(more(a, none, swing(W))).toBeCloseTo(1.25, 1)
    expect(more(a, b, swing(W))).toBe(1)
    const stern = step(turn(foes(s, { might: 2 }), H), use('stern-word', 'hand-1'))
    expect(stern.foes[0]!.might).toBe(-1)
  })
  test('Haste moves her up the order', () => {
    const place = (haste: number) => { let n = 0; for (let seed = 0; seed < 40; seed++) { const s = prepare(order({ seed })), next = round({ ...s, upcoming: [], heroines: s.heroines.map((h) => ({ ...h, haste: h.id === W ? haste : 0 })) }); n += next.upcoming.indexOf(W) } return n }
    expect(place(4)).toBeLessThan(place(0))
    expect(place(-4)).toBeGreaterThan(place(0))
  })
  test('Flustered: she can’t spend Focus, and a foe’s big move waits', () => {
    const s = turn(prepare(order()), W, { is: { flustered: 1 } })
    expect([refusal(s, swing(W, 1)), refusal(s, swing(W))]).toEqual(['flustered', null])
    expect(her(step(s, swing(W)), W).is).toEqual({})
    const raised = foes(turn(prepare(order({}, 'yard.champion')), U), { raised: 1, intent: { move: 'hammer', power: 1 } }), after = round({ ...raised, turns: [U, 'champion'] }, use('stage-fright', 'champion'))
    expect(events(after, 'skip')[0]).toEqual({ kind: 'skip', id: 'champion', why: 'flustered' })
    expect([events(after, 'hurt').length, after.foes[0]!.intent]).toEqual([0, expect.objectContaining({ move: 'hammer' })])
  })
  test('Smitten: neither side will aim at whoever did it, unless there’s nobody else', () => {
    const s = turn(prepare(order()), W, { is: { smitten: 2 }, fancies: 'hand-1' })
    expect([refusal(s, swing(W)), refusal(s, swing(W, 0, 'hand-2'))]).toEqual(['smitten', null])
    expect(refusal({ ...s, foes: s.foes.map((f, i) => (i ? { ...f, hp: 0 } : f)) }, swing(W))).toBeNull()
    for (let seed = 0; seed < 20; seed++) { const at = prepare(order({ seed })), next = round(foes(at, { is: { smitten: 3 }, fancies: M })); for (const f of next.foes) if (f.intent && 'target' in f.intent) expect(f.intent.target).not.toBe(M) }
  })
  test('Tipsy hits a third harder at anybody, Unbuckled takes a quarter more, and Dozing misses turns until she’s hit', () => {
    const s = prepare(order()), one = { ...s, foes: s.foes.map((f, i) => (i ? { ...f, hp: 0 } : f)) }
    expect(events(step(turn(one, W, { is: { tipsy: 2 } }), swing(W)), 'hit')[0]!.id).toBe('hand-1')
    expect(new Set(Array.from({ length: 30 }, (_, dice) => events(step({ ...turn(s, W, { is: { tipsy: 2 } }), dice: dice * 999 }, swing(W)), 'hit')[0]!.id)).size).toBe(3)
    expect(more(turn(foes(s, { is: { unbuckled: 2 } }), W), turn(s, W), swing(W))).toBeCloseTo(1.25, 1)
    const nap = foes(turn(s, W), { is: { dozing: 3 } }), woken = step(nap, swing(W))
    expect(woken.foes.map((f) => !!f.is.dozing)).toEqual([false, true, true])
    expect(events(round(nap), 'skip').filter((e) => e.why === 'dozing')).toHaveLength(3)
    // Everybody asleep still ends: they wake by themselves.
    expect(play(order({ seed: 2 }), BOTS.saver).over).toBe('won')
    const all = { ...foes(s, { is: { dozing: 3 }, intent: null }), heroines: s.heroines.map((h) => (h.id === actorOf(s)!.id ? h : { ...h, is: { dozing: 3 } })) }
    expect(actorOf(step(all, { do: 'guard' }))).not.toBeNull()
  })
  test('guarding halves a blow, goes early next round, and gives back a little SP', () => {
    const s = alone(turn(prepare(order()), W, { sp: 10 }), W), guarded = step(s, { do: 'guard' }), open = step({ ...s, heroines: s.heroines.map((h) => (h.id === W ? { ...h, sp: 60 } : h)) }, use('second-wind'))
    expect(events(guarded, 'hurt')[0]!.amount / events(open, 'hurt')[0]!.amount).toBeCloseTo(0.5, 0)
    expect(her(guarded, W).sp).toBeGreaterThan(10)
  })
})

describe('the forty skills', () => {
  const s = prepare(order())
  const as_ = (id: string, skill: SkillId, target?: string, focus = 0, from = s, change: Partial<Heroine> = {}) => step(turn(from, id, change), use(skill, target, focus))
  test('eight to a Way, with the last one last, and each costs 4 to 40 SP', () => {
    for (const way of WAYS) expect(skillsOf(way)).toHaveLength(8)
    for (const id of SKILL_IDS) expect(SKILLS[id].sp >= 4 && SKILLS[id].sp <= 40, id).toBe(true)
    expect(skillsOf('warrior').at(-1)).toBe('the-bill')
    expect(WAYS.map((w) => skillsOf(w).at(-1))).toEqual(['the-bill', 'the-last-word', 'everything-at-once', 'the-whole-tavern', 'not-on-my-watch'])
  })
  test('every one that hits, hits with her own kinds as often as it says', () => {
    const hits = (after: Fight, id: string) => events(after, 'hit').filter((e) => e.by === id).map((e) => e.with)
    const big = foes(s, { hp: 9e5, maxHp: 9e5, shield: 9, maxShield: 9 })
    expect(hits(as_(W, 'one-two-three', 'hand-1', 0, big), W)).toEqual(['axe', 'axe', 'axe'])
    expect(hits(as_(W, 'sweep', undefined, 0, big), W)).toHaveLength(3)
    expect(hits(as_(S, 'twin-cut', 'hand-1', 0, big), S)).toEqual(['sword', 'lightning'])
    expect(hits(as_(M, 'twice-over', undefined, 0, big), M)).toHaveLength(6)
    expect(hits(as_(M, 'everything-at-once', 'hand-1', 0, big), M)).toEqual([...ARTS])
    expect(hits(as_(U, 'the-whole-tavern', 'hand-1', 0, big), U)).toEqual(['bow', 'dark', 'bow'])
    expect(more(turn(big, W, { blows: 4 }), turn(big, W), use('the-bill', 'hand-1'))).toBeCloseTo((1.4 + 4 * 0.35) / 1.4, 1)
  })
  test('the Warrior opens armour, stands in front, and gets her breath back', () => {
    expect(as_(W, 'strip-the-plate', 'hand-1').foes[0]!.is).toEqual({ unbuckled: 3 })
    const line = step(alone(turn(s, W), M), use('hold-the-line'))
    expect([events(line, 'covers')[0], events(line, 'hurt')[0]]).toMatchObject([{ id: W, whom: M }, { id: W }])
    expect(events(as_(W, 'second-wind', undefined, 0, s, { hp: 50 }), 'heal')[0]!.amount).toBeGreaterThan(100)
  })
  test('the Spellblade plays with the order', () => {
    const cut = step({ ...turn(s, S), turns: [S, 'hand-1', W, 'hand-2'] }, use('cut-in', 'hand-1'))
    expect(cut.turns).toEqual([S, W, 'hand-2', 'hand-1'])
    expect(round(turn(s, S), use('quickstep')).turns[0]).toBe(S)
    const word = as_(S, 'the-last-word')
    expect([actorOf(word)!.id, word.turn]).toEqual([S, 0])
    const second = step(word, swing(S)), third = step(second, swing(S))
    expect([actorOf(second)!.id, actorOf(third)?.id === S && third.round === s.round]).toEqual([S, false])
    const back = step(alone(turn(s, S), S), use('riposte'))
    expect(events(back, 'hit')[0]).toMatchObject({ id: 'hand-1', by: S, with: 'sword' })
    const shown = turn(foes(s, { shield: 1, weak: ['sword'] }), S, { ring: 0, showing: 2 })
    expect(her(step(shown, swing(S)), S).ring).toBe(100)
    const edged = as_(S, 'lend-an-edge', W, 0, foes(s, { weak: ['lightning'] }))
    expect(events(step(turn(edged, W), swing(W)), 'hit')[0]).toMatchObject({ with: 'axe', weak: true })
  })
  test('the Mage knows things, and puts things off', () => {
    expect(as_(M, 'read-her-like-a-book', 'hand-1').foes[0]!.known.sort()).toEqual([...s.foes[0]!.weak].sort())
    const named = as_(M, 'name-a-weakness', 'hand-1', 0, foes(s, { weak: ['bow'] }))
    expect([named.foes[0]!.weak, named.foes[0]!.known]).toEqual([['bow', 'ice'], ['ice']])
    const hammer = foes(turn(prepare(order({}, 'yard.champion')), M), { raised: 1, intent: { move: 'hammer', power: 1 } }), later = round({ ...hammer, turns: [M, 'champion'] }, use('not-now-dear', 'champion'))
    expect([events(later, 'hurt').length, later.foes[0]!.raised, later.foes[0]!.intent?.move]).toEqual([0, 1, 'hammer'])
    expect(refusal(turn(s, M), use('not-now-dear', 'hand-1'))).toBe('nothing-raised')
    const hot = turn(as_(M, 'overheat'), M)
    expect([costOf(her(hot, M), 'bolt'), costOf(her(hot, M), 'mend')]).toEqual([16, 8])
    expect(more(hot, turn(s, M), use('bolt', 'hand-1'))).toBeCloseTo(1.8, 1)
    expect(her(step(hot, use('bolt', 'hand-1')), M).heat).toBe(false)
  })
  test('the Summoner brings people, and they need to be there', () => {
    const none = prepare(order({ guest: false, invited: 0 }))
    for (const id of ['call-a-friend', 'encore', 'decoy'] as const) expect(refusal(turn(none, U), use(id))).toBe('nobody-with-you')
    expect(refusal(turn(none, U), use('the-whole-tavern', 'hand-1'))).toBe('nobody-with-you')
    const with_ = as_(U, 'call-a-friend')
    expect(events(as_(U, 'encore', undefined, 0, { ...s, guest: 2 }), 'towel')).toHaveLength(1)
    expect(with_.guest).toBe(3)
    const decoyed = step(alone(turn({ ...s, guest: 2 }, U), W), use('decoy'))
    expect([events(decoyed, 'decoyed').length, events(decoyed, 'hurt').length, decoyed.decoy]).toEqual([1, 0, false])
    const swapped = step({ ...turn(s, U), turns: [U, W, 'hand-1', M] }, { do: 'skill', skill: 'after-you', target: W, other: M, focus: 0 })
    expect([swapped.turns, actorOf(swapped)!.id]).toEqual([[U, M, 'hand-1', W], U])
    expect(as_(U, 'stage-fright', 'hand-1').foes[0]!.is).toEqual({ flustered: 1 })
  })
  test('the Healer keeps them standing, and hands out Focus', () => {
    const down = { ...s, heroines: s.heroines.map((h) => (h.id === M ? { ...h, hp: 0 } : h)) }
    expect([refusal(turn(s, H), use('up-you-get', M)), refusal(turn(down, H), use('mend', M))]).toEqual(['no-target', 'no-target'])
    expect(her(as_(H, 'up-you-get', M, 0, down), M).hp).toBeGreaterThan(80)
    expect(events(as_(H, 'pep-talk', W, 1), 'focus')[0]).toEqual({ kind: 'focus', id: W, by: H, focus: her(s, W).focus + 3 })
    expect(refusal(turn(s, H), use('pep-talk', H))).toBe('no-target')
    const messy = { ...s, heroines: s.heroines.map((h) => (h.id === W ? { ...h, hp: 100, is: { tipsy: 2, unbuckled: 2 }, might: -2, soaked: true } : h)) }, bathed = as_(H, 'bubble-bath', W, 0, messy)
    expect(her(bathed, W)).toMatchObject({ is: {}, might: 0, soaked: false, mends: 3 })
    expect(her(round(turn(bathed, H)), W).mends).toBe(2)
    const kissed = step(alone(turn(s, H), W, 0.2), use('kiss-it-better', W))
    expect(events(kissed, 'hurt')[0]).toMatchObject({ id: W, soft: expect.any(Number) })
    const watched = step(alone(turn({ ...s, heroines: s.heroines.map((h) => (h.id === M ? { ...h, hp: 5 } : h)) }, H), M), use('not-on-my-watch'))
    expect([her(watched, M).hp, events(watched, 'still-up')]).toEqual([1, [{ kind: 'still-up', id: M }]])
  })
  test('Focus makes a skill stronger, or longer', () => {
    const big = turn(foes(s, { hp: 9e5, shield: 9 }), M)
    expect([1, 2, 3].map((n) => Math.round((dealt(big, use('bolt', 'hand-1', n)) / dealt(big, use('bolt', 'hand-1'))) * 10) / 10)).toEqual([1.9, 2.8, 3.7])
    expect(her(as_(U, 'parade', undefined, 2), W).might).toBe(5)
  })
})

describe('what she learns', () => {
  test('the first two come with her Way, the rest cost more each time, and the last waits for the others', () => {
    expect(lessonPrice('haymaker', 'warrior', [])).toBeNull()
    expect(lessonPrice('sweep', 'warrior', [])).toBe(LEARNING[2])
    expect(lessonPrice('sweep', 'mage', [])).toBeNull()
    const rest = skillsOf('warrior').slice(2, -1)
    expect([lessonPrice('the-bill', 'warrior', rest.slice(1)), lessonPrice('the-bill', 'warrior', rest)]).toEqual([null, 300])
    // One road pays about 230: four or five skills in all by the end of it, and the eighth by the fourth.
    expect(LEARNING[2] + LEARNING[3] + LEARNING[4]).toBeLessThanOrEqual(230)
    expect(LEARNING.slice(2).reduce((n, c) => n + c, 0)).toBeLessThanOrEqual(230 * 4)
  })
  test('a sash brings its Way’s skills, what she’s learned of it, and its Habits, and she keeps the rest', () => {
    const learned = { [W]: ['sweep', 'pep-talk'] as SkillId[] }, plain = prepare(order({ learned, guest: false })), sashed = prepare(order({ learned, guest: false, sashes: { [W]: 'healer' } }))
    expect(her(plain, W).skills).toEqual(['haymaker', 'come-at-me', 'sweep'])
    expect(her(sashed, W).skills).toEqual(['haymaker', 'come-at-me', 'mend', 'round-of-drinks', 'sweep', 'pep-talk'])
    expect(earnedHabits(her(sashed, W).skills)).toEqual(['sleeps-in-her-armour', 'clean-hands'])
  })
  test('Habits come at two, five and eight skills, and she wears three she’s earned', () => {
    for (const way of WAYS) expect(HABIT_IDS.filter((id) => HABITS[id].way === way).map((id) => HABITS[id].at)).toEqual([2, 5, 8])
    const worn = (habits: HabitId[], learned?: QuestOrder['learned']) => her(prepare(order({ habits: { [W]: habits }, ...(learned && { learned }) })), W).habits
    expect(worn(['sleeps-in-her-armour', 'holds-a-grudge', 'front-of-the-queue', 'reads-ahead'])).toEqual(['sleeps-in-her-armour', 'holds-a-grudge', 'front-of-the-queue'])
    expect(worn(['holds-a-grudge', 'sleeps-in-her-armour'], {})).toEqual(['sleeps-in-her-armour'])
  })
  const wearing = (way: Way, id: HabitId, more: Partial<QuestOrder> = {}, encounter?: string) => { const who = FIVE[WAYS.indexOf(way)]!; return { who, on: prepare(order({ habits: { [who]: [id] }, ...more }, encounter)), off: prepare(order(more, encounter)) } }
  test('each Habit does what it says', () => {
    expect(her(wearing('warrior', 'sleeps-in-her-armour', { seed: 3 }).on, W).guard || actorOf(wearing('warrior', 'sleeps-in-her-armour', { seed: 3 }).on)!.id === W).toBe(true)
    const g = wearing('warrior', 'holds-a-grudge'); expect(more(turn(g.on, W, { grudge: 'hand-1' }), turn(g.off, W, { grudge: 'hand-1' }), swing(W))).toBeCloseTo(1.25, 1)
    const q = wearing('warrior', 'front-of-the-queue'), took = (s: Fight) => events(step(alone(turn(s, S), M), { do: 'guard' }), 'hurt')[0]!.amount; expect(took(q.on) / took(q.off)).toBeCloseTo(0.9, 1)
    const b = wearing('spellblade', 'both-hands'); expect(more(turn(b.on, S, { last: 'lightning' }), turn(b.off, S, { last: 'lightning' }), swing(S))).toBeCloseTo(1.15, 1)
    const o = wearing('spellblade', 'last-orders'); expect(her(step(turn(foes(o.on, { hp: 1 }), S), swing(S)), S).focus).toBe(4)
    const r = wearing('mage', 'reads-ahead', {}, 'yard.eight'); expect([r.on.foes.some((f) => f.planned), r.off.foes.some((f) => f.planned)]).toEqual([true, false])
    const plans = Object.fromEntries(r.on.foes.map((f) => [f.id, f.planned])), next = round(r.on); for (const f of next.foes) if (plans[f.id] && f.intent && f.intent.move !== 'grab') expect(f.intent).toEqual(plans[f.id])
    expect([costOf(her(wearing('mage', 'small-print').on, M), 'bolt'), SKILLS.bolt.sp]).toEqual([6, 8])
    const f = wearing('mage', 'big-finish'); expect(more(turn(f.on, M), turn(f.off, M), use('bolt', 'hand-1', 3))).toBeCloseTo(1.15, 1)
    const k = wearing('summoner', 'brings-snacks'), tired = (s: Fight) => her(round({ ...s, heroines: s.heroines.map((h) => ({ ...h, sp: h.id === M ? 10 : h.sp })) }), M).sp; expect(tired(k.on) - tired(k.off)).toBe(3)
    expect(step(turn(wearing('summoner', 'good-company').on, U), use('call-a-friend')).guest).toBe(4)
    expect(wearing('summoner', 'knows-everybody').on.guest).toBe(1)
    const hurt = (s: Fight) => events(step(turn({ ...s, heroines: s.heroines.map((h) => ({ ...h, hp: 60 })) }, H), use('mend', W)), 'heal')[0]!.amount, c = wearing('healer', 'clean-hands'); expect(hurt(c.on) / hurt(c.off)).toBeCloseTo(1.15, 1)
    const p = wearing('healer', 'carries-plasters'); expect(events(round({ ...p.on, heroines: p.on.heroines.map((h) => ({ ...h, hp: h.maxHp - 50 })) }), 'heal').length).toBeGreaterThan(0)
    const spare = wearing('healer', 'keeps-a-spare').on, fallen = step(alone(turn({ ...spare, heroines: spare.heroines.map((h) => (h.id === M ? { ...h, hp: 1 } : h)) }, W), M), { do: 'guard' }); expect([events(fallen, 'stand')[0], fallen.spare]).toMatchObject([{ id: M, by: H }, false])
    const order_ = (s: Fight) => Array.from({ length: 30 }, (_, dice) => round({ ...s, dice: dice * 77, upcoming: [] }).upcoming.indexOf(S)).reduce((a, x) => a + x, 0), l = wearing('spellblade', 'light-on-her-feet'); expect(order_(l.on)).toBeLessThanOrEqual(order_(l.off))
  })
})

describe('the 25 Gifts', () => {
  test('five families of five, and one that needs pointing says so', () => {
    for (const family of FAMILIES) expect(GIFT_IDS.filter((id) => giftOf(id).family === family)).toHaveLength(5)
    expect(new Set(STAND_INS.map((h) => giftOf(h.gift).family)).size).toBe(5)
  })
  test('nobody has one until it’s taught', () => {
    const s = prepare(order({}, 'road.five'))
    expect([s.heroines.every((h) => h.gift === null), refusal(s, { do: 'flourish' })]).toEqual([true, 'not-yet-taught'])
  })
  test('the ring fills when she’s hit and when she Breaks somebody, and a Flourish empties it for no turn', () => {
    const s = prepare(order()), after = step(alone(turn(s, W, { ring: 0 }), W), { do: 'guard' })
    expect(her(after, W).ring).toBeGreaterThan(RING.hurt)
    const broke = step(turn(foes(s, { shield: 1, weak: ['axe'] }), W, { ring: 0 }), swing(W))
    expect(her(broke, W).ring).toBeGreaterThanOrEqual(RING.breaks)
    expect(refusal(turn(s, W, { ring: 99 }), { do: 'flourish' })).toBe('ring')
    const used = step(turn(gifted(W, 'packed-lunch'), W, { focus: 1 }), { do: 'flourish' })
    expect([her(used, W).ring, her(used, W).focus, actorOf(used)!.id]).toEqual([0, 4, W])
    // A ring she's half filled comes along to the next fight.
    expect(vitalsAfter(after)[W]!.ring).toBe(her(after, W).ring)
    expect(her(prepare(order({ vitals: { [W]: { hp: 100, sp: 5, ring: 60 } } })), W).ring).toBe(60)
  })
  const plain = prepare(order({ sheets: [as(W, { gift: 'clean-living' })] }))
  const flourish = (gift: GiftId, target?: string, from?: (s: Fight) => Fight, change?: Partial<Heroine>) => { const s = turn(gifted(W, gift), W, change); return step(from ? from(s) : s, { do: 'flourish', ...(target && { target }) }) }
  test('Starters', () => {
    expect(gifted(W, 'early-riser', { sheets: [as(W, { gift: 'early-riser' }), as(M, { gift: 'loud' })] }).turns[0]).toBe(W)
    expect(flourish('early-riser').turns.filter((id) => id === W)).toHaveLength(2)
    expect(her(gifted(W, 'packed-lunch'), W).focus - her(plain, W).focus).toBe(actorOf(plain)!.id === actorOf(gifted(W, 'packed-lunch'))!.id ? 1 : 1)
    expect(gifted(W, 'sharp-eye').foes.every((f) => f.known.length === 1)).toBe(true)
    const eye = flourish('sharp-eye', undefined, (s) => foes(s, { weak: ['bow', 'dark'], known: [] }))
    expect([eye.foes.every((f) => f.known.length === 2), events(step(eye, swing(W)), 'hit')[0]!.weak]).toEqual([true, true])
    expect(her(gifted(W, 'borrowed-blade', { arms: { [W]: 'lance' } }), W).arm).toBe('lance')
    expect(events(step(flourish('borrowed-blade'), { do: 'attack', kind: 'axe', target: 'hand-1', focus: 0 }), 'hit').filter((e) => e.by === W).map((e) => e.with)).toEqual([...ARMS])
    expect(her(gifted(W, 'good-boots'), W).haste).toBe(3)
    expect(round(flourish('good-boots')).turns.slice(0, 5).sort()).toEqual([...FIVE].sort())
  })
  test('Breakers', () => {
    const heavy = turn(foes(gifted(W, 'heavy-hand'), { shield: 5, weak: ['axe'], hp: 9e5 }), W), one = step(heavy, swing(W))
    expect([one.foes[0]!.shield, step(turn(one, W), swing(W)).foes[0]!.shield]).toEqual([3, 2])
    expect(step(flourish('heavy-hand', undefined, (s) => foes(s, { shield: 5, weak: ['bow'] })), swing(W)).foes[0]!.shield).toBe(2)
    const domino = step(turn(foes(gifted(W, 'domino'), { shield: 1, weak: ['axe'] }), W), swing(W))
    expect(events(domino, 'break').map((e) => e.id)).toEqual(['hand-1', 'hand-2', 'hand-3'])
    expect(flourish('domino').foes.map((f) => f.shield)).toEqual([1, 1, 1])
    const down = (s: Fight) => foes(s, { broken: 2, shield: 0 })
    expect(more(turn(down(gifted(W, 'kick-her')), W), turn(down(plain), W), swing(W))).toBeCloseTo(1.25, 1)
    expect(flourish('kick-her', 'hand-2', down).foes.map((f) => f.broken)).toEqual([2, 3, 2])
    expect(refusal(turn(gifted(W, 'kick-her'), W), { do: 'flourish', target: 'hand-1' })).toBe('no-target')
    expect(more(turn(gifted(W, 'door-kicker'), W), turn(plain, W), swing(W))).toBeCloseTo(1.33, 1)
    let kicked = flourish('door-kicker', 'hand-1', (s) => foes(s, { broken: 1, shield: 0 })); kicked = round(kicked)
    expect(kicked.foes.map((f) => f.shield)).toEqual([1, 2, 2])
    const through = step(turn(foes(gifted(W, 'follow-through'), { hp: 20, weak: ['bow'] }), W), swing(W))
    expect(events(through, 'spill')[0]).toMatchObject({ id: 'hand-2', by: W })
    expect(new Set(events(step(flourish('follow-through', undefined, (s) => foes(s, { hp: 9e5 })), swing(W)), 'hit').filter((e) => e.by === W).map((e) => e.id)).size).toBe(3)
  })
  test('Keepers', () => {
    const took = (s: Fight, who = W) => events(step(alone(turn(s, S), who), swing(S, 0, 'hand-1')), 'hurt')[0]
    expect(took(gifted(W, 'thick-skin'))!.amount / took(plain)!.amount).toBeCloseTo(0.8, 1)
    expect(events(step(alone(flourish('thick-skin'), M), swing(W)), 'hurt')[0]!.id).toBe(W)
    const nearly = (s: Fight) => alone(turn({ ...s, heroines: s.heroines.map((h) => (h.id === W ? { ...h, hp: 1 } : h)) }, S), W)
    const stood = step(nearly(gifted(W, 'stubborn')), { do: 'guard' })
    expect([her(stood, W).hp, her(stood, W).had.stubborn, her(step(nearly(stood), { do: 'guard' }), W).hp]).toEqual([1, true, 0])
    expect(her(flourish('stubborn', undefined, undefined, { hp: 20, is: { tipsy: 2 } }), W)).toMatchObject({ is: {}, hp: her(plain, W).maxHp })
    const warm = turn({ ...prepare(order()), heroines: prepare(order()).heroines.map((h) => (h.id === M ? { ...h, hp: 50, is: { tipsy: 2 } } : { ...h, hp: 50 })) }, H)
    expect(her(step(warm, use('mend', M)), M).is).toEqual({})
    expect(events(step(step(warm, { do: 'flourish' }), use('mend', M)), 'heal')).toHaveLength(5)
    const low = (s: Fight) => ({ ...s, heroines: s.heroines.map((h) => (h.id === M ? { ...h, hp: 90 } : h)) })
    expect(took(low(gifted(W, 'mother-hen')), M)!.amount / took(low(plain), M)!.amount).toBeCloseTo(0.75, 1)
    expect(flourish('mother-hen').heroines.every((h) => h.cushion > 0)).toBe(true)
    const party = (s: Fight) => { const wild = turn({ ...s, heroines: s.heroines.map((h) => (h.id === S ? { ...h, gift: 'bad-influence' as const } : h)) }, S); return step(wild, { do: 'flourish' }) }
    expect([her(party(gifted(W, 'clean-living')), W).is, !!her(party(gifted(W, 'clean-living')), M).is.tipsy]).toEqual([{}, true])
    expect(party(flourish('clean-living')).heroines.every((h) => !h.is.tipsy)).toBe(true)
  })
  test('Gamblers', () => {
    expect(more(turn(gifted(W, 'all-in'), W, { focus: 5 }), turn(plain, W, { focus: 5 }), swing(W))).toBeCloseTo(1.4, 1)
    const all = flourish('all-in', undefined, undefined, { focus: 5 })
    expect([refusal(all, swing(W, 5)), refusal(step(all, { do: 'guard' }), swing(W, 5))]).toEqual([null, expect.anything()])
    const free = Array.from({ length: 200 }, (_, dice) => events(step({ ...turn(gifted(W, 'lucky-coin'), W), dice: dice * 7919 }, use('haymaker', 'hand-1')), 'act')[0]!.sp).filter((sp) => sp === 0).length
    expect(free).toBeGreaterThan(25); expect(free).toBeLessThan(80)
    const rolled = new Set(Array.from({ length: 60 }, (_, dice) => events(step({ ...turn(foes(gifted(W, 'lucky-coin'), { hp: 9e5, shield: 9 }), W), dice: dice * 7919 }, { do: 'flourish', target: 'hand-1' }), 'hit').length))
    expect([...rolled].sort()).toEqual([1, 2, 3, 4, 5, 6])
    expect(more(turn(gifted(W, 'bad-idea'), W, { hp: 50 }), turn(plain, W, { hp: 50 }), swing(W))).toBeCloseTo(1.33, 1)
    expect(her(flourish('bad-idea', undefined, undefined, { hp: 200, focus: 1 }), W)).toMatchObject({ hp: 100, focus: 4 })
    const crits = events(step(flourish('show-off', undefined, (s) => foes(s, { hp: 9e5, shield: 9 })), swing(W, 3)), 'hit').filter((e) => e.by === W).slice(0, 3)
    expect(crits.every((e) => e.crit)).toBe(true)
    const showing = step(flourish('show-off', undefined, (s) => foes(s, { hp: 9e5, shield: 9 })), swing(W, 3))
    expect(her(showing, W).ring).toBeGreaterThanOrEqual(75)
    const few = (s: Fight) => ({ ...s, heroines: s.heroines.map((h) => (h.id === W || h.id === S ? h : { ...h, hp: 0 })) })
    expect(more(turn(few(gifted(W, 'double-dare')), W), turn(few(plain), W), swing(W))).toBeCloseTo(1.2, 1)
    const dared = flourish('double-dare', undefined, (s) => foes(s, { intent: { move: 'swing', target: M, power: 0.1 } }))
    expect(dared.foes.every((f) => f.intent && 'target' in f.intent && f.intent.target === W)).toBe(true)
    const misses = Array.from({ length: 40 }, (_, dice) => { const s = step({ ...alone(dared, W, 0.1), dice: dice * 7919 }, swing(W)); return events(s, 'miss').length }).reduce((a, b) => a + b, 0)
    expect(misses).toBeGreaterThan(8); expect(misses).toBeLessThan(32)
  })
  test('Charmers', () => {
    let shy = 0
    for (let seed = 0; seed < 30; seed++) { const s = gifted(W, 'heartbreaker', { seed }); shy += events(s, 'trouble').filter((e) => e.is === 'smitten').length; for (const f of s.foes) if (f.fancies === W && f.intent && 'target' in f.intent) expect(f.intent.target).not.toBe(W) }
    expect(shy).toBeGreaterThan(5)
    expect(flourish('heartbreaker').foes.every((f) => f.is.flustered === 1)).toBe(true)
    const stole = step(turn(foes(gifted(W, 'light-fingers'), { shield: 1, weak: ['axe'] }), W), swing(W))
    expect(stole.found).toEqual([{ id: 'pocket', count: 1 }])
    const wore = flourish('light-fingers', 'hand-1', (s) => foes(s, { might: 3 }))
    expect([wore.foes[0]!.might, her(wore, W).might]).toEqual([0, 3])
    // With nothing to steal, she has her Might.
    const took = flourish('light-fingers', 'hand-1')
    expect([took.foes[0]!.might, her(took, W).might]).toEqual([-3, 3])
    const sung = step({ ...turn(gifted(W, 'muse'), W), turns: [W, S] }, { do: 'guard' }), quiet = step({ ...turn(plain, W), turns: [W, S] }, { do: 'guard' })
    expect(more(sung, quiet, swing(S))).toBeCloseTo(1.15, 1)
    expect(her(flourish('muse', M), M).ring).toBe(100)
    const aimed = (gift: GiftId) => { let n = 0; for (let seed = 0; seed < 60; seed++) n += gifted(W, gift, { seed }).foes.filter((f) => f.intent && 'target' in f.intent && f.intent.target === W).length; return n }
    expect(aimed('loud')).toBeGreaterThan(aimed('clean-living') * 1.3)
    expect(flourish('loud', undefined, (s) => ({ ...s, foes: s.foes.map((f, i) => ({ ...f, intent: { move: 'swing' as const, target: i ? M : W, power: 1 } })) })).foes.map((f) => f.might)).toEqual([-3, 0, 0])
    const longer = step(turn(gifted(W, 'bad-influence'), W), use('strip-the-plate', 'hand-1'))
    expect(longer.foes[0]!.is).toEqual({ unbuckled: 4 })
    expect([...flourish('bad-influence').foes, ...flourish('bad-influence').heroines].every((u) => u.is.tipsy)).toBe(true)
  })
})

describe('bonds in battle', () => {
  const bond = (id: string, tier: Parameters<typeof viewBond>[1]['tier'], bar = 100, ties: string[] = []) => viewBond(id, { tier, bar }, ties)
  const breakable = (bonds: QuestOrder['bonds']) => foes(prepare(order({ bonds })), { shield: 1, weak: ['axe'], hp: 9e5 })
  test('Got Your Back: she follows up a friend’s Break once a round, or steps in front of one who’s about to kneel', () => {
    const s = turn(breakable([bond(S, 'friend'), bond(H, 'friend')]), W), broke = step(s, swing(W))
    expect(events(broke, 'follows')).toEqual([{ kind: 'follows', id: S, whom: W }])
    expect(events(step(turn(broke, W), swing(W, 0, 'hand-2')), 'follows')).toEqual([])
    const frail = alone(turn({ ...s, heroines: s.heroines.map((h) => (h.id === M ? { ...h, hp: 5 } : h)) }, W), M), saved = step(frail, { do: 'guard' })
    expect(events(saved, 'covers')).toEqual([{ kind: 'covers', id: H, whom: M }])
    expect([her(saved, M).hp, events(saved, 'hurt')[0]!.id]).toEqual([5, H])
    expect(saved.moments).toContainEqual({ kind: 'stepped-in', by: H, whom: M })
    // An empty bar takes the perk, and nothing else.
    expect(events(step(turn(breakable([bond(S, 'friend', 0)]), W), swing(W)), 'follows')).toEqual([])
  })
  test('Shared Break: a friend goes next, with 1 more Focus, and somebody close if she can', () => {
    const s = { ...turn(breakable([bond(W, 'trusted', 100, [M])]), W), turns: [W, 'hand-2', S, M, U] }, sent = step(s, swing(W))
    expect(events(sent, 'sends')).toEqual([{ kind: 'sends', id: W, whom: M }])
    expect([actorOf(sent)!.id, events(sent, 'focus')[0]]).toMatchObject([M, { id: M, by: W }])
    const late = step({ ...s, turns: ['hand-2', M, W], turn: 2 }, swing(W))
    expect([late.round, late.turns[0]]).toEqual([s.round + 1, M])
  })
  test('Head Over Heels: 1 more Focus to start, and 10% better, or 5% at 75 and under', () => {
    const at = (bar: number) => turn(prepare(order({ bonds: [bond(W, 'dating', bar)] })), W), none = turn(prepare(order()), W)
    expect(more(at(100), none, swing(W))).toBeCloseTo(1.1, 1)
    expect([her(at(100), W).love, her(at(75), W).love, her(at(50), W).love]).toEqual([0.1, 0.05, 0])
    const start = (bonds: QuestOrder['bonds']) => { const s = prepare(order({ bonds, seed: 5 })); return s.heroines.find((h) => h.id === W)!.focus }
    expect(start([bond(W, 'dating')]) - start([])).toBe(1)
  })
  test('the Crowned Strike: once, for 3 Focus, three shields and both her kinds, whatever the foe’s weak to', () => {
    const s = turn(foes(prepare(order({ bonds: [bond(W, 'true-love')] }, 'yard.champion')), { shield: 3, weak: ['bow'] }), W), strike: Move = { do: 'strike', target: 'champion' }, after = step(s, strike)
    const hits = events(after, 'hit').filter((e) => e.by === W)
    expect(hits.map((e) => [e.with, e.weak, e.broken])).toEqual([['axe', true, true], ['fire', true, true]])
    expect([her(after, W).focus, refusal(turn(after, W), strike)]).toEqual([0, 'used'])
    expect(refusal(turn(s, W, { focus: 2 }), strike)).toBe('focus')
    expect(refusal(turn(prepare(order({ bonds: [bond(W, 'true-love', 75)] }, 'yard.champion')), W), strike)).toBe('not-hers')
    // It's worth it: more than the same Focus in her best skill.
    expect(dealt(s, strike)).toBeGreaterThan(dealt(s, { do: 'skill', skill: 'haymaker', target: 'champion', focus: 3 }) * 1.5)
    expect(BOND.strike.focus).toBe(3)
  })
  test('the party crown: once a road, every kind all five have', () => {
    const s = turn(foes(prepare(order({ partyCrown: true })), { hp: 9e5, shield: 9 }), W), after = step(s, { do: 'party-crown' })
    expect(new Set(events(after, 'hit').map((e) => e.with)).size).toBe(10)
    expect([refusal(turn(after, W), { do: 'party-crown' }), after.partyCrown]).toEqual(['used', false])
  })
  test('a fight takes 1 Vow, a hard one 2 and a boss 4, once, and trying again is free', () => {
    const bonds = [bond(W, 'friend', 60), bond(H, 'friend', 3)], over = (encounter: string, more = {}) => result({ ...prepare(order({ bonds, ...more }, encounter)), over: 'lost' })!.barSpent
    expect(over('yard.three')).toEqual({ [W]: 1, [H]: 1 })
    expect(over('cellar.eel')).toEqual({ [W]: 2, [H]: 2 })
    expect(over('yard.champion')).toEqual({ [W]: 4, [H]: 3 })
    const lost = { ...prepare(order({ bonds })), over: 'lost' as const }, next = again(lost)
    expect(result({ ...prepare(next), over: 'won' })!.barSpent).toEqual({ [W]: 0, [H]: 0 })
  })
})

describe('losing, and the telling', () => {
  test('trying again is the same fight as it began, on new dice', () => {
    const o = order({ vitals: { [W]: { hp: 200, sp: 9 } }, sashes: { [W]: 'healer' } }), next = again({ ...prepare(o), over: 'lost' })
    expect(next).toEqual({ ...o, seed: o.seed + 104729, paid: true })
    expect(prepare(next).foes.map((f) => [f.maxHp, f.weak])).toEqual(prepare(o).foes.map((f) => [f.maxHp, f.weak]))
    expect(again({ ...prepare({ party: [W], bonds: [], encounter: 'first.aldenmark', seed: 1 }), over: 'lost' }).encounter).toBe('first.aldenmark.again')
  })
  test('Kindly, foes do a third less', () => {
    const blow = (telling: QuestOrder['telling']) => events(step(alone(turn(prepare(order({ ...(telling && { telling }) })), S), W), swing(S)), 'hurt')[0]!.amount
    expect(blow('kindly') / blow(undefined)).toBeCloseTo(0.67, 1)
    // How she tells it: a twentieth harder (docs/rpg/definition.md, "Losing, and how hard it is").
    expect(blow('how-she-tells-it') / blow('as-it-happened')).toBeCloseTo(1.05, 1)
  })
  test('one level for everybody, and foes are sized to it', () => {
    const one = prepare(order()), fifty = prepare(order({ level: 50 }))
    for (const h of fifty.heroines) expect(h.maxHp).toBeGreaterThan(her(one, h.id).maxHp * 3)
    expect(rate('yard.three', BOTS.saver, 20, { level: 50 }).won).toBe(1)
    expect(statsOf({ way: 'mage', lean: 'sharp' }, 999)).toEqual(statsOf({ way: 'mage', lean: 'sharp' }, 50))
  })
})

describe('two hundred women, one sheet each', () => {
  test('a build is two stats up and one down', () => {
    for (const lean of LEANS) {
      const plain = statsAt('warrior', 1), hers = statsOf({ way: 'warrior', lean }), change = (Object.keys(plain) as (keyof typeof plain)[]).map((k) => Math.sign(hers[k] - plain[k]))
      expect([change.filter((c) => c > 0).length, change.filter((c) => c < 0).length], lean).toEqual([2, 1])
    }
  })
  test('a sheet is read from the pack, and a bad one says what’s wrong', () => {
    const { id, ...data } = sheetOf('dealt-1')
    expect(readSheet(id, data)).toEqual({ id, ...data })
    expect(sheetProblems({ ...data, way: 'bard', hat: 1 })).toEqual([`way is "bard": it's one of ${WAYS.join(', ')}`, 'hat isn\'t part of a sheet'])
    expect(sheetProblems(null)).toHaveLength(1)
    expect(() => readSheet(id, {})).toThrow(RangeError)
    // The order carries it, so the fight still replays from the order.
    const s = prepare(order({ party: ['her'], sheets: [{ id: 'her', ...data, way: 'healer', arm: 'bow' }] }))
    expect(s.heroines[0]).toMatchObject({ way: 'healer', arm: 'bow' })
  })
  test('five from five families cover all ten kinds, and a five that doesn’t is told', () => {
    expect(partyProblems(STAND_INS)).toEqual([])
    expect(partyProblems(STAND_INS.map((h) => ({ ...h, arm: 'axe', gift: 'loud' })))).toEqual(['Two of them have a Gift from the same family', "Between them they're missing sword, lance, bow, fist"])
  })
  test('200 dealt sheets use every Way, kind, Gift, Manner and build', () => {
    const all = Array.from({ length: 200 }, (_, i) => sheetOf(`soul-${i}`))
    for (const [field, values] of [['way', WAYS], ['arm', ARMS], ['art', ARTS], ['gift', GIFT_IDS], ['manner', MANNERS], ['lean', LEANS]] as const) expect(new Set(all.map((h) => h[field])).size, field).toBe(values.length)
  })
})

describe('the narrator', () => {
  const s = prepare(order())
  test('has one line for the biggest thing that happened', () => {
    const broke = step(turn(foes(s, { shield: 1, weak: ['axe'], hp: 9e5 }), W), swing(W))
    expect(cueOf(broke)).toEqual({ line: 'break', who: W, whom: 'hand-1' })
    expect(cueOf(step(turn(foes(s, { broken: 2, shield: 0, hp: 9e5 }), W), swing(W, 3)))).toEqual({ line: 'big-turn', who: W, whom: 'hand-1' })
    expect(cueOf({ events: [{ kind: 'kneel', id: M }, { kind: 'hurt', id: M, by: 'hand-1', amount: 9, hp: 0, guarded: false }] })).toEqual({ line: 'kneel', who: M })
    expect(cueOf({ events: [{ kind: 'turn', id: W, focus: 1 }] })).toBeNull()
  })
  test('and none at all once the Dimmed arrive, or at a crowning', () => {
    const events_ = [{ kind: 'kneel' as const, id: M }]
    expect([cueOf({ events: events_ }, { dimmed: true, crowning: false }), cueOf({ events: events_ }, { dimmed: false, crowning: true })]).toEqual([null, null])
  })
})

test('Auto never uses a Flourish, a Crowned Strike or the party crown without you', () => {
  const s = turn(prepare(order({ partyCrown: true, bonds: [viewBond(W, { tier: 'true-love', bar: 100 })] })), W)
  expect(['flourish', 'strike', 'party-crown']).not.toContain(advise(s)!.do)
  expect(['flourish', 'strike', 'party-crown', 'crown']).toContain(advise(s, { big: true })!.do)
  const all = play(order({ partyCrown: true }), BOTS.saver)
  expect(all.moves.some((m) => ['flourish', 'strike', 'party-crown'].includes(m.do))).toBe(false)
})
