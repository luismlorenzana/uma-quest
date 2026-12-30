// The screen's copy of a fight, played event by event, always ends where the rules did. So nothing the screen shows is ever its own.
import { viewBond } from '@luismlorenzana/uma-engine'
import { expect, test } from 'vitest'
import { follow, HABIT_IDS, movesOf, POWERS, prepare, SKILL_IDS, step, STAND_INS, type Fight, type Foe, type Heroine, type QuestOrder } from './index'

const FIGHTS = ['first.aldenmark', 'first.corvenna.again', 'road.two', 'road.five', 'cellar.shift+wet', 'cellar.eel+flooded', 'yard.three', 'yard.eight', 'yard.champion',
  'cellar.shift+rum', 'cellar.eel+rum-all', 'cellar.wade+hot-all', 'cellar.shift+dark', 'cellar.eel+dark-all', 'cellar.shift+drowsy', 'cellar.wade+drowsy-all',
  ...POWERS.map((p) => `road.${p}`), 'boss.bridge', 'boss.arclight.outer.lieutenant-1', 'boss.arclight.inner.lieutenant-1', 'boss.arclight.outer.herald-1',
  // Every road's bridge, changed by the cracks, and the other powers' Lieutenants.
  'boss.bridge+unarmed+late+known', 'boss.bridge.corvenna', 'boss.bridge.sunreach+late', 'boss.bridge.northmarch+known', 'boss.bridge.sylvane+unarmed',
  ...['nacre.outer', 'nacre.inner', 'cindervale.outer', 'cindervale.inner', 'far-meridian.outer', 'far-meridian.inner', 'virelai.outer', 'virelai.inner'].map((at) => `boss.${at}.lieutenant-1+known+owed`),
  // Ten side by side, with a second row that tags in and steps in.
  'ten.arclight', 'ten.virelai.outer.herald-2,virelai.outer.lieutenant-3,virelai.inner.lieutenant-2',
  // A castle defended, with its gate, and won back.
  'defend.aldenmark', 'defend.northmarch', 'winback.sylvane']

/** What's on a card, and over and under a foe. */
const card = (h: Heroine) => ({ id: h.id, hp: h.hp, focus: h.focus, guard: h.guard, dares: h.dares, might: h.might, ward: h.ward, haste: h.haste, soaked: h.hp > 0 && h.soaked, away: h.away, dared: h.dared, offer: h.offer, signed: h.signed, cushion: h.cushion })
const plate = (f: Foe) => ({ id: f.id, hp: f.hp, shield: f.shield, broken: f.broken > 0, weak: [...f.weak].sort(), known: [...f.known].sort(), locked: f.locked.map((c) => c.kind).sort(), hidden: f.hidden, raised: f.raised, eating: f.eating, soaked: f.soaked, might: f.might, ward: f.ward, haste: f.haste, guise: f.guise })
const shown = (f: Fight) => ({ round: f.round, light: f.light, crown: f.crown, over: f.over, gate: f.gate, song: f.song?.id ?? null, lunch: f.lunch, heroines: f.heroines.map(card), bench: f.bench.map(card), foes: f.foes.filter((x) => x.hp > 0).map(plate) })

test('played event by event, every kind of fight ends as the rules left it', () => {
  for (const [i, encounter] of FIGHTS.entries()) for (let go = 0; go < 14; go++) {
    const many = encounter.startsWith('first.') ? 1 : encounter === 'road.two' ? 2 : 5, party = (go % 2 ? STAND_INS.map((h) => h.id) : Array.from({ length: 5 }, (_, n) => `dealt-${i * 90 + go * 5 + n}`)).slice(0, many)
    const whole = go % 4 > 1
    const order: QuestOrder = {
      encounter, party, seed: i * 101 + go, bonds: whole ? party.map((id) => viewBond(id, { tier: 'true-love', bar: 100 })) : [], lunch: 2,
      // A ten-fight has its second row.
      ...(encounter.startsWith('ten.') && { partners: Object.fromEntries(party.map((id, n) => [id, `partner-${i}-${go}-${n}`])) }),
      ...(whole && { guest: true, invited: 2, partyCrown: true, learned: Object.fromEntries(party.map((id) => [id, SKILL_IDS])), habits: Object.fromEntries(party.map((id, n) => [id, [0, 1, 2].map((k) => HABIT_IDS[(go + n * 3 + k) % HABIT_IDS.length]!)])),
        vitals: Object.fromEntries(party.map((id) => [id, { hp: go % 3 ? 9999 : 90, sp: 9999, ring: 100 }])) }),
    }
    let s = prepare(order), dice = i * 31 + go + 1
    for (let n = 0; n < 120 && !s.over; n++) {
      const can = movesOf(s)
      dice = (Math.imul(dice, 1103515245) + 12345) & 0x7fffffff
      const kinds = [...new Set(can.map((m) => (m.do === 'skill' ? m.skill : m.do)))], kind = kinds[(dice >> 9) % kinds.length], some = can.filter((m) => (m.do === 'skill' ? m.skill : m.do) === kind), move = some[(dice >> 16) % some.length]!
      const after = step(s, move), screen = structuredClone(s)
      for (const e of after.events) follow(screen, e, after)
      expect(shown(screen), `${encounter}, seed ${order.seed}, move ${n}: ${JSON.stringify(move)} → ${after.events.map((e) => e.kind).join(' ')}`).toEqual(shown(after))
      s = after
    }
  }
})
