// Uma Design's numbers for Quest (uma-platform's docs/platform-app/README.md, "Uma Design"): every chart the design page draws
// for this game, computed here from the real rules and the bots, never typed by hand. `pnpm design:export` writes it as JSON to
// .cache/design/design.json, which uma-platform's tools/design/sync.mjs reads. Numbers and the rules' own words only: no story
// text and no names. Each chart names the spec page its numbers come from. Like bots.ts, it isn't part of the game.
import { BOTS, rate } from './bots'
import { catchUp, LEARNING } from './growth'
import { earnedHabits } from './habits'
import { WAYS, STAND_INS, sheetOf, type Way } from './kinds'
import { FIRST_SKILLS, skillsOf } from './skills'
import { LEVELS, statsAt, VOW_COST, type Stats } from './numbers'
import { adviseFocus, adviseSiege, POSTS, SIEGE, siegeStep, startSiege, wavesOf, type PostId, type Siege } from './siege'
import { POWERS, SLOTS, type Power } from './powers'
import type { Breach } from './trip'
import { QUEST_STORES } from './kingdom'
import { simulateYear } from './stores-sim'
import { GATHER, UPKEEP } from './upkeep'
import { QUEST_BAR } from './vow'
import { DEFAULT_TUNING, type StoresConfig } from '@luismlorenzana/uma-life'

export type Pillar = 'bonds' | 'place' | 'fight' | 'bigger'
export interface Chart {
  /** Stable across exports, so the page can set the three games' charts of one id side by side. */
  id: string
  pillar: Pillar
  title: string
  kind: 'bar' | 'line'
  /** The page in this repo the numbers come from, and the part of it. */
  spec: { path: string; label: string }
  x: { label: string; values: (string | number)[] }
  y: { label: string; unit?: string }
  series: { id: string; label: string; values: (number | null)[] }[]
  /** Each series in its own small chart, on its own scale (for series measured in different things). */
  facet?: boolean
  note?: string
}
export interface DesignExport {
  schema: 1
  game: 'quest'
  builtAt: string
  charts: Chart[]
  /** Life's tuning as this game plays it: what it passes to `tuneLife` over the shared table (Quest's own Vow pace, #174). */
  life: { tuning: { bar: Readonly<Record<string, number>> }; spec: { path: string; label: string } }
  /** The kingdom's stores: the shared engine's config, Quest's upkeep and gathering numbers (#175, #176). */
  stores: { config: StoresConfig; upkeep: typeof UPKEEP; gather: typeof GATHER; spec: { path: string; label: string } }
}

const SPEC = 'docs/rpg/definition.md'
const round = (n: number, places = 1) => Math.round(n * 10 ** places) / 10 ** places
const WAY_WORD: Record<Way, string> = { warrior: 'Warrior', spellblade: 'Spellblade', mage: 'Mage', summoner: 'Summoner', healer: 'Healer' }
const STAT_WORD: Record<keyof Stats, string> = { hp: 'HP', sp: 'SP', atk: 'Attack', mag: 'Magic', def: 'Defence', res: 'Resistance', spd: 'Speed' }
const POST_WORD: Record<PostId, string> = { gate: 'The gate', west: 'The west wall', east: 'The east wall', yard: 'The yard', throne: 'The throne' }

/** The fight: each Way's body at level 1, and how often each kind of player wins a road fight. */
function fight(runs: number): Chart[] {
  const base = WAYS.map((w) => statsAt(w, 1))
  const bots = [['Attacks every turn', BOTS.masher], ['Spends as it comes', BOTS.spender], ['Saves for the Break', BOTS.saver], ['Saves, with big moves', BOTS.player]] as const
  const rates = bots.map(([, bot]) => rate('road.five', bot, runs))
  return [
    { id: 'fight.ways', pillar: 'fight', title: 'Each Way at level 1', kind: 'bar', spec: { path: SPEC, label: 'The five Ways' }, facet: true,
      x: { label: 'Way', values: WAYS.map((w) => WAY_WORD[w]) }, y: { label: 'Points' },
      series: (Object.keys(STAT_WORD) as (keyof Stats)[]).map((k) => ({ id: k, label: STAT_WORD[k], values: base.map((s) => s[k]) })) },
    { id: 'fight.winrate', pillar: 'fight', title: 'How often a road fight of five is won, by how it’s played', kind: 'bar', spec: { path: SPEC, label: 'Does saving pay?' }, facet: true,
      x: { label: 'How it plays', values: bots.map(([word]) => word) }, y: { label: 'Fights won', unit: '%' },
      series: [{ id: 'won', label: 'Won', values: rates.map((r) => round(r.won * 100)) }, { id: 'rounds', label: 'Rounds to win', values: rates.map((r) => (r.won ? round(r.rounds) : null)) }],
      note: `${runs} seeded fights each, played with the real rules by the balance tests' bots.` },
    queens(runs),
  ]
}
/** Act IV: each Queen against her kingdom's ten, played well, alone and with two allies called on (docs/foes.md, "The Queens"). */
function queens(runs: number): Chart {
  const five = STAND_INS.map((h) => h.id), sisters = five.map((_, i) => `sister-${i + 1}`), all = [...five, ...sisters]
  const learned = Object.fromEntries(all.map((id) => [id, skillsOf(sheetOf(id).way).slice(2, 5)]))
  const habits = Object.fromEntries(all.map((id) => [id, earnedHabits([...FIRST_SKILLS[sheetOf(id).way], ...learned[id]!])]))
  const ten = { partners: Object.fromEntries(five.map((id, i) => [id, sisters[i]!])), learned, habits }, allies = ['arclight.outer.lieutenant-1', 'nacre.outer.lieutenant-1']
  const queens = SLOTS.filter((s) => s.rank === 'queen')
  return { id: 'fight.queens', pillar: 'fight', title: 'How often ten that play well beat each Queen', kind: 'bar', spec: { path: 'docs/foes.md', label: 'The Queens' },
    x: { label: 'Queen', values: queens.map((q) => POWER_WORD[q.power]) }, y: { label: 'Fights won', unit: '%' },
    series: [
      { id: 'alone', label: 'Ten alone', values: queens.map((q) => round(rate(`boss.${q.id}`, BOTS.player, runs, ten).won * 100)) },
      { id: 'allies', label: 'With two allies', values: queens.map((q) => round(rate(`boss.${q.id}`, BOTS.player, runs, { ...ten, allies }).won * 100)) },
    ],
    note: `${runs} seeded fights each, with what a five knows by the end of its first road, the sister five in the second row.` }
}

