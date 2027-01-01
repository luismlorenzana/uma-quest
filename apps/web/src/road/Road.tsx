// docs/road.md. A five's road, from the edge of the hub to the castle's gate: walk it on uma-stage's place view, touch whoever's
// there to fight her or talk, and pick who steps up in town. The rules decide everything (`@quest/rules/battle`, `trip.ts`), and the
// save keeps it, so leaving at any moment and coming back finds it as it was. Nothing here turns the day.
import './road.css'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import type { Party, StoryState } from '@luismlorenzana/uma-engine'
import { MAPS, type LifeState } from '@luismlorenzana/uma-life'
import { drawnKit, PlaceView, type PlaceDesign, type PlaceDoor, type PlaceStage, type PlaceViewPerson } from '@luismlorenzana/uma-stage/place'
import {
  ACTIONS, beaten, campOf, cracksIn, freeId, isFree, leaderOf, daysLeft, isCellarFight, isRoadFight, haveOf, healthOf, isWorn, KINGDOMS, UPKEEP, kingdomOf, kingdomOfTrip, lawKindOf, lawsInForce, lawsOffered, realmOf, roadPowers, seatOf, ROADS, openingOf, partsOf, patchUp, peopleOf, roundPrice, sheetOf, SASHES, STAND_INS, STASH_GOLD, settled, talkerComesOff, talkerOdds, TALKER as TALKER_RULES, townDeed, townRefusal, townStep, tripFightOf, wavesThrough, wayOnFrom,
  type HeroineId, type How, type KingdomState, type PersonId, type RealmFive, type RoadFight, type RpgCommand, type RpgState, type Telling as TellingId, type TownCommand, type Trip, type TripCommand, type TripFight, type Way,
} from '@quest/rules/battle'
import { loud } from '../battle/Overlay'
import { partiesOf } from '../chapters/routes'
import { foeSheetsOf, kitchenGuest, storyDone, useFoeSheets } from '../battle/fates'
import type { StoresState } from '@luismlorenzana/uma-life'
import { Ledger, Supper } from './Upkeep'
import { UPKEEP_WORDS } from './words-upkeep'
import { Fought } from '../battle/StoryBattle'
import { standingIn, type Standing } from './cast'
import { figureOf } from './figures'
import { walkingFigure } from '../world/portrait'
import { fivesReady, roadOf, sheetsOf } from './fives'
import { readRoadLines, readTownLines, roadLine, talkerLine, townLinesFor, type RoadLines, type TownLines } from './lines'
import { Crowning } from './Crowning'
import { Growing } from './Growing'
import { Shop } from './Shop'
import { GROWING } from './words-growing'
import { LAW_WORDS, lawsFor, lawText, readLaws, type Law } from './laws'
import { Acted, Paper, Telling, Townswoman } from './Panels'
import { SiegeScreen, ThroneRoom } from './Siege'
import { CASTLE, CROWNING, DEFENDED, HOME_WORDS } from './words-siege'
import { floorOf, roadPlaces } from './places'
import { laterFor } from '../battle/StoryBattle'
import { BELOW, CELLAR_CHEST, DOWN_AGAIN, FINE, GATE, LADDER, LAW, NAPPING, patched, SPENT, type BelowWords } from './words-cellar'
import { ARRIVING, BUTTON, CAMPED, CHEST, COULD_HELP, FIRE, FREE, GREETED, LEADS, NOTICED, PIE, TALKER, WAVED, WON, type ByWay } from './words-road'
import { BUBBLE_EVERY, BUBBLE_FOR, bubbleFor, buttonFor, couldHelp, followersOf, pinFor, seenOn } from './walking'
import { ARRIVING_TOWN, CELLAR_SHUT, crackSaid, DUG, folkOf, got, handedOf, INN, SCANDAL, TALK } from './words-town'

const HUB = MAPS.quest.areas[0]!.id
const kits = () => drawnKit('kingdom')
/** Whether this phone can draw the place at all. Asked first, because three.js shouts when it can't (as the fight does). */
const drawsIn3D = (): boolean => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } }

/** The same place with nothing drawn: everybody you can touch and every way out, as buttons. Nothing on the road is out of reach. */
function FlatPlace({ place, title, people, doorName, onTalk, onDoor, children }: { place: PlaceDesign; title: string; people: readonly PlaceViewPerson[]; doorName: (d: PlaceDoor) => string; onTalk: (id: string) => void; onDoor: (d: PlaceDoor) => void; children?: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="qr-flat" data-place={place.id} data-ready>
      {children}
      {people.filter((p) => !p.quiet).map((p) => <button key={p.id} type="button" className="ue-button" aria-label={`Talk to ${p.name}`} onClick={() => onTalk(p.id)}>{p.name}</button>)}
      {place.doors.map((d) => <button key={d.id} type="button" className="ue-button" aria-label={`Go to ${doorName(d)}`} onClick={() => onDoor(d)}>{doorName(d)}</button>)}
    </div>
  )
}
/** The stand-ins, for whoever's building the game when no five has had its chat yet. */
const TRIAL = 'stand-ins'
/** For whoever's building the game, `?dev=1&jump=gate`: the road walked and won as the rules would have it, straight to the gate. It
 * pays nobody: only fights that are played do. */
const TO_THE_GATE: readonly TripCommand[] = [
  { do: 'won', fight: 'toll' }, { do: 'road', command: { do: 'open-chest' } }, { do: 'road', command: { do: 'pay' } }, { do: 'arrive' },
  { do: 'town', command: { do: 'try', who: 'clerk', her: 'stand-in-spellblade', way: 'spellblade', how: 'properly' } },
  { do: 'town', command: { do: 'try', who: 'porter', her: 'stand-in-healer', way: 'healer', how: 'properly' } }, { do: 'down' },
  { do: 'won', fight: 'shift' }, { do: 'cellar', command: { do: 'go', floor: 2 } }, { do: 'won', fight: 'wade' }, { do: 'cellar', command: { do: 'go', floor: 3 } }, { do: 'won', fight: 'eel' }, { do: 'out' },
]
/** `?dev=1&jump=fire` goes only as far as the campfire. */
/** `jump=siege` has the drawbridge already won; `jump=throne` has the siege held or let go, and the Lieutenant beaten too. */
const PAST_THE_BRIDGE: readonly TripCommand[] = [...TO_THE_GATE, { do: 'won', fight: 'bridge' }]
const TO_THE_THRONE: readonly TripCommand[] = [
  ...PAST_THE_BRIDGE, { do: 'besiege' }, ...Array.from({ length: 6 }, (): TripCommand => ({ do: 'siege', command: { do: 'hold' } })),
  { do: 'let-go' }, { do: 'to-the-throne' }, { do: 'won', fight: 'lieutenant' },
]
const JUMPS: Readonly<Record<'fire' | 'town' | 'gate' | 'siege' | 'throne' | 'crowned', { commands: readonly TripCommand[]; place: string }>> = {
  fire: { commands: TO_THE_GATE.slice(0, 3), place: 'road-3' }, town: { commands: TO_THE_GATE.slice(0, 4), place: 'town' }, gate: { commands: TO_THE_GATE, place: 'gate' }, siege: { commands: PAST_THE_BRIDGE, place: 'gate' }, throne: { commands: TO_THE_THRONE, place: 'gate' },
  // Crowned, with the power on its way back.
  crowned: { commands: [...TO_THE_THRONE, { do: 'to-the-stone' }, { do: 'crown', law: 'law/1' }], place: 'town' },
}
const jumpOf = (): keyof typeof JUMPS | undefined => /[?&]jump=(fire|town|gate|siege|throne|crowned)\b/.exec(location.search)?.[1] as keyof typeof JUMPS | undefined

