// The fight (docs/rpg/definition.md): a turn order you can see, shields that Break, and Focus each Heroine saves for one big
// turn, with the Crown's light to add to it. Pure and seeded: an order and a list of moves always make the same fight. A move the
// rules won't take returns the same state, untouched.
import { attacks, crownsAll, feeds, flourishes, gives, helps, shows, signs, strikes, uses } from './acts'
import { aims, breaks, finish, grabs, heals, hurt, rings, troubles } from './blows'
import type { Battle, BattleReport } from './contracts'
import { encounterOf, isActFour, type Opening } from './encounters'
import { pick, second, think } from './foes'
import { earnedHabits, WORN } from './habits'
import { chases, collects, hooks, locks, masks, turnsOver } from './hooks'
import { sheetOf, type Way } from './kinds'
import { hooksTaught } from './lessons'
import { actorOf, refusal } from './moves'
import { UPKEEP } from './upkeep'
import { ALLY, BENCH, BOND, CROWN, FOCUS, GUARD_SP, HIT, ORDER_DICE, RING, SECOND_TURN, statsOf, TELLING_CHANGE, TROUBLE, VOW_COST } from './numbers'
import { foeIn, heroineIn, roll, say, share, spread, teaches, up } from './run'
import { slotOf } from './powers'
import { FIRST_SKILLS, SKILLS, type SkillId } from './skills'
import { CHARMS, CHARMS_WORN } from './smith'
import type { Fight, Foe, Heroine, Intent, Move, QuestOrder, Trouble, UnitId, Vitals } from './types'

/** A deep copy. A fight is plain data, so this is all it takes. */
const copy = <T>(value: T): T => {
  if (Array.isArray(value)) return value.map(copy) as T
  return value && typeof value === 'object' ? (Object.fromEntries(Object.entries(value).map(([k, v]) => [k, copy(v)])) as T) : value
}

/** What she knows: her Way's first two, what she's learned of it, the same of her sash's, and your guest's name if she's the
 * one who invites people. */
export function knows(way: Way, sash: Way | null, learned: readonly SkillId[] = [], guest = false): SkillId[] {
  const ways = [way, ...(sash ? [sash] : [])]
  return [...new Set([...ways.flatMap((w) => FIRST_SKILLS[w]), ...learned.filter((id) => ways.includes(SKILLS[id]?.way)), ...(guest && ways.includes('summoner') ? ['call-a-friend' as const] : [])])]
}