/** Growing: HP by the Crown's level, what each skill costs to learn, and how much a fight teaches against the road's rank. */
function growth(): Chart[] {
  const levels = Array.from({ length: LEVELS }, (_, i) => i + 1)
  const gaps = Array.from({ length: 25 }, (_, i) => i - 12)
  return [
    { id: 'growth.hp', pillar: 'fight', title: 'HP as the Crown’s level grows, by Way', kind: 'line', spec: { path: SPEC, label: 'Growing, spending and resting' },
      x: { label: 'The Crown’s level', values: levels }, y: { label: 'HP' },
      series: WAYS.map((w) => ({ id: w, label: WAY_WORD[w], values: levels.map((l) => statsAt(w, l).hp) })) },
    { id: 'growth.learning', pillar: 'fight', title: 'Skill points for each skill she learns', kind: 'bar', spec: { path: SPEC, label: 'Growing, spending and resting' },
      x: { label: 'Her skill', values: LEARNING.map((_, i) => `${i + 1}`) }, y: { label: 'Skill points' },
      series: [{ id: 'points', label: 'Skill points', values: [...LEARNING] }], note: 'The first two come with her Way.' },
    { id: 'growth.catchup', pillar: 'fight', title: 'How much a fight teaches the Crown, by the road’s rank against its level', kind: 'line', spec: { path: SPEC, label: 'Growing, spending and resting' },
      x: { label: 'Road rank minus the Crown’s level', values: gaps }, y: { label: 'Share of the points', unit: '×' },
      series: [{ id: 'teach', label: 'Teaches', values: gaps.map((g) => round(catchUp(20 + g, 20), 3)) }] },
  ]
}

/** Bonds, from the fight's side: what a fight costs in Vow. What fills it is Life's, and uma-platform draws that. */
function bonds(): Chart[] {
  return [
    { id: 'bonds.spend', pillar: 'bonds', title: 'What a fight costs in Vow', kind: 'bar', spec: { path: SPEC, label: 'Bonds in battle' },
      x: { label: 'The fight', values: ['A fight', 'A hard fight', 'A boss'] }, y: { label: 'Vow' },
      series: [{ id: 'vow', label: 'Vow', values: [VOW_COST.fight, VOW_COST.hard, VOW_COST.boss] }] },
    { id: 'bonds.refill', pillar: 'bonds', title: 'What time together gives her Vow, Quest’s own against the shared table', kind: 'bar', spec: { path: 'docs/life.md', label: 'Vow, on Quest’s own pace' },
      x: { label: 'Together', values: REFILL.map(([, word]) => word) }, y: { label: 'Vow' },
      series: [
        { id: 'quest', label: 'Quest', values: REFILL.map(([k]) => QUEST_BAR[k]) },
        { id: 'shared', label: 'The shared table', values: REFILL.map(([k]) => DEFAULT_TUNING.bar[k]) },
      ], note: 'A night together fills it in every game. The rest day’s tourney is an outing with whoever rides it.' },
  ]
}

const REFILL = [['talk', 'A talk'], ['hand', 'Her hand'], ['eat', 'A meal'], ['outing', 'An outing'], ['supper', 'Supper'], ['out', 'An evening out'], ['festival', 'A festival'], ['birthday', 'Her birthday'], ['notTonight', '“Not tonight”']] as const satisfies readonly (readonly [keyof typeof QUEST_BAR, string])[]