/** Where you are on it: a place, and how you came in. */
interface Entry { place: string; through?: string; at?: { x: number; z: number } }
/** The sashes, at any inn or campfire (docs/rpg/definition.md, "Sashes"): one sash, one woman, and never her own Way. */
function Sashes({ party, name, wayOf, worn, onSash, note = INN.sashes }: { party: readonly HeroineId[]; name: (id: HeroineId) => string; wayOf: (id: HeroineId) => Way; worn: Readonly<Partial<Record<HeroineId, Way>>>; onSash: (way: Way, her: HeroineId | null) => void; note?: string }) {
  return <>
    <p className="qr-note">{note}</p>
    {SASHES.map((way) => <div key={way} className="qr-sash"><b>{way}</b>{party.map((her) => {
      const on = worn[her] === way
      return <button key={her} type="button" className="ue-button" aria-pressed={on} disabled={wayOf(her) === way} onClick={() => onSash(way, on ? null : her)}>{name(her)}</button>
    })}</div>)}
  </>
}
/** Where Camp puts the five: by the fire they sat at, or the road's start, or the inn up the ladder. */
function campEntry(trip: Trip, at: NonNullable<ReturnType<typeof campOf>>): Entry {
  const [place, spot] = ({ campfire: ['road-3', 'fire'], start: ['road-1', null], kettle: ['cellar-3', 'kettle'], inn: ['town', 'inn'] } as const)[at]
  const s = spot && roadPlaces(HUB, kingdomOfTrip(trip)).find((d) => d.id === place)?.spots.find((p) => p.id === spot)
  return { place, ...(s && { at: { x: s.x + 0.5, z: s.z + 1.5 } }) }
}
/** Where a road's beat starts, when you come back to it. */
function entryOf(trip: Trip): Entry {
  if (trip.beat === 'town' || trip.beat === 'crowned') return { place: 'town' }
  if (trip.beat === 'gate') return { place: 'gate' }
  if (trip.beat === 'dungeon') return { place: `cellar-${trip.below!.cellar.floor}` }
  return { place: !settled(trip.road, 'toll') ? 'road-1' : !settled(trip.road, 'talker') ? 'road-2' : 'road-3' }
}