export function prepare(order: QuestOrder, level = order.level ?? 1): Fight {
  const encounter = encounterOf(order), gifted = teaches({ order }, 'flourish')
  if (!order.party.length || new Set(order.party).size !== order.party.length) throw new RangeError('A fight needs different Heroines, and at least one')
  const crown = encounter.crownAt <= 1
  const partners = order.partners ?? {}, partnerOf = Object.fromEntries(Object.entries(partners).flatMap(([a, b]) => [[a, b], [b, a]])) as Record<string, string>
  if (Object.values(partners).some((b) => order.party.includes(b)) || new Set(Object.values(partners)).size !== Object.keys(partners).length) throw new RangeError('A partner is somebody else, in the second row')
  const build = (id: string): Heroine => {
    const sheet = sheetOf(id, order.sheets), stats = statsOf(sheet, level), sash = order.sashes?.[id] ?? null, is = order.vitals?.[id], bond = order.bonds.find((b) => b.heroine === id)
    const skills = knows(sheet.way, sash, order.learned?.[id], !!order.guest), habits = (order.habits?.[id] ?? []).filter((h, n, all) => earnedHabits(skills).includes(h) && all.indexOf(h) === n).slice(0, WORN)
    const gift = gifted ? sheet.gift : null, perks = bond?.perks ?? { friend: false, trusted: false, dating: false, trueLove: false }
    const charms = (order.charms?.[id] ?? []).filter((c, n, all) => Object.hasOwn(CHARMS, c) && all.indexOf(c) === n).slice(0, CHARMS_WORN)
    const early = (charms.includes('garter') ? 1 : 0) + (gift === 'packed-lunch' ? 1 : 0) + (perks.dating ? BOND.dating : 0) + (order.supper?.includes(id) ? UPKEEP.supper.focus : 0)
    return {
      ...sheet, ...stats, gift, arm: gift === 'borrowed-blade' ? order.arms?.[id] ?? sheet.arm : sheet.arm, maxHp: stats.hp, maxSp: stats.sp,
      // She starts a turn short, so her first turn's Focus brings her to the start.
      focus: crown ? FOCUS.start - FOCUS.perTurn + early : 0, spent: false, ready: false, guard: habits.includes('sleeps-in-her-armour'), skills, habits, charms, sash,
      might: 0, ward: 0, haste: gift === 'good-boots' ? 3 : 0, is: {}, fancies: null, soaked: false, dares: 0,
      perks: { ...perks }, love: perks.dating ? ((bond?.bar ?? 0) > BOND.love.above ? BOND.love.more : BOND.love.less) : 0,
      ring: Math.max(0, Math.min(100, is?.ring ?? 0)), cushion: 0, mends: 0, holds: 0, showing: 0, edge: null, riposte: false, heat: false, covers: false, dodges: false,
      extra: 0, blows: 0, grudge: null, last: null, next: charms.includes('lucky-spoon') ? { crits: 1 } : {}, had: {}, away: null, dared: null, offer: null, signed: null, own: null, partner: partnerOf[id] ?? null,
      ...(is && { hp: Math.max(1, Math.min(stats.hp, is.hp + Math.round((order.fed ?? 0) * stats.hp))), sp: Math.max(0, Math.min(stats.sp, is.sp)) }),
      // Hungry: everybody starts down (docs/upkeep.md).
      ...(order.hungry && { hp: Math.max(1, Math.min(stats.hp, is?.hp ?? stats.hp) - Math.round(order.hungry * stats.hp)) }),
    }
  }
  // The front row fights; the second row, when ten fight side by side, waits to be tagged in.
  const heroines = order.party.map(build), bench = order.party.flatMap((id) => (partners[id] ? [build(partners[id]!)] : []))
  const foes = encounter.foes(heroines, order)
  if (heroines.some((h) => h.charms.includes('wet-towel'))) foes[0]!.soaked = true
  const s: Fight = {
    order, guest: heroines.some((h) => h.habits.includes('knows-everybody')) && order.guest ? 1 : 0, allies: alliesOf(order), decoy: false, light: 0, out: 0, nobody: 0, clean: 0, inspired: false,
    partyCrown: !!order.partyCrown, spare: true, first: [], late: [], found: [], quarry: null, calm: 0, song: null, lunch: order.lunch ?? 0,
    dice: order.seed | 0, round: 0, turn: 0, turns: [], upcoming: [], heroines, bench, tagged: [], foes, crown, moves: [], events: [],
    // Supper for two at the last rest is something to talk about (docs/upkeep.md).
    moments: [
      ...(order.supper?.length === 2 ? [{ kind: 'shared-supper', by: order.supper[0]!, whom: order.supper[1]! }] : []),
      ...(order.forged?.length === 2 ? [{ kind: 'shared-forge', by: order.forged[0]!, whom: order.forged[1]! }] : []),
    ], over: null,
    gate: encounter.hold ? gateOf(foes, encounter.hold) : null,
  }
  if (heroines.some((h) => h.gift === 'sharp-eye')) for (const f of foes) shows(s, f, f.weak.slice(0, 1))
  // It's personal: whoever's thread leads here comes in half ready.
  for (const f of foes) { const her = f.thread === null ? undefined : heroineIn(s, f.thread); if (her) rings(s, her, RING.full / 2) }
  // A dark floor hides them from the start, and spores put whoever's in them to sleep: yours only for the first round.
  if (encounter.floor !== 'dry' && encounter.trick === 'dark') for (const f of foes) f.hidden = true
  if (encounter.floor !== 'dry' && encounter.trick === 'spores') {
    for (const f of foes) f.is.dozing = TROUBLE.rounds.dozing
    if (encounter.floor === 'everybody') for (const h of heroines) h.is.dozing = 1
  }
  // Nobody uses a hook before a hook's been taught (QR33).
  const hooked = hooksTaught(order.taught)
  if (hooked && foes.some((f) => f.power === 'tails')) masks(s, foes.filter((f) => f.power === 'tails'))
  // What the clerks had ready before you got here.
  // Nobody writes on herself: the Covenant's Queen is a clerk too, and writes hers on her bailiff (docs/foes.md, "The Queens").
  if (hooked) for (const f of foes) if (f.look === 'clerk' || f.look === 'notary') for (let i = 0; i < encounter.clauses; i++) locks(s, f, foes.find((x) => x.boss && x !== f) ?? foes.find((x) => x !== f))
  nextRound(s)
  return settle(s)
}