type Player = (s: Siege) => Partial<Record<PostId, number>>
const PLAYERS: readonly (readonly [string, Player])[] = [
  ['Where the most gets through', (s) => adviseFocus(s)], ['No Focus at all', () => ({})], ['All of it on the gate', () => ({ gate: SIEGE.focus })],
  ['A point here and there', (s) => Object.fromEntries(POSTS.slice((s.round - 1) % 3, ((s.round - 1) % 3) + SIEGE.focus).map((p) => [p, 1]))],
]
function besiege(s: Siege, player: Player): Siege {
  for (let n = 0; !s.over && n <= 20; n++) {
    for (const [post, f] of Object.entries(player(s))) s = siegeStep(s, { do: 'focus', post: post as PostId, n: f ?? 0 })
    s = siegeStep(s, { do: 'hold' })
  }
  return s
}
/** The bigger mode: what comes at each post round by round, and how often the walls hold by how the Focus is spent. */
function siege(runs: number): Chart[] {
  const five = STAND_INS.map((s) => s.id)
  const waves = wavesOf(startSiege(five, 11, []))
  const held = PLAYERS.map(([, player]) => Array.from({ length: runs }, (_, i) => besiege(startSiege(five, i * 7919 + 3, []), player)).filter((s) => s.over === 'held').length / runs)
  return [
    { id: 'bigger.waves', pillar: 'bigger', title: 'What comes at each post, round by round', kind: 'line', spec: { path: 'docs/siege.md', label: 'The siege' },
      x: { label: 'Round', values: waves.map((_, i) => i + 1) }, y: { label: 'Attackers' },
      series: POSTS.map((p) => ({ id: p, label: POST_WORD[p], values: waves.map((w) => w[p]) })), note: 'One seeded siege with no cracks.' },
    { id: 'bigger.held', pillar: 'bigger', title: 'How often the walls hold, by where the Crown’s Focus goes', kind: 'bar', spec: { path: 'docs/siege.md', label: 'The siege' },
      x: { label: 'Where the Focus goes', values: PLAYERS.map(([word]) => word) }, y: { label: 'Sieges held', unit: '%' },
      series: [{ id: 'held', label: 'Held', values: held.map((h) => round(h * 100)) }], note: `${runs} seeded sieges each, no cracks and no guests.` },
    { id: 'bigger.powers', pillar: 'bigger', title: 'How often a careful player holds each power’s siege', kind: 'bar', spec: { path: 'docs/siege.md', label: 'The power at the walls' },
      x: { label: 'The castle’s power', values: POWERS.map((p) => POWER_WORD[p]) }, y: { label: 'Held', unit: '%' },
      series: [
        { id: 'none', label: 'No cracks', values: POWERS.map((p) => round(heldBy(p, [], runs) * 100)) },
        { id: 'two', label: 'Two cracks', values: POWERS.map((p) => round(heldBy(p, ['throne', 'gate'], runs) * 100)) },
      ], note: `${runs} seeded sieges each, the careful player making the five's wall moves, nobody's bonds lit.` },
  ]
}

const POWER_WORD: Record<Power, string> = { horde: 'The Horde', covenant: 'The Covenant', dominion: 'The Dominion', tails: 'The Tails', ember: 'The Ember Throne', velvet: 'The Velvet Houses', umbral: 'The Umbral Court', rime: 'The Rime Court', fang: 'The Fang Thrones', thorn: 'The Thorn Court' }
/** How often the careful player holds a power's siege. */
function heldBy(power: Power, cracks: readonly Breach[], runs: number): number {
  let held = 0
  for (let i = 0; i < runs; i++) {
    let s = startSiege(STAND_INS.map((h) => h.id), i * 7919 + 3, cracks, { power })
    for (let n = 0; n < 20 && !s.over; n++) for (const c of adviseSiege(s)) s = siegeStep(s, c)
    if (s.over === 'held') held++
  }
  return held / runs
}

/** The place you run: the kingdom's stores over a year, a road a week, from the stores engine's own days. */
function place(): Chart[] {
  const year = simulateYear(1), weeks = year.byWeek.map((_, i) => i + 1)
  return [
    { id: 'place.stores', pillar: 'place', title: 'The kingdom’s stores over a year, with a road a week', kind: 'line', spec: { path: 'docs/upkeep.md', label: 'Gathering' },
      x: { label: 'Week', values: weeks }, y: { label: 'In store' },
      series: [{ id: 'rations', label: 'Rations', values: year.byWeek.map((w) => w.rations) }, { id: 'materials', label: 'Materials', values: year.byWeek.map((w) => w.materials) }],
      note: `A castle crowned a week, gathering weekly, materials over a reserve to the forge (${year.forged} grades). Hungry ${year.hungry} times, short at the walls ${year.short}.` },
  ]
}

/** Everything the design page reads for Quest. `runs` keeps the test quick; the export plays more. */
export function designExport({ runs = 200, builtAt = new Date().toISOString() } = {}): DesignExport {
  return {
    schema: 1, game: 'quest', builtAt,
    charts: [...fight(runs), ...growth(), ...bonds(), ...siege(runs), ...place()],
    life: { tuning: { bar: QUEST_BAR }, spec: { path: 'docs/life.md', label: 'Vow, on Quest’s own pace' } },
    stores: { config: QUEST_STORES, upkeep: UPKEEP, gather: GATHER, spec: { path: 'docs/upkeep.md', label: 'The kingdom’s stores' } },
  }
}