export default function Road() {
  const { library, state, send, go, dev, person, path } = useGame()
  // `rpg/road/free`, from the Crown's table: the list, with the crowned roads to walk again (docs/road.md, "Free roads").
  const freeList = /\/free\/?$/.test(path)
  const story = state<StoryState>('story'), rpg = state<RpgState>('rpg'), foes = useFoeSheets(library)
  const [fives, setFives] = useState<Party[] | null>(null), [chosen, choose] = useState<string | null>(null), [line, setLine] = useState('')
  const entry = useRef<Entry | null>(null), said = useRef(new Set<string>())
  const [laws, setLaws] = useState<Law[]>([]), [roadLines, setRoadLines] = useState<RoadLines>({}), [allFives, setAllFives] = useState<RealmFive[] | undefined>()
  useEffect(() => { let live = true; void fivesReady(library, story).then((f) => { if (live) setFives(f) }); return () => { live = false } }, [library, story])
  useEffect(() => {
    void readLaws(library).then(setLaws); void readRoadLines(library).then(setRoadLines)
    void partiesOf(library).then((p) => { if (p.length) setAllFives(p.map((five) => ({ number: five.number, kingdom: kingdomOf(five.home) }))) }).catch(() => {})
  }, [library])
  const begun = Object.keys(rpg?.trips ?? {})
  // Whoever's building the game can try any kingdom's road with the stand-ins: `?dev=1&kingdom=northmarch`.
  const asked = dev ? KINGDOMS.find((k) => new RegExp(`[?&]kingdom=${k}\\b`).test(location.search)) : undefined, trial = asked ? `${TRIAL}/${asked}` : TRIAL
  // One road to go on: straight on to it.
  useEffect(() => {
    if (chosen || !fives) return
    const jump = !!jumpOf()
    // A builder's jump is the stand-ins' road's, whoever else is ready.
    const ready = fives.map(roadOf), only = dev && jump ? trial : ready.length === 1 ? ready[0] : !ready.length && (asked || jump || begun.includes(trial)) ? trial : null
    if (only && (ready.length === 1 || dev) && !freeList) void setOut(only)
  }, [fives]) // eslint-disable-line react-hooks/exhaustive-deps -- once, when it's known who's ready

  async function setOut(road: string) {
    if (!rpg?.trips?.[road]) {
      const five = fives?.find((f) => roadOf(f) === road), party = road === trial ? STAND_INS.map((s) => s.id) : five?.members ?? []
      // A five takes its own kingdom's road, by its home in the pack.
      const kingdom = road === trial ? asked ?? 'aldenmark' : kingdomOf(five?.home)
      // Its own named foe waits on the castle's throne: the pack's, or one dealt by its number.
      // A won-over foe of this kingdom comes to a crowned castle's home as this road's guest, once her story's done (docs/foes.md).
      const sheets = await foeSheetsOf(library), guest = kitchenGuest(rpg, sheets, kingdom, await storyDone(library, story))
      const command: RpgCommand = { type: 'rpg/set-out', road, party, sheets: await sheetsOf(library, party), kingdom, ...(five?.foe && { foe: five.foe }), ...(guest && { guest, foes: sheets }) }, reply = send(command)
      if (!reply.ok) return setLine(reply.reason)
    } else if (rpg.trips[road]!.beat === 'crowned' && rpg.trips[road]!.attack?.now === 'due') {
      // Back at a crowned castle's town after leaving it: the power that was due comes now (docs/siege.md, "The castle defended").
      const back: RpgCommand = { type: 'rpg/trip', road, command: { do: 'come-back' } }
      send(back)
    }
    entry.current = null
    // Whoever's building the game can go straight to the campfire or the gate, before anything on the road opens.
    const jump = road === trial && dev ? jumpOf() : undefined
    if (jump) {
      if (rpg?.fight) send({ type: 'rpg/leave' })
      for (const command of JUMPS[jump].commands) { const order: RpgCommand = { type: 'rpg/trip', road, command }; send(order) }
      entry.current = { place: JUMPS[jump].place }
    }
    choose(road)
  }

  // The free walk is the save's `free`, never one of its trips (docs/road.md, "Free roads").
  const trip = chosen ? (isFree({ id: chosen }) ? (rpg?.free?.id === chosen ? rpg.free : undefined) : rpg?.trips?.[chosen]) : undefined, running = rpg?.fight
  async function walkAgain(road: string, party: readonly HeroineId[]) {
    const id = freeId((rpg?.walks ?? 0) + 1, road), command: RpgCommand = { type: 'rpg/free-walk', road, party, sheets: await sheetsOf(library, party) }, reply = send(command)
    if (!reply.ok) return setLine(reply.reason)
    entry.current = null
    choose(id)
  }
  if (!fives || !rpg) return <div className="ue-wait" role="status" aria-label="Nearly there"><i /></div>
  // A fight from a scene is waiting: that comes first, and the title's Continue goes back to it. A fight opened only to look at
  // (`look:`, for whoever's building the game) doesn't count.
  if (running && !tripFightOf(running.word) && !running.word.startsWith('look:')) return <div className="ue-center qr-empty"><p>A fight’s waiting in the story. Finish it first.</p><button type="button" className="ue-button" data-main onClick={() => go('home')}>Back</button></div>
  if (!trip) {
    const shortName = (id: HeroineId) => person(id)?.short ?? person(id)?.name ?? nameOfStandIn(id)
    const crowned = Object.values(rpg.trips ?? {}).filter((t) => t.beat === 'crowned')
    // Whoever's building the game walks the trial road again with the stand-ins.
    const walkers = fives.length ? fives.map((f) => ({ key: f.number, members: f.members })) : dev ? [{ key: 0, members: STAND_INS.map((s) => s.id) }] : []
    const roads = [...fives.map((f) => ({ id: roadOf(f), who: f.members })), ...(dev && !fives.length ? [{ id: trial, who: STAND_INS.map((s) => s.id) }] : [])]
    return (
      <section className="qr-choose">
        <header><button type="button" className="ue-button" onClick={() => go('home')}>Back</button><h2>The road</h2></header>
        {!roads.length && <p>No five has gathered yet. A road opens once a party has had its chat round the fire.</p>}
        {roads.map((r) => <button key={r.id} type="button" className="ue-button" data-main onClick={() => void setOut(r.id)}>{rpg.trips?.[r.id] ? 'Carry on' : 'Set out'} · {r.who.map((id) => person(id)?.short ?? person(id)?.name ?? nameOfStandIn(id)).join(', ')}</button>)}
        {chosen && isFree({ id: chosen }) && !rpg.free && <p role="status">{FREE.done}</p>}
        {rpg.free ? <>
          <h3>{FREE.title}</h3>
          <button type="button" className="ue-button" data-main data-free onClick={() => { entry.current = null; choose(rpg.free!.id) }}>{FREE.carryOn(rpg.free.road.party.map(shortName).join(', '))}</button>
          <button type="button" className="ue-button" disabled={!!running} onClick={() => { const order: RpgCommand = { type: 'rpg/free-end' }, reply = send(order); if (!reply.ok) setLine(reply.reason) }}>{FREE.end}</button>
        </> : crowned.length > 0 && walkers.length > 0 && <>
          <h3>{FREE.title}</h3>
          <p>{FREE.note}</p>
          {crowned.map((t) => <div key={t.id} className="qr-free"><b>{FREE.road(Number(/party\/(\d+)$/.exec(t.id)?.[1]) || null, shortName(t.road.party[0]!))}</b>
            {walkers.map((f) => <button key={f.key} type="button" className="ue-button" data-free={t.id} onClick={() => void walkAgain(t.id, f.members)}>{FREE.walk(f.members.map(shortName).join(', '))}</button>)}
          </div>)}
        </>}
        {line && <p role="alert">{line}</p>}
      </section>
    )
  }
  const fight = running && tripFightOf(running.word)
  if (running && fight?.id === trip.id) {
    // Lost on the road or below, the five can camp at the last fire instead (docs/road.md, "Losing on the road").
    const at = (isRoadFight(fight.fight) || isCellarFight(fight.fight)) && campOf(trip)
    const camp = at ? () => { if (send({ type: 'rpg/camp' } as RpgCommand).ok) { entry.current = campEntry(trip, at); setLine(CAMPED[at]) } } : undefined
    return <Fought key={running.word} word={running.word} encounter={running.order.encounter} party={running.order.party}
      onDone={(report) => { if (report.won) setLine((fight.fight === 'talker' && talkerLine(roadLines, roadPowers(trip.road).talker, 'beaten', trip.road.seed)) || fightWon(fight.fight, BELOW[ROADS[kingdomOfTrip(trip)].trick])) }} onLater={() => go(laterFor(running.word))} {...(camp && { onCamp: camp })} />
  }
  const tell = (command: TripCommand) => { const order: RpgCommand = { type: 'rpg/trip', road: trip.id, command }, reply = send(order); if (!reply.ok) setLine(reply.reason) }
  const name = (id: HeroineId) => person(id)?.short ?? person(id)?.name ?? nameOfStandIn(id)
  // The castle defended, as a siege at its own posts (docs/siege.md).
  if (trip.beat === 'crowned' && trip.attack?.now === 'coming' && trip.guard) {
    return <SiegeScreen siege={trip.guard} name={name} defence={{ held: DEFENDED.siegeHeld, letGo: DEFENDED.siegeLost.letGo }} onSiege={(command) => tell({ do: 'guarding', command })}
      onStone={() => { tell({ do: 'held-it' }); setLine(DEFENDED.held) }} onLetGo={() => tell({ do: 'let-the-gate-go' })} onHome={() => go('home')} />
  }
  if (trip.beat === 'siege' && trip.siege) {
    return <SiegeScreen siege={trip.siege} name={name} onSiege={(command) => tell({ do: 'siege', command })} onStone={() => tell({ do: 'to-the-throne' })} onLetGo={() => tell({ do: 'let-go' })} onHome={() => go('home')} />
  }
  if (trip.beat === 'throne') {
    return <ThroneRoom trip={trip} line={line} text={roadLine(roadLines, 'road/castle/throne', trip.road.seed) ?? CASTLE.throne.text} onHome={() => go('home')} onStone={() => { setLine(''); tell({ do: 'to-the-stone' }) }}
      onFace={() => { const order: RpgCommand = { type: 'rpg/road-fight', road: trip.id, fight: 'lieutenant', opening: 'face', ...(Object.keys(foes).length && { foes }) }, reply = send(order); if (!reply.ok) setLine(reply.reason) }} />
  }
  if (trip.beat === 'crowning') {
    // Its seat deals two kinds of Law, never one already in force in the kingdom while there are two left (docs/realm.md).
    const seat = seatOf(realmOf(rpg?.trips ?? {}, allFives), Number(/party\/(\d+)$/.exec(trip.id)?.[1]) || 1)?.seat ?? 1
    const offered = lawsFor(laws, lawsOffered(seat, lawsInForce(rpg?.trips ?? {}, kingdomOfTrip(trip))))
    return <Crowning party={trip.road.party} sheets={trip.road.sheets} laws={offered} name={name} onCrown={(law) => { entry.current = { place: 'town' }; said.current.add('town'); tell({ do: 'crown', law: law.id, ...(law.does && { kind: law.does }) }); setLine(`${CROWNING.done} · ${law.text}`) }} />
  }
  entry.current ??= entryOf(trip)
  const kind = lawKindOf(trip), lawLine = lawText(laws, trip.law) && [lawText(laws, trip.law), kind && `${LAW_WORDS[kind].name}: ${LAW_WORDS[kind].does}`].filter(Boolean).join(' · ')
  return <Walking key={trip.id} trip={trip} entry={entry.current} onEntry={(e) => { entry.current = e }} line={line} setLine={setLine} said={said.current} law={lawLine || undefined} roadLines={roadLines} />
}