const speed = (u: Heroine | Foe): number => u.spd * share(u, 'haste') * ('habits' in u && u.habits.includes('light-on-her-feet') ? 7 / 6 : 1)
/** A boss is in it twice. While the slow go first, it's the other way up. */
function rollOrder(s: Fight): UnitId[] {
  const at = [...s.heroines, ...s.foes].flatMap((u) => [{ id: u.id, at: speed(u) + roll(s) * ORDER_DICE }, ...('boss' in u && u.boss ? [{ id: u.id, at: speed(u) * SECOND_TURN + roll(s) * ORDER_DICE }] : [])])
  const order = at.sort((a, b) => b.at - a.at).map((u) => u.id)
  return s.song?.id === 'slow-first' ? order.reverse() : order
}

/** A round's turns from its rolled order. Whoever's just back goes first, then whoever's been sent on, then whoever guarded, then by
 * Speed. In round one, whoever surprised the other. An Early Riser's up before any of them. A boss's second turn stays where it was
 * rolled. */
function ranked(s: Fight, rolled: readonly UnitId[], opening: Opening, back: (f: Foe) => boolean): UnitId[] {
  const rank = (id: UnitId) => {
    const foe = foeIn(s, id), her = heroineIn(s, id)
    if (s.round === 1 && (her?.gift === 'early-riser' || her?.charms.includes('odd-socks'))) return -1
    if (opening !== 'face') return (opening === 'behind') === !foe ? 0 : 4
    return foe && back(foe) ? 0 : s.first.includes(id) ? 1 : her?.guard ? 2 : s.late.includes(id) ? 4 : 3
  }
  return rolled.map((id, i) => ({ id, i, rank: rolled.indexOf(id) === i ? rank(id) : 3 })).sort((a, b) => a.rank - b.rank || a.i - b.i).map((x) => x.id)
}
/** The next round as the ribbon shows it: its rolled order, ranked as it will be from what's known now (docs/rpg/definition.md, "This
 * round and the next"): whoever comes back from a Break, whoever's been sent on, whoever's guarding, whoever's been sent to the back. */
export const nextTurns = (s: Fight): UnitId[] => ranked({ ...s, round: s.round + 1 }, s.upcoming, 'face', (f) => f.broken === 1 && f.hp > 0)
/** A round older: everything that lasts a while lasts one less. */
function ages(s: Fight): void {
  for (const u of [...s.heroines, ...s.foes]) {
    for (const k of ['might', 'ward', 'haste'] as const) u[k] -= Math.sign(u[k])
    for (const k of Object.keys(u.is) as Trouble[]) if (k !== 'flustered' && --u.is[k]! <= 0) { delete u.is[k]; if (k === 'smitten') u.fancies = null }
  }
  for (const h of s.heroines) {
    for (const k of ['dares', 'holds', 'showing'] as const) h[k] = Math.max(0, h[k] - 1)
    if (h.edge && --h.edge.rounds <= 0) h.edge = null
    delete h.had.back
    if (h.mends && up(h)) { h.mends--; heals(s, h, h, 0.12) }
  }
  s.nobody = Math.max(0, s.nobody - 1)
  s.clean = Math.max(0, s.clean - 1)
}

