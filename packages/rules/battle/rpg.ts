// The fight in the save: Quest's slice of it. A fight is an order and its moves, so leaving halfway and coming back tomorrow opens
// the same turn, on the same dice. However many tries it takes, the rest of the game hears of it once, when it's done.
import { battleOrder, refuse, type Module } from '@luismlorenzana/uma-engine'
import { again, alliesOf, replay, result, step, vitalsAfter } from './battle'
import { foeSheetOf, foeSheetProblems, type FoeSheet } from './powers'
import { chapterEncounter, kingdomOfSlot } from './story'
import type { BattleReport, HeroineId, Moment } from './contracts'
import { encounterOf, type Opening } from './encounters'
import { catchUp, grown, lessonPrice, PAY, rankOf, wearRefusal } from './growth'
import type { HabitId } from './habits'
import { dealtForFive, type Sheet, type Way } from './kinds'
import { furthest, type Lesson } from './lessons'
import { SKILLS, type SkillId } from './skills'
import { ARMOURY, CHARMS, charmRefusal, gradeOf, gradePrice, GRADES, HOME, teacherPrice, type Armoury, type Forge } from './smith'
import { smithPrice, type Town } from './town'
import { LAW } from './laws'
import { answered, CHARM_FOR, envoyOf, kept, weekOf, type Courts } from './courts'
import { bring, GATHER, haveOf, isWorn, rest as restOrder, UPKEEP, use, wallsLedger, type KingdomEvent } from './kingdom'
import type { StoresState } from '@luismlorenzana/uma-life'
import { lawsInForce } from './realm'
import { kingdomOf, type Kingdom } from './roads'
import { refusal } from './moves'
import { TELLINGS, VOW_COST, type Telling } from './numbers'
import type { CellarFight } from './cellar'
import type { RoadFight } from './road'
import { campOf, defendWord, isCellarFight, isFree, freeId, isRoadFight, kingdomOfTrip, siegeWord, startTrip, tripFightOf, tripOrder, tripRefusal, tripStep, tripWord, wavesThrough, type Trip, type TripCommand, type TripFight } from './trip'
import type { Charm, Fight, Move, QuestOrder } from './types'