const fightWon = (f: TripFight, below: BelowWords): string => (f === 'bout' ? '' : f === 'bridge' ? CASTLE.bridge.won : f === 'lieutenant' ? CASTLE.throne.won : f === 'defend' ? DEFENDED.held : f === 'winback' ? DEFENDED.wonBack : f in WON ? WON[f as RoadFight] : below.won[f as keyof BelowWords['won']])
const nameOfStandIn = (id: string) => { const s = STAND_INS.find((x) => x.id === id); return s ? `The ${s.way.charAt(0).toUpperCase()}${s.way.slice(1)}` : 'She' }

type Shown =
  | { on: 'pie' } | { on: 'talker' } | { on: 'charm' } | { on: 'fire' } | { on: 'inn' } | { on: 'plug' } | { on: 'kettle' } | { on: 'ladder' } | { on: 'gate' } | { on: 'supper' }
  | { on: 'person'; who: PersonId } | { on: 'growing'; from: 'fire' | 'inn' | 'kettle'; teacher?: true } | { on: 'shop'; home?: true } | { on: 'attack' }
interface Act { lines: readonly string[]; ticket?: string | null; bad?: boolean; then?: () => void }

function Walking({ trip, entry, onEntry, line, setLine, said, law, roadLines }: { trip: Trip; entry: Entry; onEntry: (e: Entry) => void; line: string; setLine: (s: string) => void; said: Set<string>; law: string | undefined; roadLines: RoadLines }) {
  const { send, go, settings, person, library, state, art, files } = useGame(), foes = useFoeSheets(library)
  const day = state<LifeState>('life')!
  const rpg = state<RpgState>('rpg'), telling = rpg?.telling ?? 'as-it-happened', tellIt = (t: TellingId) => { const order: RpgCommand = { type: 'rpg/telling', telling: t }; send(order) }
  // The kingdom's stores (docs/upkeep.md).
  const kept = state<StoresState>('stores')
  const designs = useMemo(() => roadPlaces(HUB, kingdomOfTrip(trip)), [trip.road.kingdom]) // eslint-disable-line react-hooks/exhaustive-deps -- a road's kingdom never changes
  const [here, setHere] = useState<Entry>(entry), [shown, show] = useState<Shown | null>(null), [act, setAct] = useState<Act | null>(null)
  const [townLines, setTownLines] = useState<TownLines>({})
  const stage = useRef<PlaceStage | null>(null), caught = useRef(false)
  const design = designs.find((d) => d.id === here.place)!, party = trip.road.party, sheets = trip.road.sheets, leader = leaderOf(trip)
  const town = trip.below?.town, cellar = trip.below?.cellar, floor = floorOf(here.place), kingdom = kingdomOfTrip(trip), folk = folkOf(kingdom, trip.road.wave), below = BELOW[ROADS[kingdom].trick]
  // The talker is her power's, whoever's side she's on, and her tip names the porter's type in this town as its wave turned it.
  const talker = roadPowers(trip.road).talker, porterType = peopleOf({ kingdom, ...(trip.road.wave && { wave: trip.road.wave }) }).porter.likes
  const name = (id: HeroineId) => person(id)?.short ?? person(id)?.name ?? nameOfStandIn(id)
  const wayOf = (id: HeroineId): Way => sheetOf(id, sheets).way, mannerOf = (id: HeroineId) => sheetOf(id, sheets).manner
  /** The pack's road line for this, the same one every time, or the game's own. */
  const told = (key: string, n: number, own: string): string => roadLine(roadLines, key, n) ?? own
  const busy = !!shown || !!act, [three] = useState(drawsIn3D)
  const [nearBy, setNearBy] = useState<string | null>(null), [bubble, setBubble] = useState<{ who: HeroineId; text: string } | null>(null)
  const walked = useRef<{ last: { x: number; z: number } | null; far: number; n: number }>({ last: null, far: 0, n: 0 })
  useEffect(() => { void readTownLines(library).then(setTownLines) }, [library])

  // Whoever's on this beat can be touched. The rest of the road is only somewhere to walk back through.
  const beatHere = here.place.startsWith('road-') ? 'road' : here.place === 'town' ? 'town' : here.place === 'gate' ? 'gate' : 'dungeon'
  // A crowned town's inn is the castle's home, and its notice board has the Law.
  const answers = (s: Standing) => beatHere === trip.beat || (s.who.kind === 'thing' && (s.who.thing === 'law' || (trip.beat === 'crowned' && s.who.thing === 'inn')))
  const standing = useMemo(() => standingIn(trip, here.place).map((s) => (answers(s) ? s : { ...s, quiet: true })), [trip, here.place, beatHere]) // eslint-disable-line react-hooks/exhaustive-deps
  const people = useMemo((): PlaceViewPerson[] => standing.map((s) => ({ id: s.id, spot: s.spot, name: nameOf(s), ...(s.quiet && { quiet: true }), ...(s.who.kind === 'foe' && { mark: '!' }) })), [standing])

  /** A crowned castle, the power back for it: said as soon as you're there, and never while you're away. */
  const attack = trip.beat === 'crowned' ? trip.attack : undefined
  useEffect(() => { if (attack && (attack.now === 'coming' || attack.now === 'let-go')) show({ on: 'attack' }) }, [attack?.now]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Somebody in the five says something as you come in, once a walk. */
  useEffect(() => {
    if (said.has(here.place)) return
    said.add(here.place)
    const by: ByWay | undefined = ARRIVING[here.place] ?? (here.place === 'town' ? ARRIVING_TOWN : floor ? below.arriving?.[floor] : undefined)
    // Whoever leads says it: swap the leader, and somebody else has something to say coming in.
    const who = leader
    // On the road itself the pack's line comes first, by her Manner.
    const own = ARRIVING[here.place] ? roadLine(roadLines, `road/arrive/${mannerOf(who)}`, said.size) : undefined
    if (own || by) setLine(`${name(who)}: ${own ?? by![wayOf(who)]}`)
  }, [here.place]) // eslint-disable-line react-hooks/exhaustive-deps

  const order = (command: RpgCommand) => send(command)
  const tell = (command: TripCommand): boolean => { const reply = order({ type: 'rpg/trip', road: trip.id, command }); if (!reply.ok) setLine(reply.reason); return reply.ok }
  const fight = (f: TripFight, opening: 'face' | 'behind' | 'caught') => {
    // Come back far stronger, and she waves the five through instead: her line, and the way's clear (docs/road.md, "Waved through").
    if (wavesThrough(trip, f, rpg?.level ?? 1)) { if (order({ type: 'rpg/road-fight', road: trip.id, fight: f, opening }).ok) setLine(WAVED[f as keyof typeof WAVED] ?? ''); return }
    const where = stage.current?.where
    onEntry({ place: here.place, ...(where ? { at: { x: where.x, z: where.z } } : here.through ? { through: here.through } : {}) })
    order({ type: 'rpg/road-fight', road: trip.id, fight: f, opening, ...(Object.keys(foes).length && { foes }) })
  }
  const enter = (e: Entry) => { setHere(e); onEntry(e) }

  // Somebody awake and watching sees you if you walk about in front of her, and then it's her move.
  useEffect(() => {
    if (busy) return
    caught.current = false
    const watch = window.setInterval(() => {
      const you = stage.current?.where
      if (!you || caught.current) return
      for (const s of standing) {
        if (s.quiet || s.who.kind !== 'foe' || !s.who.watchful) continue
        const spot = design.spots.find((p) => p.id === s.spot)!, look = { left: [-1, 0], right: [1, 0], front: [0, 1], back: [0, -1] }[spot.faces ?? 'front']
        const dx = you.x - (spot.x + 0.5), dz = you.z - (spot.z + 0.5), ahead = dx * look[0]! + dz * look[1]!
        if (ahead > 0.4 && Math.hypot(dx, dz) < 2.6) {
          caught.current = true
          setLine(NOTICED[s.who.fight as keyof typeof NOTICED] ?? '')
          fight(s.who.fight, 'caught')
          return
        }
      }
    }, 250)
    return () => window.clearInterval(watch)
  }, [busy, standing, design]) // eslint-disable-line react-hooks/exhaustive-deps

  // As you walk (docs/road.md, "Walking"): every few tiles one of the followers says something over her head, which never stops a move.
  useEffect(() => {
    const watch = window.setInterval(() => {
      const you = stage.current?.where
      if (!you) return
      const w = walked.current
      if (w.last) w.far += Math.hypot(you.x - w.last.x, you.z - w.last.z)
      w.last = { x: you.x, z: you.z }
      if (w.far >= BUBBLE_EVERY) { w.far = 0; const b = bubbleFor(party, leader, w.n++, wayOf); if (b) setBubble(b) }
    }, 250)
    return () => window.clearInterval(watch)
  }, [leader]) // eslint-disable-line react-hooks/exhaustive-deps
  // Within reach of somebody in town worth talking to (the place view says who), who in the five could help her shows before you've
  // said a word, and keeps up with the town as it changes.
  const near = useMemo(() => {
    const s = nearBy ? standing.find((x) => x.id === nearBy) : undefined
    if (!town || !s || s.quiet || s.who.kind !== 'person') return ''
    const helpers = couldHelp(town, s.who.person)
    return helpers.length ? COULD_HELP(folk[s.who.person].name, helpers.map(name)) : ''
  }, [nearBy, standing, town]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!bubble) return; const t = window.setTimeout(() => setBubble(null), BUBBLE_FOR); return () => window.clearTimeout(t) }, [bubble])

  function nameOf(s: Standing): string {
    if (s.who.kind === 'person') return folk[s.who.person].name
    if (s.who.kind === 'foe') return { toll: 'The toll gate', talker: 'An orc with an offer', cards: 'A card game', bout: 'The porter', shift: 'The day shift', nap: 'Two asleep on a chest', wade: 'The cellarmen', eel: below.boss, bridge: CASTLE.bridge.name, lieutenant: CASTLE.throne.nobody, defend: DEFENDED.defend, winback: DEFENDED.holders }[s.who.fight]
    return { pie: 'A pie', chest: 'A chest', fire: 'The campfire', inn: 'The inn', well: 'The well', hatch: 'The cellar hatch', ladder: 'The ladder', tap: below.tap.name, plug: below.plug.name, kettle: 'The kettle', gate: 'The castle’s gate', law: LAW.name }[s.who.thing]
  }

  function onTalk(id: string) {
    const s = standing.find((x) => x.id === id)
    if (!s || s.quiet || busy) return
    const { who } = s
    if (who.kind === 'foe') {
      if (who.fight === 'talker' && trip.road.talker === 'there' && !wavesThrough(trip, 'talker', rpg?.level ?? 1)) return show({ on: 'talker' })
      const spot = design.spots.find((p) => p.id === s.spot)!, you = stage.current?.where ?? { x: spot.x + 0.5, z: spot.z + 1.5 }
      return fight(who.fight, openingOf({ foe: { x: spot.x + 0.5, z: spot.z + 0.5 }, faces: spot.faces ?? 'front', her: you, asleep: who.asleep }))
    }
    if (who.kind === 'person') {
      if (!town) return
      if (town.errand && who.person === 'guard') { tell({ do: 'town', command: { do: 'hand-over' } }); return setAct({ lines: handedOf(town.kingdom), ticket: got(peopleOf(town).mum.deals.summoner!.prize) }) }
      if (!town.met.includes(who.person)) tell({ do: 'town', command: { do: 'meet', who: who.person } })
      return show({ on: 'person', who: who.person })
    }
    switch (who.thing) {
      case 'pie': return show({ on: 'pie' })
      case 'fire': return show({ on: 'fire' })
      case 'inn': return show({ on: 'inn' })
      case 'plug': return show({ on: 'plug' })
      case 'kettle': return show({ on: 'kettle' })
      case 'ladder': return show({ on: 'ladder' })
      case 'gate': return show({ on: 'gate' })
      case 'chest':
        if (floor) { if (!cellar?.won.includes('nap')) return setLine(NAPPING); if (tell({ do: 'cellar', command: { do: 'open-chest' } })) setAct({ lines: [CELLAR_CHEST], ticket: '+30 gold · a stout' }); return }
        if (tell({ do: 'road', command: { do: 'open-chest' } })) setAct({ lines: [CHEST], ticket: '+40 gold' })
        return
      case 'law': return setLine(`${LAW.says} ${law ?? ''}`)
      case 'tap': if (tell({ do: 'cellar', command: { do: 'turn-tap' } })) setLine(below.tap.done); return
      case 'well': if (tell({ do: 'town', command: { do: 'dig' } })) setAct({ lines: [DUG], ticket: `+${STASH_GOLD} gold` }); return
      case 'hatch':
        if (!town?.key) return setLine(CELLAR_SHUT)
        if (tell({ do: 'down' })) enter({ place: 'cellar-1' })
        return
    }
  }

  function onDoor(door: PlaceDoor) {
    if (busy) return
    const to = { place: door.to.place, through: door.to.door }
    if (door.to.place === HUB) return go('home')
    if (here.place === 'gate') return setLine('The way back down can wait.')
    // Nobody walks past whoever's in the way until she's settled.
    const screen = /^road-([12])$/.exec(here.place)?.[1]
    if (screen && door.id === 'on' && trip.beat === 'road' && !wayOnFrom(trip.road, Number(screen))) return setLine(screen === '1' ? 'Somebody’s asleep on the toll gate. On *top* of it.' : '“Ahem,” says the orc. “This is my road.”')
    if (here.place === 'road-3' && door.id === 'town' && trip.beat === 'road' && !tell({ do: 'arrive' })) return
    const next = floorOf(door.to.place)
    if (floor && next && !tell({ do: 'cellar', command: { do: 'go', floor: next } })) return
    if (door.id === 'out' && !tell({ do: 'out' })) return
    enter(to)
  }

  /** Somebody in town tries, and it's acted out. */
  function attempt(who: PersonId, her: HeroineId, way: Way, how: How) {
    if (!town) return
    const deal = peopleOf(town)[who].deals[way]!
    if (how === 'properly' && deal.properly === 'bout') { show(null); if (tell({ do: 'step-up', her })) fight('bout', 'face'); return }
    const c: TownCommand = { do: 'try', who, her, way, how }
    if (townRefusal(town, c)) return
    const after = townStep(town, c), worked = how === 'properly' || after.done.includes(townDeed(who, way)), errand = how === 'properly' && deal.properly === 'favour'
    const words = folk[who].ways[way]!, own = (how === 'properly' ? words.properly : [...words.cheekily, worked ? words.works : words.fails]).filter(Boolean)
    const lines = (townLinesFor(townLines, who, ACTIONS[way], how === 'properly' ? 'proper' : worked ? 'cheeky' : 'refused') ?? own).map((l) => l.replaceAll('{her}', name(her)))
    const ticket = errand ? 'A hot pie, for the guard' : worked ? got(deal.prize) : after.scandal > town.scandal ? `Scandal +1 · ${SCANDAL[after.scandal]}` : null
    if (!tell({ do: 'town', command: c })) return
    show(null)
    setAct({ lines, ticket, bad: !worked, ...(!worked && after.scandal > town.scandal && { then: () => setAct({ lines: [TALK[after.scandal]!] }) }) })
  }

  const patch = () => {
    if (!trip.below) return
    const healer = party.find((id) => wayOf(id) === 'healer') ?? party.find((id) => town?.sashes[id] === 'healer'), done = patchUp(trip.below, rpg?.level)
    if (!done) return setLine(party.every((id) => healthOf(trip.below!, id, rpg?.level) >= 0.9) ? FINE : SPENT)
    if (tell({ do: 'cellar', command: { do: 'patch-up' } })) setLine(patched(healer ? name(healer) : 'Somebody', done.mends, done.ate))
  }

  const gold = town?.gold ?? trip.road.gold, title = { road: 'The road', town: 'The town', dungeon: `${below.place} · floor ${floor ?? 1}`, gate: GATE.title }[beatHere]
  const doorName = (d: PlaceDoor) => (d.to.place === HUB ? 'Home' : d.to.place === 'town' ? 'The town' : d.to.place === 'gate' ? 'Out' : /^cellar/.test(d.to.place) ? (d.id === 'up' ? 'Up' : 'Down') : here.place === 'town' ? 'The road' : d.id === 'back' ? 'Back' : 'On')
  // Who leads, and a tap to swap her (docs/road.md, "Walking"): on the screen's left edge, or among the buttons with nothing drawn.
  const leads = <div className="qr-leads" role="group" aria-label={LEADS.label}>
        {party.map((id) => <button key={id} type="button" className="ue-button" aria-pressed={id === leader}
          onClick={() => {
            if (id === leader) return
            // The place view walks in again as her: from where the five stand, not the door they came by.
            const where = stage.current?.where
            if (where) setHere({ place: here.place, at: { x: where.x, z: where.z } })
            tell({ do: 'lead', her: id })
          }}>{name(id)}</button>)}
      </div>
  // The four behind walk in line, the bubble's over whoever says it, one button says what it'll do, and the pin and the road map find
  // the way (docs/road.md, "Walking").
  const followers = useMemo(() => followersOf(party, leader), [party, leader])
  const pin = pinFor(trip, here.place), seen = seenOn(trip, said, here.place)
  return (
    <div className="qr" data-place={here.place} data-three={three || undefined}>
      {three
        ? <PlaceView place={design} title={title} walker={leader} people={people} kits={kits} part="day" still={settings.still} busy={busy} stage={stage}
          figures={async id => {
            if (!party.includes(id)) return figureOf(standing.find(s => s.id === id)?.who ?? { kind: 'thing', thing: 'chest' })
            return await walkingFigure({ art, files }, day, id) ?? figureOf({ kind: 'heroine', id, colour: person(id)?.colour })
          }}
          followers={followers} bubble={bubble && { who: bubble.who, text: bubble.text.replaceAll('*', '') }} stick
          actionName={(t) => { if ('door' in t) return doorName(t.door); const s = standing.find((x) => x.id === t.person); return s ? buttonFor(s, trip, rpg?.level ?? 1) : BUTTON.talk }}
          {...(pin && { pin })} mapped={{ places: designs, seen, here: here.place }} onNear={setNearBy}
          {...(here.through && { through: here.through })} {...(here.at && { at: here.at })}
          doorName={doorName} onDoor={onDoor} onTalk={onTalk} />
        : <FlatPlace place={design} title={title} people={people} doorName={doorName} onTalk={onTalk} onDoor={onDoor}>{!busy && leads}</FlatPlace>}
      <div className="qr-hud">
        <p><b>{title}</b> · Crown {rpg?.level ?? 1} · {gold} gold{town && trip.beat === 'town' && ` · ${SCANDAL[town.scandal]}`}{trip.beat === 'crowned' && ` · ${LAW.crowned}`}
          {' · '}{UPKEEP_WORDS.hud(daysLeft(kept), haveOf(kept, 'materials'))}{trip.hungry ? ` · ${UPKEEP_WORDS.hungry}` : ''}{isWorn(rpg?.wear) ? ` · ${UPKEEP_WORDS.worn}` : ''}</p>
        {trip.resting && !trip.supper && haveOf(kept, 'rations') >= UPKEEP.supper.rations && <button type="button" className="ue-button" disabled={busy} onClick={() => show({ on: 'supper' })}>{UPKEEP_WORDS.supper}</button>}
        {beatHere === 'dungeon' && trip.beat === 'dungeon' && <button type="button" className="ue-button" disabled={busy} onClick={patch}>Patch up</button>}
        <button type="button" className="ue-button" disabled={busy} onClick={() => go('home')}>Home</button>
      </div>
      {three && !busy && leads}
      {near && !busy && <p className="qr-near" role="status">{near}</p>}
      {!three && bubble && !busy && <p className="qr-bubble" aria-live="polite">{name(bubble.who)}: {loud(bubble.text)}</p>}
      {line && !busy && <p className="qr-line" role="status" onClick={() => setLine('')}>{loud(line)}</p>}
      {act && <Acted lines={act.lines} ticket={act.ticket ?? null} bad={!!act.bad} onDone={() => { const then = act.then; setAct(null); then?.() }} />}
      {shown?.on === 'pie' && (
        <Paper title={PIE.title} text={PIE.text} says={party.map((id, i) => ({ who: name(id), text: told(`road/idea/${mannerOf(id)}`, i, PIE.votes[wayOf(id)]) }))}>
          <button type="button" className="ue-button" data-main onClick={() => { tell({ do: 'road', command: { do: 'take-pie' } }); show(null); setLine(PIE.took) }}>{PIE.take}</button>
          <button type="button" className="ue-button" onClick={() => { tell({ do: 'road', command: { do: 'leave-pie' } }); show(null); setLine(PIE.left) }}>{PIE.leave}</button>
        </Paper>
      )}
      {shown?.on === 'talker' && (
        <Paper title={TALKER.titleOf(talker)} text={talkerLine(roadLines, talker, 'offer', trip.road.seed) ?? TALKER.text} onClose={() => show(null)}>
          <button type="button" className="ue-button" disabled={gold < TALKER_RULES.price} onClick={() => { if (tell({ do: 'road', command: { do: 'pay' } })) { show(null); setAct({ lines: [talkerLine(roadLines, talker, 'paid', trip.road.seed) ?? TALKER.paid(porterType)] }) } }}>{TALKER.pay(TALKER_RULES.price)}</button>
          <button type="button" className="ue-button" onClick={() => show({ on: 'charm' })}>{TALKER.flirt}</button>
          <button type="button" className="ue-button" data-main onClick={() => { show(null); fight('talker', 'face') }}>{TALKER.fight}</button>
        </Paper>
      )}
      {shown?.on === 'charm' && (
        <Paper title={TALKER.who} onClose={() => show({ on: 'talker' })}>
          {party.map((her) => <button key={her} type="button" className="ue-button" onClick={() => {
            // The rules roll it the same way, from the road's seed and who went.
            const works = talkerComesOff(trip.road, her)
            if (!tell({ do: 'road', command: { do: 'flirt', her } })) return
            show(null)
            setAct(works ? { lines: [talkerLine(roadLines, talker, 'charmed', trip.road.seed) ?? TALKER.charmed(porterType)] } : { lines: [talkerLine(roadLines, talker, 'cross', trip.road.seed) ?? TALKER.cross], bad: true, then: () => fight('talker', 'caught') })
          }}>{name(her)} · {talkerOdds(trip.road, her)}%</button>)}
        </Paper>
      )}
      {shown?.on === 'supper' && <Supper party={party} name={name} onClose={() => show(null)} onSupper={(pair) => { const reply = order({ type: 'rpg/supper', road: trip.id, with: pair }); show(null); if (!reply.ok) setLine(reply.reason) }} />}
      {shown?.on === 'fire' && (
        <Paper title={FIRE.title} text={FIRE.opens} says={party.map((id, i) => ({ who: name(id), text: told(`road/fire/${mannerOf(id)}`, i, FIRE.says[wayOf(id)]) }))} after={FIRE.closes}>
          <Telling now={telling} onTell={tellIt} />
          <button type="button" className="ue-button" onClick={() => show({ on: 'growing', from: 'fire' })}>{GROWING.open}</button>
          <Sashes party={party} name={name} wayOf={wayOf} worn={trip.road.sashes ?? {}} note={FIRE.sashes} onSash={(way, her) => tell({ do: 'road', command: { do: 'sash', way, her } })} />
          <button type="button" className="ue-button" data-main onClick={() => { tell({ do: 'road', command: { do: 'sit-down' } }); show(null) }}>{FIRE.go}</button>
        </Paper>
      )}
      {shown?.on === 'person' && town && (
        <Townswoman town={town} who={shown.who} name={name} greeting={GREETED[wayOf(leader)](folk[shown.who].name, name(leader))} onTry={(her, way, how) => attempt(shown.who, her, way, how)} onClose={() => show(null)} />
      )}
      {shown?.on === 'person' && shown.who === 'smith' && town && (
        <div className="qr-shop"><button type="button" className="ue-button" data-main onClick={() => show({ on: 'shop' })}>{INN.shop}</button></div>
      )}
      {shown?.on === 'shop' && town && rpg && (
        <Shop town={town} rpg={rpg} {...(shown.home && { home: true })} onClose={() => show(null)}
          onBuy={(good) => tell({ do: 'town', command: { do: 'buy', good } })}
          onCharm={(charm) => { const reply = order({ type: 'rpg/buy-charm', road: trip.id, charm }); if (!reply.ok) setLine(reply.reason) }}
          name={name} onForge={(kind, pay, together) => { const reply = order({ type: 'rpg/forge', road: trip.id, kind, ...(pay && { with: pay }), ...(together && { together }) }); if (!reply.ok) setLine(reply.reason) }}
          stores={{ rations: haveOf(kept, 'rations'), materials: haveOf(kept, 'materials') }}
          onProvision={(store) => { const reply = order({ type: 'rpg/provision', road: trip.id, [store]: 1 }); if (!reply.ok) setLine(reply.reason) }}
          onMend={() => { const reply = order({ type: 'rpg/mend', road: trip.id }); if (!reply.ok) setLine(reply.reason) }} />
      )}
      {shown?.on === 'inn' && town && (
        <Paper title={INN.title} text={INN.text} onClose={() => show(null)}>
          <ul className="qr-cracks">{cracksIn(kingdomOfTrip(trip)).map((c) => <li key={c}>{town.cracks.includes(c) ? <><b>{crackSaid(c).name}</b> · {crackSaid(c).does}</> : <i>{crackSaid(c).heard}</i>}</li>)}</ul>
          {trip.beat === 'crowned' && <>
            <p className="qr-shelf">{HOME_WORDS.title}</p>
            <p className="qr-note">{told('road/castle/home', trip.road.seed, HOME_WORDS.text)}</p>
            {(kept as KingdomState | undefined)?.stewards?.[trip.id] && <p className="qr-note" role="note">{told('road/castle/steward', trip.road.seed, UPKEEP_WORDS.word(name((kept as KingdomState).stewards![trip.id]!)))}</p>}
            <button type="button" className="ue-button" data-main onClick={() => show({ on: 'growing', from: 'inn', teacher: true })}>{HOME_WORDS.teacher}</button>
            <button type="button" className="ue-button" onClick={() => show({ on: 'shop', home: true })}>{HOME_WORDS.shop}</button>
          </>}
          {trip.beat === 'town' && <button type="button" className="ue-button" disabled={!town.scandal || town.gold < roundPrice(town)} onClick={() => { if (tell({ do: 'town', command: { do: 'round' } })) { show(null); setAct({ lines: [INN.rounded] }) } }}>{INN.round} · {roundPrice(town)} gold</button>}
          {trip.beat === 'town' && town.scandal >= 3 && <button type="button" className="ue-button" onClick={() => { if (tell({ do: 'town', command: { do: 'wash-up' } })) { show(null); setAct({ lines: [INN.washed] }) } }}>{INN.wash}</button>}
          <button type="button" className="ue-button" onClick={() => show({ on: 'growing', from: 'inn' })}>{GROWING.open}</button>
          <Sashes party={party} name={name} wayOf={wayOf} worn={town.sashes} onSash={(way, her) => tell({ do: 'town', command: { do: 'sash', way, her } })} />
        </Paper>
      )}
      {shown?.on === 'plug' && (
        <Paper title={below.plug.title} text={below.plug.text} says={party.map((id) => ({ who: name(id), text: below.plug.votes[wayOf(id)] }))}>
          <button type="button" className="ue-button" onClick={() => { tell({ do: 'cellar', command: { do: 'pull-plug' } }); show(null); setLine(below.plug.pulled) }}>{below.plug.pull}</button>
          <button type="button" className="ue-button" data-main onClick={() => { tell({ do: 'cellar', command: { do: 'leave-plug' } }); show(null); setLine(below.plug.left) }}>{below.plug.leave}</button>
        </Paper>
      )}
      {shown?.on === 'kettle' && (
        <Paper title={below.kettle.title} text={below.kettle.opens} says={party.map((id) => ({ who: name(id), text: below.kettle.says[wayOf(id)] }))} after={below.kettle.closes}>
          <Telling now={telling} onTell={tellIt} />
          <button type="button" className="ue-button" onClick={() => show({ on: 'growing', from: 'kettle' })}>{GROWING.open}</button>
          {town && <Sashes party={party} name={name} wayOf={wayOf} worn={town.sashes} note={FIRE.sashes} onSash={(way, her) => tell({ do: 'cellar', command: { do: 'sash', way, her } })} />}
          <button type="button" className="ue-button" data-main onClick={() => { tell({ do: 'cellar', command: { do: 'sit-down' } }); show(null) }}>{below.kettle.go}</button>
        </Paper>
      )}
      {shown?.on === 'growing' && rpg && (
        <Growing party={party} sheets={sheets} {...(town && { sashes: town.sashes })} rpg={rpg} name={name} {...(shown.teacher && { teacher: true })}
          onLearn={(her, way, skill) => { const reply = order({ type: 'rpg/learn', her, way, skill, road: trip.id, ...(shown.teacher && { at: trip.id }) }); if (!reply.ok) setLine(reply.reason) }}
          onWear={(her, way, habits) => { const reply = order({ type: 'rpg/wear', her, way, habits, road: trip.id }); if (!reply.ok) setLine(reply.reason) }}
          onCharms={(her, charms) => { const reply = order({ type: 'rpg/charms', her, charms }); if (!reply.ok) setLine(reply.reason) }}
          onClose={() => show({ on: shown.from })} />
      )}
      {shown?.on === 'attack' && attack?.now === 'coming' && (
        <Paper title={DEFENDED.title} text={attack.losses.defend ? DEFENDED.again : told('road/castle/defended', trip.road.seed, DEFENDED.text)}>
          <Ledger kept={kept} />
          <button type="button" className="ue-button" data-main onClick={() => { show(null); tell({ do: 'guard' }) }}>{DEFENDED.wall}</button>
          {!!attack.losses.defend && <>
            <p className="qr-note">{DEFENDED.letGoNote}</p>
            <button type="button" className="ue-button" onClick={() => { tell({ do: 'let-the-gate-go' }) }}>{DEFENDED.letGo}</button>
          </>}
          <button type="button" className="ue-button" onClick={() => show(null)}>{DEFENDED.later}</button>
        </Paper>
      )}
      {shown?.on === 'attack' && attack?.now === 'let-go' && (
        <Paper title={DEFENDED.title} text={told('road/castle/lost', trip.road.seed, DEFENDED.lost)}>
          <button type="button" className="ue-button" data-main onClick={() => { show(null); fight('winback', 'face') }}>{DEFENDED.winBack}</button>
          <button type="button" className="ue-button" onClick={() => show(null)}>{DEFENDED.later}</button>
        </Paper>
      )}
      {shown?.on === 'ladder' && (
        <Paper title={LADDER.title} text={LADDER.text}>
          <button type="button" className="ue-button" data-main onClick={() => { if (tell({ do: 'up' })) { show(null); enter({ place: 'town', at: { x: 3.5, z: 9.5 } }); setLine(DOWN_AGAIN) } }}>{LADDER.go}</button>
          <button type="button" className="ue-button" onClick={() => show(null)}>{LADDER.stay}</button>
        </Paper>
      )}
      {shown?.on === 'gate' && (
        <Paper title={GATE.title} text={GATE.text} onClose={() => show(null)}>
          <ul className="qr-cracks">{trip.below && trip.below.town.cracks.length + (trip.below.cellar.won.includes('eel') ? 1 : 0) > 0
            ? [...cracksIn(kingdomOfTrip(trip)).filter((c) => trip.below!.town.cracks.includes(c)).map((c) => <li key={c}><b>{crackSaid(c).name}</b> · {crackSaid(c).does}</li>), ...(trip.below.cellar.won.includes('eel') ? [<li key="below"><b>The way in from below</b> · The brewery comes up under the throne</li>] : [])]
            : <li>{GATE.none}</li>}</ul>
          {trip.beat === 'gate' && !beaten(trip, 'bridge') && <>
            <p className="qr-note">{told('road/castle/drawbridge', trip.road.seed, CASTLE.bridge.barred)}</p>
            {partsOf(trip).filter((p): p is keyof typeof CASTLE.bridge.cracks => p in CASTLE.bridge.cracks).map((p) => <p key={p} className="qr-note">{CASTLE.bridge.cracks[p]}</p>)}
          </>}
          {trip.beat === 'gate' && beaten(trip, 'bridge') && !trip.siege && <Ledger kept={kept} />}
          {trip.beat === 'gate' && beaten(trip, 'bridge') && <button type="button" className="ue-button" data-main onClick={() => { show(null); tell({ do: 'besiege' }) }}>{GATE.siege}</button>}
          <button type="button" className="ue-button" onClick={() => go('home')}>{GATE.home}</button>
        </Paper>
      )}
    </div>
  )
}