function nextRound(s: Fight): void {
  s.round++
  s.turn = 0
  say(s, { kind: 'round', round: s.round })
  if (s.round > 1) { ages(s); turnsOver(s); standsIn(s) }
  const rolled = s.upcoming.length ? s.upcoming : rollOrder(s), encounter = encounterOf(s.order)
  for (const f of s.foes) {
    f.back = false
    if (f.broken && --f.broken === 0 && up(f)) { f.shield = f.bare ? 1 : f.maxShield; f.back = true; say(s, { kind: 'back', id: f.id }) }
  }
  s.turns = ranked(s, rolled, s.round === 1 ? encounter.opening : 'face', (f) => f.back)
  s.first = []
  s.tagged = []
  if (s.round > 1) rests(s)
  s.late = []
  s.upcoming = rollOrder(s)
  if (!s.crown && s.round >= encounter.crownAt) {
    s.crown = true
    for (const h of s.heroines) h.focus = FOCUS.start - FOCUS.perTurn
    say(s, { kind: 'crown' })
  }
  // Whoever's standing in it is in it again: wet, tipsy, too hot for her armour, or lost in the dark.
  if (encounter.floor !== 'dry') {
    const inIt = [...s.foes, ...(encounter.floor === 'everybody' ? s.heroines : [])].filter(up)
    if (encounter.trick === 'water') {
      const wet = inIt.filter((u) => !u.soaked)
      for (const u of wet) u.soaked = true
      if (wet.length) say(s, { kind: 'soaked', ids: wet.map((u) => u.id), by: 'floor' })
    }
    if (encounter.trick === 'rum') for (const u of inIt) if (!u.is.tipsy) troubles(s, u, u, 'tipsy', 1)
    if (encounter.trick === 'heat') for (const u of inIt) if (!u.is.unbuckled) troubles(s, u, u, 'unbuckled', 1)
    // Down here they slip back into the dark every other round.
    if (encounter.trick === 'dark' && encounter.floor === 'everybody' && s.round % 2 === 1) for (const f of s.foes) if (up(f) && !f.hidden && !f.broken) { f.hidden = true; say(s, { kind: 'hides', id: f.id }) }
  }
  intends(s)
}