export interface Running {
  /** What opened it: the story's own word for it, or the road's. The report goes back under this name. */
  word: string
  order: QuestOrder
  moves: readonly Move[]
  losses: number
  /** What the first try took from each bar, and what's come of every try so far. */
  spent: Readonly<Record<HeroineId, number>> | null
  moments: readonly Moment[]
}
export interface RpgState {
  /** Distinct victory receipts for the shared record. Earlier saves have no ledger. */
  won?: readonly string[]
  /** The Crown's level, which is everybody's. */
  level: number
  fight: Running | null
  /** What the storyteller has explained: each new idea holds the screen once, and never again. */
  taught: readonly string[]
  /** Fights at twice the speed. */
  quick: boolean
  /** Each five's road, by its id (docs/road.md). It keeps its own time, so nothing in it says what day it is. Earlier saves have
   * none. */
  trips?: Readonly<Record<string, Trip>>
  /** A crowned castle's road walked again by any five who've joined (docs/road.md, "Free roads"): one at a time, kept apart from the
   * trips so the realm and the record never count it. */
  free?: Trip | null
  /** Free walks set out so far, which keys each one's fights. */
  walks?: number
  /** Two who forged together at their castle's home, and haven't fought together since: the next fight they're both in tells it. */
  forged?: readonly [HeroineId, HeroineId] | null
  /** How far the player's been taught (QR33), the furthest lesson of any fight they've finished. Earlier saves have none. */
  lesson?: Lesson
  /** How the fights are told (QR27), picked at a campfire. Left out, as it happened. */
  telling?: Telling
  /** Every foe beaten, by slot (docs/foes.md, "Fates and threads"). Earlier saves have none. */
  freed?: readonly string[]
  /** The fight each was freed in, by its word: her fate holds once that fight's chapter has ended. Earlier saves have none. */
  freedIn?: Readonly<Record<string, string>>
  /** The won-over foes who've come to a crowned castle's home as a road's guest: once each. */
  guested?: readonly string[]
  /** Points toward the Crown's next level (docs/rpg/definition.md, "Growing, spending and resting"). */
  toward?: number
  /** Each woman's skill points, not spent yet. */
  points?: Readonly<Record<HeroineId, number>>
  /** What each has learned, past her Way's first two. */
  learned?: Readonly<Record<HeroineId, readonly SkillId[]>>
  /** The Habits each wears: three at most, each earned. */
  habits?: Readonly<Record<HeroineId, readonly HabitId[]>>
  /** The armoury's grades, everybody's (`smith.ts`). */
  armoury?: Armoury
  /** The charms the five have bought from any road's smith, how many of each. */
  owned?: Readonly<Partial<Record<Charm, number>>>
  /** The charms each wears: two at most. */
  charms?: Readonly<Record<HeroineId, readonly Charm[]>>
  /** The courts at the seat: what's been answered, owed and promised (`courts.ts`, docs/realm.md). */
  courts?: Courts
  /** The kingdom's gear and weapons, a fight a step: worn from `UPKEEP.wornAt`, until a smith mends them (docs/upkeep.md). */
  wear?: number
}
export type RpgCommand =
  /** Supper for two at a rest on the road (docs/upkeep.md): a day's rations more, and a little more Focus for the next fight. */
  | { type: 'rpg/supper'; road: string; with: readonly [HeroineId, HeroineId] }
  /** The smith mends the kingdom's gear and weapons with materials. */
  | { type: 'rpg/mend'; road: string }
  /** Rations and materials bought at a town's shop, with the road's gold. */
  | { type: 'rpg/provision'; road: string; rations?: number; materials?: number }
  /** This week's envoy at the Crown's table, answered (docs/realm.md, "The courts"). */
  | { type: 'rpg/court'; week: number; yes: boolean }
  /** Opens a fight, or goes back to it when it's the one that's waiting. */
  | { type: 'rpg/begin'; word: string; encounter: string; party: readonly HeroineId[]; sheets?: readonly Sheet[]; /** Ten side by side: each one's partner. */ partners?: Readonly<Record<HeroineId, HeroineId>>
    /** Act IV: beaten foes whose fate is to be an ally, called on by slot (docs/foes.md, "Allies"). */ allies?: readonly string[]
    /** The pack's foe sheets, by slot (docs/foes.md, "What a pack says about a foe"). */ foes?: Readonly<Record<string, FoeSheet>> }
  /** A five sets out on its road. If it's already on it, it carries on from where it was. */
  | { type: 'rpg/set-out'; road: string; party: readonly HeroineId[]; sheets?: readonly Sheet[]; kingdom?: Kingdom; /** The five's own named foe, by her slot. */ foe?: string
    /** A won-over foe of this kingdom, come to a crowned castle's home as this road's guest (docs/foes.md, "Fates and threads"). */ guest?: string
    /** The pack's foe sheets, by slot, for her fate. */ foes?: Readonly<Record<string, FoeSheet>> }
  | { type: 'rpg/trip'; road: string; command: TripCommand }
  /** A crowned castle's road walked again, by any five who've joined: one free walk at a time, never costing a day. */
  | { type: 'rpg/free-walk'; road: string; party: readonly HeroineId[]; sheets?: readonly Sheet[] }
  /** Lets the free walk go, wherever it's got to. */
  | { type: 'rpg/free-end' }
  /** Opens a fight on a road, as the road has it, or goes back to it when it's the one that's waiting. */
  | { type: 'rpg/road-fight'; road: string; fight: TripFight; opening: Opening; /** The pack's foe sheets, by slot. */ foes?: Readonly<Record<string, FoeSheet>> }
  | { type: 'rpg/move'; move: Move }
  | { type: 'rpg/again' }
  /** Walks away from it. Nothing's paid and nothing's told. */
  | { type: 'rpg/leave' }
  /** A fight lost on the road or below: camp at the last fire instead of trying again, with the fight waiting (docs/road.md). */
  | { type: 'rpg/camp' }
  | { type: 'rpg/done' }
  | { type: 'rpg/taught'; what: readonly string[] }
  | { type: 'rpg/quick'; on: boolean }
  /** How the fights are told from now on: Kindly, As It Happened, or How She Tells It. */
  | { type: 'rpg/telling'; telling: Telling }
  /** She learns one of her Way's skills, for its price in her skill points. */
  | { type: 'rpg/learn'; her: HeroineId; way: Way; skill: SkillId; /** At this road's crowned castle, its teacher teaches it for less. */ at?: string; /** On this road, where free schooling may be the law. */ road?: string }
  /** What she wears from her Habits. */
  /** `road`: the road she's on, whose town lends her its sash, if it has. */
  | { type: 'rpg/wear'; her: HeroineId; way: Way; habits: readonly HabitId[]; road?: string }
  /** At a road's smith, in town: the next grade of one kind of hit, or of armour, for the town's gold. Everybody's. */
  | { type: 'rpg/forge'; road: string; kind: Forge; /** Paid in the kingdom's materials, not the road's gold (docs/upkeep.md, "Gathering"). */ with?: 'gold' | 'materials'
    /** At a crowned castle's home, two of its own five working it together with materials (docs/upkeep.md, "Forging together"). */ together?: readonly [HeroineId, HeroineId] }
  /** At a road's smith, in town: a charm, for the town's gold. The five keep it. */
  | { type: 'rpg/buy-charm'; road: string; charm: Charm }
  /** What she wears of the five's charms: two at most. */
  | { type: 'rpg/charms'; her: HeroineId; charms: readonly Charm[] }

/** A fight as far as it's been fought. The state never changes under its moves, so it's worked out once for each list of them. */
const played = new WeakMap<readonly Move[], Fight>()
export function fightOf({ order, moves }: Pick<Running, 'order' | 'moves'>): Fight {
  const kept = played.get(moves)
  if (kept) return kept
  const fight = replay(order, moves)
  played.set(moves, fight)
  return fight
}
/** What the rest of the game hears: how it ended, what the first try cost, and everything worth talking about from all of them. */
export function reportOf(running: Running): BattleReport | null {
  const last = result(fightOf(running))
  return last && { ...last, encounter: running.word, barSpent: { ...(running.spent ?? last.barSpent) }, moments: [...running.moments, ...last.moments] }
}