/** What each foe means to do, shown before she does it. */
function intends(s: Fight): void {
  const minds = (f: Foe) => up(f) && !f.broken && !f.eating
  if (s.foes.some((f) => f.leader)) chases(s, (f) => pick(s, f))
  for (const f of s.foes) {
    // Half of her's gone, so she tries something else.
    // Her question changes at half her health, or at three-quarters on the hardest telling (docs/rpg/definition.md, "Losing, and how hard it is").
    if (f.boss?.phase === 1 && up(f) && f.hp < f.maxHp * (s.order.telling === 'how-she-tells-it' ? TELLING_CHANGE : 0.5)) { f.boss.phase = 2; say(s, { kind: 'changes', id: f.id }) }
    const plan = f.planned
    f.planned = null
    // What she read ahead for, unless whoever it was for has gone: knelt, or tagged out to the second row.
    const meant = plan && 'target' in plan ? heroineIn(s, plan.target) : undefined
    f.intent = !minds(f) ? null : plan && !f.raised && !('target' in plan && !(meant && up(meant))) ? plan : think(s, f)
    f.then = f.boss && f.intent ? second(s, f) : null
    // The first to aim at a Heartbreaker thinks better of it.
    const her = f.intent && 'target' in f.intent ? heroineIn(s, f.intent.target) : undefined
    if (her?.gift === 'heartbreaker' && !her.had.heart) { her.had.heart = true; troubles(s, her, f, 'smitten', TROUBLE.rounds.smitten) }
    // The first to aim at whoever carries the love letter reads it first.
    if (her?.charms.includes('love-letter') && !her.had.letter) { her.had.letter = true; troubles(s, her, f, 'flustered', TROUBLE.rounds.flustered) }
  }
  if (s.crown && teaches(s, 'crown')) {
    if (s.out) s.out--
    else if (s.light < CROWN.holds) { s.light += CROWN.gathers; say(s, { kind: 'light', light: s.light }) }
    // The brighter it is, the more they want it.
    const free = s.foes.filter((f) => f.intent?.move === 'swing' && !s.heroines.some((h) => up(h) && h.dares))
    if (free.length && s.light >= CROWN.tempts && (s.light >= CROWN.holds || roll(s) < CROWN.tries)) free[Math.floor(roll(s) * free.length)]!.intent = { move: 'grab' }
  }
  if (s.round === 1 && s.heroines.some((h) => h.habits.includes('reads-ahead'))) {
    const later = { ...copy(s), round: 2 }
    for (const f of s.foes) if (f.intent && ['swing', 'shove'].includes(f.intent.move)) f.planned = think(later, foeIn(later, f.id)!)
  }
}

/** Ten side by side: her partner comes into the front row and takes the turn; she goes back to get her breath. Whoever meant a
 * blow for her means it for her partner now. */
function tags(s: Fight, her: Heroine): void {
  const i = s.heroines.indexOf(her), j = s.bench.findIndex((b) => b.id === her.partner), partner = s.bench[j]!
  s.heroines[i] = { ...partner, ready: false }
  s.bench[j] = { ...her, ready: false, guard: false }
  s.turns = s.turns.map((id, n) => (id === her.id && n >= s.turn ? partner.id : id))
  s.upcoming = s.upcoming.map((id) => (id === her.id ? partner.id : id))
  s.tagged.push(her.id, partner.id)
  const swap = (i: Intent | null): Intent | null => (i && 'target' in i && i.target === her.id ? { ...i, target: partner.id } : i)
  for (const f of s.foes) { f.intent = swap(f.intent); f.then = swap(f.then); if (f.aim === her.id) f.aim = partner.id }
  say(s, { kind: 'tag', id: her.id, partner: partner.id })
}
/** A castle defended: the gate, worth so many of its attackers' average blows. */
function gateOf(foes: readonly Foe[], hold: { rounds: number; gate: number }): NonNullable<Fight['gate']> {
  const hp = Math.round(hold.gate * (foes.reduce((n, f) => n + f.atk, 0) / Math.max(1, foes.length)))
  return { hp, maxHp: hp, guard: null, rounds: hold.rounds }
}
/** A blow on the gate: half of it, if somebody standing is guarding it. At nothing, the wall's lost. */
function rams(s: Fight, f: Foe, power: number): void {
  const gate = s.gate
  if (!gate) return
  const guarded = !!gate.guard && up(heroineIn(s, gate.guard) ?? { hp: 0 })
  const amount = Math.round(f.atk * power * spread(s) * (guarded ? HIT.guard : 1) * share(f, 'might') * (f.is.flustered ? TROUBLE.flustered : 1))
  gate.hp = Math.max(0, gate.hp - amount)
  say(s, { kind: 'rammed', by: f.id, amount, hp: gate.hp, guarded })
  if (!gate.hp) finish(s, false)
}
/** Whoever's kneeling in the front row, her partner steps in for, if she's standing. Somebody taken hasn't knelt: she stays where
 * she is until she's let go (docs/foes.md, "The Queens"). */
function standsIn(s: Fight): void {
  const swap = (her: Heroine, partner: Heroine) => {
    const i = s.heroines.indexOf(her), j = s.bench.indexOf(partner)
    s.heroines[i] = { ...partner, ready: false }
    s.bench[j] = { ...her, ready: false }
    s.upcoming = s.upcoming.map((id) => (id === her.id ? partner.id : id))
    say(s, { kind: 'tag', id: her.id, partner: partner.id })
  }
  const partnerOf = (her: Heroine) => s.bench.find((b) => b.id === her.partner && up(b))
  for (const her of [...s.heroines]) { const partner = partnerOf(her); if (her.hp <= 0 && partner) swap(her, partner) }
  // Nobody left in the front row who can act: whoever's held makes way for her partner too, and is still held from the second row.
  if (!s.heroines.some(up)) for (const her of [...s.heroines]) { const partner = partnerOf(her); if (her.away && partner) swap(her, partner) }
}
/** The second row gets a little back each round. */
function rests(s: Fight): void {
  for (const b of s.bench) {
    if (!up(b)) continue
    b.hp = Math.min(b.maxHp, b.hp + Math.round(b.maxHp * BENCH.hp))
    b.sp = Math.min(b.maxSp, b.sp + Math.round(b.maxSp * BENCH.sp))
    say(s, { kind: 'rests', id: b.id, hp: b.hp, sp: b.sp })
  }
}

/** Plays foes' turns until a Heroine must choose or it's over. */
function settle(s: Fight): Fight {
  while (!s.over) {
    if (s.turn >= s.turns.length) { ends(s); if (!s.over) nextRound(s); continue }
    // The whole front row's down, and the second row's still standing: the round's over, and they step in.
    if (!s.heroines.some(up)) { s.turn = s.turns.length; continue }
    const id = s.turns[s.turn]!, her = heroineIn(s, id)
    if (her) {
      if (!up(her)) { s.turn++; continue }
      if (!her.ready) {
        Object.assign(her, { guard: false, riposte: false, covers: false, dodges: false })
        if (s.gate?.guard === id) s.gate.guard = null
        if (her.is.dozing) { say(s, { kind: 'skip', id, why: 'dozing' }); s.turn++; continue }
        her.ready = true
        if (s.crown && !her.spent) her.focus = Math.min(FOCUS.max, her.focus + FOCUS.perTurn)
        her.spent = false
        say(s, { kind: 'turn', id, focus: her.focus })
      }
      return s
    }
    const foe = foeIn(s, id)!
    if (up(foe)) foeTurn(s, foe)
    if (!s.foes.some(up)) finish(s, true)
    s.turn++
  }
  return s
}
/** Act IV's allies (docs/foes.md, "Allies"): two at most, each one of the ninety, and only in an Act IV fight. */
export function alliesOf(order: Pick<QuestOrder, 'allies' | 'encounter'>): string[] {
  if (!isActFour(order.encounter)) return []
  return [...new Set(order.allies ?? [])].filter((slot) => slotOf(slot)).slice(0, ALLY.most)
}
/** An ally helps at the end of a round: one blow at whoever's at their head, the boss or the toughest standing, and the first point
 * off her shield while it's whole. She starts a Break, and never lands the last blow: those are yours. */
function allyHelps(s: Fight, slot: string): void {
  const standing = s.foes.filter((f) => up(f) && !f.broken && !f.hidden && !f.fake)
  const foe = standing.find((f) => f.boss) ?? [...standing].sort((a, b) => b.hp - a.hp)[0]
  if (!foe) return
  const amount = Math.max(0, Math.min(foe.hp - 1, Math.round(HIT.ally * spread(s))))
  foe.hp -= amount
  if (foe.shield > 1 && foe.shield === foe.maxShield) foe.shield--
  say(s, { kind: 'ally', slot, id: foe.id, amount, hp: foe.hp, shield: foe.shield })
}
/** The end of a round: your guest, any allies, and whoever brought plasters and snacks. */
function ends(s: Fight): void {
  if (s.guest) { s.guest--; helps(s) }
  for (const slot of s.allies) allyHelps(s, slot)
  collects(s)
  const standing = s.heroines.filter(up)
  for (const h of standing) {
    if (h.habits.includes('brings-snacks')) for (const x of standing) x.sp = Math.min(x.maxSp, x.sp + 3)
    const worst = [...standing].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]!
    if (h.habits.includes('carries-plasters') && worst.hp < worst.maxHp) heals(s, h, worst, 0.05)
  }
  // A castle defended: still standing when the last round ends, and it's held.
  if (s.gate && s.gate.hp > 0 && s.round >= s.gate.rounds && !s.over) finish(s, true)
}