const known = (encounter: string): boolean => { try { encounterOf({ encounter }); return true } catch { return false } }
const NOTHING = 'There’s nobody to fight here.'
const NO_ROAD = 'That five isn’t on a road.'
const everybodyWell = (order: QuestOrder): QuestOrder => { const { vitals, ...well } = order; void vitals; return well }
/** How a fight is told, how far the player's been taught (as far as the save says, or as far as this fight teaches), and what each
 * of them has learned and wears. A fight opened only to look at (`look:`) has everything. */
function told(state: RpgState, word: string, encounter: string, party: readonly HeroineId[]): Pick<QuestOrder, 'taught' | 'telling' | 'learned' | 'habits' | 'charms' | 'armoury' | 'worn'> {
  const taught = word.startsWith('look:') ? undefined : furthest(state.lesson, encounterOf({ encounter }).lesson)
  const theirs = <T>(all: Readonly<Record<HeroineId, T>> | undefined) => Object.fromEntries(party.flatMap((id) => (all?.[id] ? [[id, all[id]]] : []))) as Record<HeroineId, T>
  const learned = theirs(state.learned), habits = theirs(state.habits), charms = theirs(state.charms)
  return {
    ...(taught && { taught }), ...(state.telling && { telling: state.telling }), ...(Object.keys(learned).length && { learned }), ...(Object.keys(habits).length && { habits }),
    ...(Object.keys(charms).length && { charms }), ...(state.armoury && Object.keys(state.armoury).length && { armoury: state.armoury }),
    ...(isWorn(state.wear) && { worn: true }),
  }
}
/** Who comes when called on, in Act IV (docs/foes.md, "Allies"): somebody beaten whose fate is to be an ally. Whoever's only looking
 * at a fight can call anybody. */
function called(state: RpgState, word: string, encounter: string, allies: readonly string[], foes?: Readonly<Record<string, FoeSheet>>): Pick<QuestOrder, 'allies'> {
  // Her fate is the pack's first, and dealt only until she has one.
  const come = alliesOf({ encounter, allies: allies.filter((slot) => word.startsWith('look:') || (state.freed?.includes(slot) && foeSheetOf(slot, foes).fate === 'ally')) })
  return come.length ? { allies: come } : {}
}
/** The two who forged together, if both are in this fight, for its order: the moment's told in it. */
const forgedIn = (state: RpgState, party: readonly HeroineId[]): { forged?: readonly HeroineId[] } => (state.forged && state.forged.every((id) => party.includes(id)) ? { forged: [...state.forged] } : {})
/** The pack's foe sheets that read right, by slot; the rest are dealt from their slot as ever. */
function packSheets(sheets: Readonly<Record<string, FoeSheet>> | undefined): Readonly<Record<string, FoeSheet>> | undefined {
  const fine = Object.entries(sheets ?? {}).filter(([slot, sheet]) => !foeSheetProblems(slot, sheet).length)
  return fine.length ? Object.fromEntries(fine) : undefined
}
/** Whether a won-over foe may come as a road's guest in this kingdom: freed, won over by the pack's fate, of this kingdom's court, a
 * castle crowned there, and not come before. Her chapter's having ended is the app's to know, from the receipts. */
function mayGuest(state: RpgState, slot: string, kingdom: Kingdom, foes?: Readonly<Record<string, FoeSheet>>): boolean {
  return !!state.freed?.includes(slot) && foeSheetOf(slot, foes).fate === 'won-over' && kingdomOfSlot(slot) === kingdom && !state.guested?.includes(slot)
    && Object.values(state.trips ?? {}).some((t) => t.beat === 'crowned' && kingdomOfTrip(t) === kingdom)
}
/** The crowned road whose party crown these can still use (QR19: once a road), if there is one. */
function crownFor(state: RpgState, party: readonly HeroineId[]): Trip | undefined {
  return Object.values(state.trips ?? {}).find((t) => t.beat === 'crowned' && !t.crownUsed && party.length > 1 && party.every((id) => t.road.party.includes(id)))
}
/** The smith of the town this road's in, if it's in town, or a crowned castle's home shop. */
function smithOf(state: RpgState, road: string): { trip: Trip; town: Town } {
  const trip = tripIn(state, road) ?? refuse(NO_ROAD, 'no-road'), town = trip.beat === 'town' || trip.beat === 'crowned' ? trip.below?.town : undefined
  return { trip, town: town ?? refuse('The smith’s in town.', 'not-now') }
}
/** What a won fight pays (docs/rpg/definition.md, "Growing"): the Crown's points, more on a road ahead of it, and skill points. */
function paid(state: RpgState, weight: keyof typeof PAY.crown, fought: readonly HeroineId[], five: readonly HeroineId[], rank: number): RpgState {
  const crown = grown(state.level, state.toward ?? 0, PAY.crown[weight] * catchUp(rank, state.level)), points = { ...state.points }
  for (const id of new Set([...fought, ...five])) points[id] = (points[id] ?? 0) + (fought.includes(id) ? PAY.points[weight] : PAY.points[weight] / 2)
  return { ...state, level: crown.level, toward: crown.toward, points }
}
/** The kingdom's stores, if the game has them (docs/upkeep.md). */
const storesOf = (world: { read?: <T>(module: string) => T | undefined }): StoresState | undefined => (typeof world.read === 'function' ? world.read<StoresState>('stores') : undefined)
// A free walk is the state's `free`, never one of its trips; a walk out of the dungeon's far door is over.
const withTrip = (state: RpgState, trip: Trip): RpgState => (isFree(trip)
  ? (trip.beat === 'gate' ? { ...state, free: null } : { ...state, free: trip })
  : { ...state, trips: { ...state.trips, [trip.id]: trip } })