/** Everything else is a big move, or a hook. */
const PLAIN: readonly NonNullable<Foe['intent']>['move'][] = ['swing', 'shove', 'tend', 'ram']
function foeTurn(s: Fight, f: Foe): void {
  const skips = (why: 'broken' | 'eating' | 'dozing' | 'flustered' | 'smitten') => say(s, { kind: 'skip', id: f.id, why })
  if (f.broken) return skips('broken')
  if (f.eating) { f.eating--; return skips('eating') }
  if (f.is.dozing) return skips('dozing')
  const { flustered } = f.is
  // Flustered, a foe can't start a big move or land one. It waits for her next turn, and a plain blow is half of itself.
  if (flustered && f.intent && !PLAIN.includes(f.intent.move)) skips('flustered')
  else if (f.intent && 'target' in f.intent && f.intent.target === f.fancies) skips('smitten')
  else foeActs(s, f)
  if (flustered && f.is.flustered) { f.is.flustered--; if (!f.is.flustered) delete f.is.flustered }
  if (f.then) { f.intent = f.then; f.then = null }
}
function foeActs(s: Fight, f: Foe): void {
  const intent = f.intent
  if (!intent) return
  // Tipsy, she'll swing at anybody.
  if (f.is.tipsy && 'power' in intent && 'target' in intent) { const any = s.heroines.filter(up); aims(s, f, undefined, any[Math.floor(roll(s) * any.length)]!.id) }
  const now = f.intent!
  say(s, { kind: 'move', id: f.id, intent: now })
  if (hooks(s, f, now)) return
  switch (now.move) {
    case 'lift': f.raised = now.rounds; return
    case 'hold': f.raised--; return
    case 'fish': case 'raise': f.raised = 1; return
    case 'heave': f.raised = 1; f.aim = now.target; return
    case 'grab': return grabs(s, f)
    case 'hammer':
      f.raised = 0
      // Somebody may have gone down already, in front of a friend.
      for (const her of s.heroines) if (up(her) && !s.over) hurt(s, f, her, { power: now.power, everyone: true })
      return
    case 'eel': {
      f.raised = 0
      // Whatever the floor has, the boss uses it on whoever's in it: the eel on anybody wet, and the same in every dungeon. In the dark,
      // being in it is being hidden (docs/road.md, "The dungeon").
      const { trick } = encounterOf(s.order), inIt = (u: Heroine | Foe) => (trick === 'water' ? u.soaked : trick === 'rum' ? !!u.is.tipsy : trick === 'heat' ? !!u.is.unbuckled : trick === 'spores' ? !!u.is.dozing : 'hidden' in u && u.hidden)
      for (const her of s.heroines) if (up(her) && !s.over) { const wet = inIt(her); hurt(s, f, her, { power: now.power * (wet ? 1 : HIT.dry), art: true, everyone: true }); her.soaked = false }
      // It isn't on anybody's side.
      for (const mate of s.foes) if (mate !== f && up(mate) && inIt(mate) && !mate.broken) { mate.soaked = false; mate.shield--; say(s, { kind: 'zapped', id: mate.id, shield: mate.shield }); if (!mate.shield) breaks(s, mate, f.id) }
      return
    }
    case 'ram': return rams(s, f, now.power)
    case 'trough': case 'barrel': f.raised = 0; f.aim = null
  }
  if (!('target' in now) || !('share' in now || 'power' in now)) return
  const her = heroineIn(s, now.target)
  if (her && up(her)) hurt(s, f, her, 'share' in now ? { share: now.share } : { power: now.power })
}

/** Moves that cost nobody's turn. */
const free = (move: Move): boolean => ['crown', 'flourish', 'sign', 'lunch'].includes(move.do) || (move.do === 'skill' && !!SKILLS[move.skill].free)

export function step(state: Fight, move: Move): Fight {
  if (refusal(state, move)) return state
  const s: Fight = copy(state)
  s.events = []
  s.moves.push(copy(move))
  const her = actorOf(s)!
  if (move.do === 'tag') { tags(s, her); return settle(s) }
  switch (move.do) {
    case 'attack': attacks(s, her, move); break
    case 'skill': uses(s, her, move); break
    case 'guard':
      if (move.gate && s.gate) { s.gate.guard = her.id; say(s, { kind: 'guards-gate', id: her.id }) }
      her.guard = true
      her.sp = Math.min(her.maxSp, her.sp + Math.round(her.maxSp * GUARD_SP))
      delete her.next.purse
      say(s, { kind: 'act', id: her.id, do: 'guard', focus: 0 })
      break
    case 'crown': gives(s, heroineIn(s, move.to)!); break
    case 'flourish': flourishes(s, her, move.target); break
    case 'strike': strikes(s, her, move.target); break
    case 'party-crown': crownsAll(s, her); break
    case 'sign': signs(s, her); break
    case 'lunch': feeds(s)
  }
  if (!s.foes.some(up)) finish(s, true)
  if (free(move)) return s
  s.inspired = her.gift === 'muse'
  delete her.is.flustered
  // She's had her chance to sign.
  her.offer = null
  // Two turns in one: she isn't done.
  if (her.extra && !s.over) { her.extra--; say(s, { kind: 'again', id: her.id, left: her.extra }); return s }
  her.ready = false
  s.turn++
  return settle(s)
}

export function result(s: Fight): BattleReport | null {
  if (!s.over) return null
  const cost = s.order.paid ? 0 : VOW_COST[encounterOf(s.order).weight]
  const barSpent = Object.fromEntries(s.order.bonds.filter((b) => s.order.party.includes(b.heroine)).map((b) => [b.heroine, Math.min(cost, b.bar)]))
  const freed = s.over === 'won' ? s.foes.flatMap((f) => (f.slot ? [f.slot] : [])) : []
  return { encounter: s.order.encounter, won: s.over === 'won', fought: [...s.order.party, ...Object.values(s.order.partners ?? {})], barSpent, moments: s.moments, ...(s.found.length && s.over === 'won' && { found: s.found }), ...(freed.length && { freed }) }
}
/** The same fight again, as it began, on new dice. The Crown's there from the start of her first one, and it's already paid for. */
export function again(s: Fight): QuestOrder {
  const [id, ...tags] = s.order.encounter.split('+'), first = id!.startsWith('first.') && !id!.endsWith('.again')
  return { ...s.order, encounter: [first ? `${id}.again` : id, ...tags].join('+'), seed: (s.order.seed + 104729) | 0, paid: true }
}

/** Quest's battle, in the shape the three games share. */
export const questBattle: Battle<Fight, Move> = { prepare: (order) => prepare(order), step, result }
/** How everybody is when it's over. Whoever knelt gets up again, a bit bruised. */
export const vitalsAfter = (s: Fight): Record<string, Vitals> => Object.fromEntries([...s.heroines, ...s.bench].map((h) => [h.id, { hp: Math.max(h.hp, Math.round(h.maxHp * 0.2)), sp: h.sp, ...(h.ring && { ring: h.ring }) }]))
/** The same order and moves, played again. */
export const replay = (order: QuestOrder, moves: readonly Move[]): Fight => moves.reduce(step, prepare(order))