/** A trip by its id: one of the five's roads, or the free walk. */
const tripIn = (state: RpgState, id: string): Trip | undefined => (isFree({ id }) ? (state.free?.id === id ? state.free : undefined) : state.trips?.[id])
/** The road a running fight belongs to, and which fight on it, if it's one of the road's. */
function onTheRoad(state: RpgState, word: string): { trip: Trip; fight: TripFight } | null {
  const of = tripFightOf(word), trip = of && tripIn(state, of.id)
  return trip ? { trip, fight: of.fight } : null
}
export const rpg: Module<RpgState, RpgCommand> = {
  id: 'rpg',
  version: 1,
  start: () => ({ level: 1, fight: null, taught: [], quick: false }),
  apply(state, command, world) {
    const { fight } = state
    switch (command.type) {
      case 'rpg/begin': {
        const { word, encounter, party, sheets = [], partners, allies = [] } = command, everybody = [...party, ...Object.values(partners ?? {})], foes = packSheets(command.foes)
        if (fight?.word === word) return { state }
        if (!known(encounter) || !party.length || new Set(party).size !== party.length) refuse(NOTHING, 'no-fight')
        // Each five's Gifts in five families: the pack's as written, and the dealt ones kept apart.
        const given = sheets.filter((s) => everybody.includes(s.id)), mine = [...given, ...dealtForFive(party, given), ...dealtForFive(Object.values(partners ?? {}), given)]
        const order: QuestOrder = { ...battleOrder(party, encounter, Math.floor(world.random('fight')() * 0x7fffffff), world.bond), level: state.level, ...(mine.length && { sheets: mine }), ...(partners && { partners }), ...called(state, word, encounter, allies, foes), ...(foes && { foes }), ...told(state, word, encounter, everybody), ...(!word.startsWith('look:') && crownFor(state, party) && { partyCrown: true }), ...forgedIn(state, everybody) }
        return { state: { ...state, fight: { word, order, moves: [], losses: 0, spent: null, moments: [] } } }
      }
      case 'rpg/set-out': {
        const { road, party, sheets = [], kingdom, foe } = command
        if (state.trips?.[road]) return { state }
        if (party.length !== 5 || new Set(party).size !== 5) refuse('A road takes five.', 'not-five')
        // The kingdom's Laws in force go with the five (docs/realm.md, "A castle's Law"), and whatever a court left in its purse.
        const k = kingdom ?? 'aldenmark', purse = state.courts?.purse[k] ?? 0, trip = startTrip(road, party, Math.floor(world.random('road')() * 0x7fffffff), [...sheets, ...dealtForFive(party, sheets)], kingdom, foe, lawsInForce(state.trips, k))
        const given = purse ? { ...trip, road: { ...trip.road, gold: trip.road.gold + Math.max(0, purse) }, ...(purse < 0 && { owes: -purse }) } : trip
        const courts = purse && state.courts ? { ...state.courts, purse: Object.fromEntries(Object.entries(state.courts.purse).filter(([c]) => c !== k)) } : state.courts
        // A won-over foe of this kingdom can come to a crowned castle's home as this road's guest, once (docs/foes.md, "Fates and threads").
        const guest = command.guest && mayGuest(state, command.guest, k, packSheets(command.foes)) ? command.guest : undefined
        const kept = guest ? { ...given, kitchen: guest } : given
        return { state: { ...withTrip(state, kept), ...(courts && { courts }), ...(guest && { guested: [...(state.guested ?? []), guest] }) } }
      }
      case 'rpg/free-walk': {
        // Any crowned castle's road, walked again as it was dealt, by any five; the siege, the crowning and the story stay the first walk's.
        const road = state.trips?.[command.road]
        if (!road || road.beat !== 'crowned') refuse('Only a crowned castle’s road can be walked again.', 'not-now')
        if (state.free) refuse('One walk at a time.', 'not-now')
        if (command.party.length !== 5 || new Set(command.party).size !== 5) refuse('A road takes five.', 'not-five')
        const k = kingdomOfTrip(road!), walk = (state.walks ?? 0) + 1, { party, sheets = [] } = command
        const trip = startTrip(freeId(walk, road!.id), party, road!.road.seed, sheets, k, road!.foe, lawsInForce(state.trips, k))
        return { state: { ...state, free: trip, walks: walk } }
      }
      case 'rpg/free-end': {
        if (!state.free) refuse('There’s no walk to let go.', 'not-now')
        if (fight && tripFightOf(fight.word)?.id === state.free!.id) refuse('Finish the fight first.', 'not-now')
        return { state: { ...state, free: null } }
      }
      case 'rpg/trip': {
        const trip = tripIn(state, command.road) ?? refuse(NO_ROAD, 'no-road')
        const why = tripRefusal(trip, command.command, state.level)
        if (why) refuse(why === 'in-the-way' ? 'Somebody’s in the way.' : why === 'no-key' ? 'It’s locked.' : 'Not now.', why)
        // The five's bonds come to the walls as the shared contract lights them, read once as the siege begins (docs/siege.md), and the
        // walls take what they need of the kingdom's stores, weaker for each that's short (docs/upkeep.md).
        const stocked = storesOf(world), events: (KingdomEvent | typeof restOrder)[] = [], c = command.command
        const walls = (c.do === 'besiege' && !trip.siege) || (c.do === 'guard' && !trip.guard), book = walls ? wallsLedger(stocked) : null
        const lit = () => Object.fromEntries(battleOrder(trip.road.party, siegeWord(trip), 0, world.bond).bonds.map((b) => [b.heroine, { ...b.perks }]))
        const steward = !!(stocked as { stewards?: Record<string, string> } | undefined)?.stewards?.[trip.id]
        const step = c.do === 'besiege' ? { do: 'besiege' as const, perks: lit(), ...(book?.short && { short: book.short }) }
          : c.do === 'guard' ? { do: 'guard' as const, perks: lit(), ...(book?.short && { short: book.short }), ...(steward && { steward }) }
            : c
        if (book) events.push(use(Object.fromEntries(book.rows.map((r) => [r.store, Math.min(r.have, r.need)]))))
        let stepped = tripStep(trip, step, state.level)
        // A rest on the road: the campfire, the kettle, or a night at the inn. The five eat a day's rations, or go hungry. The kettle is
        // one rest a visit to its floor: sitting again before a fight eats nothing more (docs/upkeep.md, "A rest").
        const kettle = c.do === 'cellar' && c.command.do === 'sit-down' && !trip.below?.cellar.rested
        const rest = (c.do === 'road' && c.command.do === 'sit-down') || kettle || c.do === 'up'
        if (rest) {
          const fed = haveOf(stocked, 'rations') >= UPKEEP.rest
          // The rest settles the kingdom's `rest` order, at the road's own beat: it takes what there is.
          events.push(restOrder)
          stepped = { ...stepped, resting: true, hungry: fed ? 0 : Math.min(UPKEEP.hungriest, (trip.hungry ?? 0) + 1) }
        }
        // The road's chest has a little for the kingdom too.
        if (c.do === 'road' && c.command.do === 'open-chest') events.push(bring(UPKEEP.chest))
        let after = withTrip(state, stepped)
        const { do: did } = command.command
        // A crowning settles its kingdom's court's promise: kept, the court sends a charm; broken, nothing's lost.
        const pledge = did === 'crown' ? state.courts?.promises[kingdomOfTrip(trip)] : undefined
        if (pledge && state.courts) {
          const k = kingdomOfTrip(trip), done = kept(pledge.promise, trip), charm = CHARM_FOR(pledge.week)
          const promises = Object.fromEntries(Object.entries(state.courts.promises).filter(([c]) => c !== k))
          after = { ...after, courts: { ...state.courts, promises, settled: { court: k, promise: pledge.promise, kept: done, ...(done && { charm }) } }, ...(done && { owned: { ...after.owned, [charm]: (after.owned?.[charm] ?? 0) + 1 } }) }
        }
        // The castle defended is a fight like any other to the rest of the game, told once and paid once, as the siege is.
        if (did === 'held-it' || (did === 'let-the-gate-go' && trip.guard)) {
          const word = defendWord(trip), held = did === 'held-it', party = trip.road.party
          const report: BattleReport = { encounter: word, won: held, fought: [...party], barSpent: Object.fromEntries(party.map((id) => [id, VOW_COST.boss])), moments: [...(trip.guard?.moments ?? [])] }
          const counted = held && !after.won?.includes(word) ? paid({ ...after, won: [...(after.won ?? []), word] }, 'boss', party, party, rankOf(trip.id)) : after
          return { state: counted, events: [...(events as never[]), { type: 'battle/done', report }] }
        }
        if (did !== 'to-the-throne' && did !== 'let-go') return { state: after, ...(events.length && { events: events as never[] }) }
        // The siege is a fight like any other to the rest of the game: told once, when it's over, and paid once, as a boss is.
        const word = siegeWord(trip), held = did === 'to-the-throne', party = trip.road.party
        const report: BattleReport = { encounter: word, won: held, fought: [...party], barSpent: Object.fromEntries(party.map((id) => [id, VOW_COST.boss])), moments: [...(trip.siege?.moments ?? [])] }
        const counted = held && !after.won?.includes(word) ? paid({ ...after, won: [...(after.won ?? []), word] }, 'boss', party, party, rankOf(trip.id)) : after
        return { state: counted, events: [...(events as never[]), { type: 'battle/done', report }] }
      }
      case 'rpg/road-fight': {
        const trip = tripIn(state, command.road) ?? refuse(NO_ROAD, 'no-road'), word = tripWord(trip, command.fight)
        if (fight?.word === word) return { state }
        // Come back far stronger, and a road foe waves the five through: no fight, no Vow, no pay (docs/road.md, "Waved through").
        if (wavesThrough(trip, command.fight, state.level)) return { state: withTrip(state, tripStep(trip, { do: 'waved', fight: command.fight as RoadFight | CellarFight }, state.level)) }
        const order = tripOrder(trip, command.fight, command.opening) ?? refuse(NOTHING, 'no-fight')
        const { bonds } = battleOrder(order.party, order.encounter, order.seed, world.bond)
        // The road's upkeep comes into the fight: hungry, the two who had supper, and worn gear (docs/upkeep.md).
        const upkeep = { ...(trip.hungry && { hungry: trip.hungry * UPKEEP.hungry }), ...(trip.supper && { supper: [...trip.supper] }) }
        const foes = packSheets(command.foes)
        return { state: { ...withTrip(state, { ...trip, resting: false }), fight: { word, order: { ...order, bonds, level: state.level, ...(foes && { foes }), ...told(state, word, order.encounter, order.party), ...upkeep, ...(crownFor(state, order.party) && { partyCrown: true }), ...forgedIn(state, order.party) }, moves: [], losses: 0, spent: null, moments: [] } } }
      }
      case 'rpg/move': {
        const now = fight ? fightOf(fight) : refuse(NOTHING, 'no-fight')
        if (refusal(now, command.move)) refuse('She can’t do that now.', 'not-now')
        const moves = [...fight!.moves, command.move]
        played.set(moves, step(now, command.move))
        return { state: { ...state, fight: { ...fight!, moves } } }
      }
      case 'rpg/again': {
        const now = fight ? fightOf(fight) : refuse(NOTHING, 'no-fight'), report = result(now)
        if (!report || report.won) refuse('It isn’t lost.', 'not-lost')
        // A lost fight on a road starts again with everybody well (QR40), and the road knows it was lost.
        const road = onTheRoad(state, fight!.word), next = again(now)
        const after = road ? withTrip(state, tripStep(road.trip, { do: 'lost', fight: road.fight }, state.level)) : state
        return { state: { ...after, fight: { ...fight!, order: road ? everybodyWell(next) : next, moves: [], losses: fight!.losses + 1, spent: fight!.spent ?? report!.barSpent, moments: [...fight!.moments, ...report!.moments] } } }
      }
      case 'rpg/camp': {
        // Lost on the road or below: the road knows it was lost, the five are at the last fire, rested, and the fight waits for them.
        const now = fight ? fightOf(fight) : refuse(NOTHING, 'no-fight'), report = result(now)
        if (!report || report.won) refuse('It isn’t lost.', 'not-lost')
        const road = onTheRoad(state, fight!.word)
        if (!road || !(isRoadFight(road.fight) || isCellarFight(road.fight)) || !campOf(road.trip)) refuse('There’s no fire to camp at.', 'not-now')
        const lost = tripStep(road!.trip, { do: 'lost', fight: road!.fight }, state.level)
        return { state: { ...withTrip(state, tripStep(lost, { do: 'camp' }, state.level)), fight: null } }
      }
      case 'rpg/leave': {
        // Whoever stepped up for a bout steps down again.
        const road = fight && onTheRoad(state, fight.word)
        return { state: { ...(road?.fight === 'bout' ? withTrip(state, tripStep(road.trip, { do: 'step-up', her: null })) : state), fight: null } }
      }
      case 'rpg/done': {
        const report = fight && reportOf(fight)
        if (!report) refuse('It isn’t over yet.', 'not-over')
        // What it taught stays taught.
        const learnt = furthest(state.lesson, fight!.order.taught)
        // Forging together is told once: the fight that carried it has told Life.
        let next: RpgState = { ...state, fight: null, ...(learnt && { lesson: learnt }), ...(fight!.order.forged && { forged: null }) }
        // A free walk's fights pay as the walk's, keyed by it, and never come into the story's record (docs/road.md, "Free roads").
        const road = onTheRoad(state, fight!.word), free = !!road && isFree(road.trip)
        if (report!.won && !free && !state.won?.includes(report!.encounter)) next.won = [...(state.won ?? []), report!.encounter]
        // Whoever was beaten, by slot: Act IV calls on the ones whose fate is to be an ally.
        const freed = free ? [] : (report!.freed ?? []).filter((slot) => !state.freed?.includes(slot))
        if (freed.length) next = { ...next, freed: [...(state.freed ?? []), ...freed], freedIn: { ...state.freedIn, ...Object.fromEntries(freed.map((slot) => [slot, fight!.word])) } }
        // The road hears how it went, and how everybody is after it.
        if (road) next = withTrip(next, tripStep(road.trip, report!.won ? { do: 'won', fight: road.fight, vitals: vitalsAfter(fightOf(fight!)) } : { do: 'lost', fight: road.fight }, next.level))
        // A won fight pays, once: the Crown's points by the road's rank, and skill points to whoever fought and half to the rest of the five.
        const first = report!.won && (free || !state.won?.includes(report!.encounter)), weight = encounterOf(fight!.order).weight
        if (first) next = paid(next, weight, report!.fought, road?.trip.road.party ?? [], road ? rankOf(road.trip.id) : 1)
        // The kingdom's upkeep (docs/upkeep.md): a road fight wears the gear a step and brings in salvage, the first time; the supper's
        // been eaten.
        const salvage: KingdomEvent[] = first && road ? [bring({ materials: UPKEEP.salvage[weight] })] : []
        if (first && road) next = { ...next, wear: (next.wear ?? 0) + 1 }
        const after = road && next.trips?.[road.trip.id]
        if (after?.supper) next = withTrip(next, { ...after, supper: null })
        // The party crown, once used, is spent for the rest of that road.
        const crowned = fight!.order.partyCrown && fight!.moves.some((m) => m.do === 'party-crown') ? crownFor(next, fight!.order.party) : undefined
        if (crowned) next = withTrip(next, { ...crowned, crownUsed: true })
        return { state: next, events: [...(salvage as never[]), { type: 'battle/done', report: report! }] }
      }
      case 'rpg/supper': {
        const trip = tripIn(state, command.road) ?? refuse(NO_ROAD, 'no-road'), [a, b] = command.with
        if (!trip.resting || trip.supper) refuse('Supper’s at a rest, once.', 'not-now')
        if (a === b || !trip.road.party.includes(a) || !trip.road.party.includes(b)) refuse('Two of the five.', 'not-hers')
        if (haveOf(storesOf(world), 'rations') < UPKEEP.supper.rations) refuse('There’s nothing for supper.', 'short')
        return { state: withTrip(state, { ...trip, supper: [a, b] }), events: [use({ rations: UPKEEP.supper.rations }) as never] }
      }
      case 'rpg/mend': {
        smithOf(state, command.road)
        if (!state.wear) refuse('Nothing needs mending.', 'no-need')
        if (haveOf(storesOf(world), 'materials') < UPKEEP.mend) refuse('Not enough materials.', 'short')
        return { state: { ...state, wear: 0 }, events: [use({ materials: UPKEEP.mend }) as never] }
      }
      case 'rpg/provision': {
        const { trip, town } = smithOf(state, command.road), rations = Math.max(0, Math.floor(command.rations ?? 0)), materials = Math.max(0, Math.floor(command.materials ?? 0))
        const price = rations * UPKEEP.price.rations + materials * UPKEEP.price.materials
        if (!price) refuse('How many?', 'no-need')
        if (town.gold < price) refuse('Not enough gold.', 'gold')
        return { state: withTrip(state, tripStep(trip, { do: 'town', command: { do: 'spend', gold: price } })), events: [bring({ ...(rations && { rations }), ...(materials && { materials }) }) as never] }
      }
      case 'rpg/learn': {
        const { her, way, skill, at, road } = command, mine = state.learned?.[her] ?? [], full = SKILLS[skill]?.way === way ? lessonPrice(skill, way, mine) : null
        // A crowned castle's home has a teacher, who teaches for a quarter less; free schooling on the road's kingdom takes a fifth off.
        // Whichever's cheaper.
        const teacher = full !== null && at && state.trips?.[at]?.beat === 'crowned' ? teacherPrice(full) : full
        const schooled = full !== null && road && tripIn(state, road)?.laws?.includes('schooling') ? Math.ceil(full * LAW.schooling) : full
        const price = teacher === null || schooled === null ? null : Math.min(teacher, schooled)
        if (price === null) refuse('She can’t learn that.', 'not-hers')
        if ((state.points?.[her] ?? 0) < price!) refuse('She hasn’t the skill points for it yet.', 'points')
        return { state: { ...state, points: { ...state.points, [her]: (state.points?.[her] ?? 0) - price! }, learned: { ...state.learned, [her]: [...mine, skill] } } }
      }
      case 'rpg/wear': {
        const { her, way, habits, road } = command, sash = (road && state.trips?.[road]?.below?.town.sashes[her]) || null, why = wearRefusal(way, state.learned?.[her] ?? [], habits, sash)
        if (why) refuse(why === 'too-many' ? 'Three at most.' : 'She hasn’t earned that one.', why)
        return { state: { ...state, habits: { ...state.habits, [her]: [...new Set(habits)] } } }
      }
      case 'rpg/forge': {
        const { trip, town } = smithOf(state, command.road), { kind } = command
        if (!(ARMOURY as readonly string[]).includes(kind)) refuse('She doesn’t make those.', 'nothing-there')
        const grade = gradeOf(state.armoury, kind), price = smithPrice(town, gradePrice(grade + 1))
        if (grade >= GRADES) refuse('That’s as good as it gets.', 'done')
        // The forge takes the kingdom's materials too: so many, and one more for each grade it has.
        // Forging together, at a crowned castle's home: two of its own five, the raise in materials and nothing more, and a moment they
        // shared, told in the next fight they're both in (docs/upkeep.md, "Forging together").
        const pair = command.together
        if (pair) {
          if (trip.beat !== 'crowned') refuse('Forging together’s at a crowned castle’s home.', 'not-now')
          if (command.with !== 'materials') refuse('Forging together takes the kingdom’s materials.', 'not-now')
          if (pair[0] === pair[1] || !pair.every((id) => trip.road.party.includes(id))) refuse('Two of the castle’s own five.', 'not-hers')
        }
        if (command.with === 'materials') {
          const need = GATHER.forge + grade
          if (haveOf(storesOf(world), 'materials') < need) refuse('Not enough materials.', 'short')
          return { state: { ...state, armoury: { ...state.armoury, [kind]: grade + 1 }, ...(pair && { forged: [pair[0], pair[1]] as const }) }, events: [use({ materials: need }) as never] }
        }
        if (town.gold < price) refuse('Not enough gold.', 'gold')
        return { state: { ...withTrip(state, tripStep(trip, { do: 'town', command: { do: 'spend', gold: price } })), armoury: { ...state.armoury, [kind]: grade + 1 } } }
      }
      case 'rpg/buy-charm': {
        const { trip, town } = smithOf(state, command.road), { charm } = command
        if (!Object.hasOwn(CHARMS, charm)) refuse('She doesn’t sell those.', 'nothing-there')
        // A crowned castle's home shop has the kingdom's best charms, for half.
        const price = Math.min(trip.beat === 'crowned' ? Math.round(CHARMS[charm].price * HOME.shop) : Infinity, smithPrice(town, CHARMS[charm].price))
        if (town.gold < price) refuse('Not enough gold.', 'gold')
        return { state: { ...withTrip(state, tripStep(trip, { do: 'town', command: { do: 'spend', gold: price } })), owned: { ...state.owned, [charm]: (state.owned?.[charm] ?? 0) + 1 } } }
      }
      case 'rpg/charms': {
        const { her, charms } = command, why = charmRefusal(state.owned ?? {}, state.charms ?? {}, her, charms)
        if (why) refuse(why === 'too-many' ? 'Two each.' : 'The five haven’t got another of those.', why)
        return { state: { ...state, charms: { ...state.charms, [her]: [...charms] } } }
      }
      case 'rpg/telling': {
        if (!Object.hasOwn(TELLINGS, command.telling)) refuse('That isn’t a way to tell it.', 'no-telling')
        return { state: { ...state, telling: command.telling } }
      }
      case 'rpg/taught': {
        const taught = [...new Set([...state.taught, ...command.what])]
        return { state: taught.length === state.taught.length ? state : { ...state, taught } }
      }
      case 'rpg/quick': return { state: { ...state, quick: command.on } }
      case 'rpg/court': {
        // She waits this week, Life's, and no other.
        const today = world.read<{ day?: number }>('life')?.day
        if (today !== undefined && command.week !== weekOf(today)) refuse('Nobody’s waiting at the table.', 'no-envoy')
        const envoy = envoyOf(state.courts, state.trips, command.week) ?? refuse('Nobody’s waiting at the table.', 'no-envoy')
        const { ask } = envoy!
        // A claim on the kingdom's materials is granted only from what's there; refusing it costs nothing, as ever.
        if (command.yes && ask.kind === 'claim' && 'materials' in ask && haveOf(storesOf(world), 'materials') < ask.materials) refuse('The kingdom hasn’t the materials.', 'short')
        const courts = answered(state.courts, envoy!, command.yes)
        if (command.yes && ask.kind === 'claim' && 'materials' in ask) return { state: { ...state, courts }, events: [use({ materials: ask.materials }) as never] }
        if (command.yes && ask.kind === 'help' && (ask.gift === 'rations' || ask.gift === 'materials')) return { state: { ...state, courts }, events: [bring(ask.gift === 'rations' ? { rations: ask.rations } : { materials: ask.materials }) as never] }
        // The court's gifts that are the save's: a grade of the armoury, or a charm.
        if (command.yes && ask.kind === 'help' && ask.gift === 'grade') return { state: { ...state, courts, armoury: { ...state.armoury, [ask.grade]: Math.min(GRADES, gradeOf(state.armoury, ask.grade) + ask.grades) } } }
        if (command.yes && ask.kind === 'help' && ask.gift === 'charm') return { state: { ...state, courts, owned: { ...state.owned, [ask.charm]: (state.owned?.[ask.charm] ?? 0) + ask.charms } } }
        return { state: { ...state, courts } }
      }
    }
  },
}

/** Which fight a story means. `opening` is her own street's, and the first foe on it is her own kingdom's (docs/rpg/definition.md,
 * "The first fight"). One nobody's made yet is a fight on her street too, with the Crown there from the start, so no scene ever
 * stops at a fight that isn't there. */
/** The encounter a story's word means: an encounter's own id, a chapter's fight (docs/story.md, "What each chapter fights") read from
 * its foes and its five's kingdom, or her opening's street. */
export function encounterFor(word: string, home: string | undefined, chapter?: { foes?: readonly string[]; kingdom?: Kingdom }): string {
  if (known(word)) return word
  const fought = chapterEncounter(word, chapter?.foes, chapter?.kingdom)
  if (fought && known(fought)) return fought
  const kingdom = kingdomOf(home)
  return word === 'opening' ? `first.${kingdom}` : `first.${kingdom}.again`
}
