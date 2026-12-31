// docs/realm.md, "The Crown's table". The realm as the save has it: each kingdom's ten districts, whose road each seat is on and how
// far it's got, a crowned castle's Law, siege and defence, the strongholds, and the crowns still waiting in the Empty Crown. The rules
// read it from the trips (`realmOf`); this only shows it. The hall's table opens it, and the menu's map shows the same list.
import { useEffect, useMemo, useState } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { calendarOf, dateOf, plainName, ready, type LifeState } from '@luismlorenzana/uma-life'
import {
  dailyUpkeep, districtId, envoyOf, FACILITIES, GATHER, kingdomOf, kingdomOfTrip, postStatus, QUEST_STORES, realmOf, REALM_ORDER, ROTA,
  type KingdomCommand, type KingdomState, type Ask, type Facility, type Kingdom, type PromiseKind, type Realm, type RealmFive, type RealmSeat, type RpgCommand, type RpgState, type Trip,
} from '@quest/rules/battle'
import { partiesOf } from '../chapters/routes'
import { LAW_WORDS, lawText, readLaws, type Law } from '../road/laws'
import { CHARM_WORDS, FORGE_WORDS } from '../road/words-town'
import { UPKEEP_WORDS } from '../road/words-upkeep'
import { sceneLines } from '../road/lines'
import './world.css'

export const REALM_WORDS = {
  title: 'The Crown’s table',
  crowns: (n: number) => `${n} crowns wait in the Empty Crown`,
  five: (n: number) => `Five ${n}`,
  nobody: 'No five yet',
  waiting: 'Waiting',
  beats: { road: 'On the road', town: 'In town', dungeon: 'Below', gate: 'At the gate', siege: 'Under siege', throne: 'In the throne room', crowning: 'At the seal-stone' },
  crowned: 'Crowned',
  letGo: 'siege let go',
  defence: { coming: 'They’ll be back', held: 'Held', 'won-back': 'Won back' },
  keeps: { outer: 'Border keep · held', inner: 'Court keep · held' },
} as const

/** The fives the pack has, by number and kingdom; the canon's layout until it answers. */
function useRealm(): Realm {
  const { library, state } = useGame(), trips = state<RpgState>('rpg')?.trips
  const [fives, setFives] = useState<RealmFive[] | undefined>()
  useEffect(() => {
    let live = true
    void partiesOf(library).then((parties) => { if (live && parties.length) setFives(parties.map((p) => ({ number: p.number, kingdom: kingdomOf(p.home) }))) }).catch(() => {})
    return () => { live = false }
  }, [library])
  return useMemo(() => realmOf(trips ?? {}, fives), [trips, fives])
}
/** The pack's laws, read once, for a crowned castle's words. */
function useLaws(): Law[] {
  const { library } = useGame(), [laws, setLaws] = useState<Law[]>([])
  useEffect(() => { let live = true; void readLaws(library).then((l) => { if (live) setLaws(l) }); return () => { live = false } }, [library])
  return laws
}
export const seatLine = (seat: RealmSeat, law: string | undefined): string => {
  const w = REALM_WORDS
  if (seat.is === 'waiting') return seat.five === null ? w.nobody : w.waiting
  if (seat.is === 'road') return w.beats[seat.beat]
  return [w.crowned + (seat.siege === 'let-go' ? ` (${w.letGo})` : ''), law, seat.kind && LAW_WORDS[seat.kind].name, w.defence[seat.defence]].filter(Boolean).join(' · ')
}

/** One kingdom's ten districts, with tabs for the five kingdoms. */
export function RealmList() {
  const { place } = useGame(), realm = useRealm(), laws = useLaws()
  const [selected, select] = useState(0)
  const kingdom = realm.kingdoms[selected]!
  const title = (id: string) => place(id)?.name ?? plainName(id)
  return <div className="qw-coast">
    <nav aria-label="Courts">{REALM_ORDER.map((k, i) => <button key={k} type="button" aria-pressed={i === selected} onClick={() => select(i)}>{title(`court-${i + 1}`)}</button>)}</nav>
    <div>
      <h3>{title(`academy-${selected + 1}`)}</h3>
      <ol className="qw-realm">
        {kingdom.seats.map((seat) => <li key={seat.district} data-is={seat.is}>
          <b>{place(districtId(kingdom.kingdom, seat.district))?.name ?? seat.district}</b>{' '}
          {seat.five !== null && <span>{REALM_WORDS.five(seat.five)} · </span>}{seatLine(seat, seat.is === 'crowned' ? lawText(laws, seat.law) : undefined)}
        </li>)}
        {kingdom.keeps.map((keep) => <li key={keep.district} data-is="held"><b>{place(districtId(kingdom.kingdom, keep.district))?.name ?? keep.district}</b> {REALM_WORDS.keeps[keep.side]}</li>)}
      </ol>
    </div>
  </div>
}
export function CrownsLeft() {
  return <p className="qw-crowns">{REALM_WORDS.crowns(useRealm().crowns)}</p>
}

/** The courts at the table (docs/realm.md, "The courts"): the game's own words until the story writes the envoys' lines. */
export const ENVOY_WORDS = {
  from: (court: string) => `An envoy from ${court}`,
  none: 'Nobody’s waiting at the table this week.',
  promises: {
    'every-crack': 'open every crack in its town', 'no-post-falls': 'let no post fall in its siege', 'talker-unfought': 'settle with its talker without a fight',
    'cards-alone': 'leave its card game be', 'guest-on-walls': 'bring a guest to its walls',
  } satisfies Record<PromiseKind, string>,
  ask: (a: Ask): string => a.kind === 'claim' ? ('gold' in a ? `Her court is owed a favour, and asks for it back: ${a.gold} gold from the next road in its kingdom.` : `Her court is owed a favour, and asks for it back: ${a.materials} materials from the kingdom’s stores.`)
    : a.kind === 'promise' ? `Her court asks a promise of the next road in its kingdom: ${ENVOY_WORDS.promises[a.promise]}. Kept, it sends a charm.`
      : a.gift === 'gold' ? `Her court offers ${a.gold} gold for the next road in its kingdom.`
        : a.gift === 'grade' ? `Her court offers the armoury ${a.grades > 1 ? `${a.grades} grades` : 'a grade'}: ${FORGE_WORDS[a.grade]}.`
          : a.gift === 'charm' ? `Her court offers ${a.charms > 1 ? `${a.charms} of a charm` : 'a charm'}: ${CHARM_WORDS[a.charm].name}.`
            : a.gift === 'rations' ? `Her court offers ${a.rations} rations for the kingdom’s stores.` : `Her court offers ${a.materials} materials for the kingdom’s stores.`,
  yes: { help: 'Accept', claim: 'Grant it', promise: 'Promise' },
  no: { help: 'No, thank you', claim: 'Not now', promise: 'Not this time' },
  owed: (court: string) => `${court} is owed a favour.`,
  promised: (court: string, promise: PromiseKind) => `Promised to ${court}: ${ENVOY_WORDS.promises[promise]}.`,
  kept: (court: string) => `${court} sends a charm for a promise kept.`,
  broken: (court: string) => `A promise to ${court} wasn’t kept. Nothing’s lost.`,
} as const

/** The pack's envoys' lines (`envoy/<help|claim|promise>/<n>`, told), by the kind of ask: they come before the ask's own words. */
function useEnvoyLines(): Partial<Record<Ask['kind'], string[]>> {
  const { library } = useGame(), [lines, setLines] = useState<Partial<Record<Ask['kind'], string[]>>>({})
  useEffect(() => {
    let live = true
    void (async () => {
      const rows = (await library.list('envoy').catch(() => [])).filter((r) => /^envoy\/(help|claim|promise)\/\d+$/.test(r.id))
      const found: Partial<Record<Ask['kind'], string[]>> = {}
      for (const row of rows) {
        const kind = row.id.split('/')[1] as Ask['kind'], line = sceneLines((await library.find(row.id, 'scene').catch(() => undefined))?.data)[0]
        if (line) (found[kind] ??= []).push(line)
      }
      if (live) setLines(found)
    })()
    return () => { live = false }
  }, [library])
  return lines
}

/** This week's envoy, her ask, and what's owed and promised. */
export function Envoy() {
  const { state, place, send } = useGame(), rpg = state<RpgState>('rpg'), life = state<LifeState>('life')
  const [said, say] = useState(''), told = useEnvoyLines()
  if (!life) return null
  const week = Math.floor((life.day - dateOf('quest', life.day).weekday) / calendarOf('quest').weekdays.length)
  const envoy = envoyOf(rpg?.courts, rpg?.trips, week), courts = rpg?.courts
  const name = (k: Kingdom) => { const id = `court-${REALM_ORDER.indexOf(k) + 1}`; return place(id)?.name ?? plainName(id) }
  const answer = (yes: boolean) => { const c: RpgCommand = { type: 'rpg/court', week, yes }, reply = send(c); say(reply.ok ? '' : reply.reason) }
  const notes = [
    ...(courts?.settled ? [courts.settled.kept ? ENVOY_WORDS.kept(name(courts.settled.court)) : ENVOY_WORDS.broken(name(courts.settled.court))] : []),
    ...(courts?.owed ?? []).map((k) => ENVOY_WORDS.owed(name(k))),
    ...Object.entries(courts?.promises ?? {}).map(([k, p]) => ENVOY_WORDS.promised(name(k as Kingdom), p!.promise)),
  ]
  return <section className="qw-envoy" aria-label="The courts">
    {envoy ? <>
      <h3>{ENVOY_WORDS.from(name(envoy.court))}</h3>
      {told[envoy.ask.kind]?.length ? <p>{told[envoy.ask.kind]![envoy.week % told[envoy.ask.kind]!.length]}</p> : null}
      <p>{ENVOY_WORDS.ask(envoy.ask)}</p>
      <div className="qw-envoy-answers">
        <button type="button" data-main onClick={() => answer(true)}>{ENVOY_WORDS.yes[envoy.ask.kind]}</button>
        <button type="button" onClick={() => answer(false)}>{ENVOY_WORDS.no[envoy.ask.kind]}</button>
      </div>
    </> : rpg?.trips && Object.keys(rpg.trips).length ? <p>{ENVOY_WORDS.none}</p> : null}
    {said && <p role="alert">{said}</p>}
    {notes.length > 0 && <ul>{notes.map((n) => <li key={n}>{n}</li>)}</ul>}
  </section>
}

/** A crowned castle's five facilities and who keeps each (docs/upkeep.md, "Posts"): a picker of its own five who hold no other post, and
 * how each stands: her day, her day of rest, or dark for want of its store. */
export function CastlePosts({ castle, kept, name, order }: { castle: Trip; kept: KingdomState; name: (id: string) => string; order: (c: KingdomCommand) => void }) {
  const w = UPKEEP_WORDS, held = new Set([...Object.values(kept.stewards ?? {}), ...Object.values(kept.posts ?? {}).flatMap((p) => Object.values(p))])
  const line = (f: Facility) => {
    const p = postStatus(kept, castle.id, f)
    if (!p) return ''
    return p.status === 'resting' ? w.restingDay : p.status === 'dark' ? w.dark(w[ROTA.draws[f]].name) : w.on(p.day, ROTA.on)
  }
  return <ul className="qw-posts">{FACILITIES.map((f) => {
    const her = kept.posts?.[castle.id]?.[f], free = castle.road.party.filter((id) => id === her || (!held.has(id) && !(kept.resting?.[id] ?? 0)))
    return <li key={f} data-status={postStatus(kept, castle.id, f)?.status ?? 'empty'}>
      <label><span>{w.facility[f]}</span>
        <select aria-label={w.postOf(w.facility[f])} value={her ?? ''} onChange={(e) => order({ type: 'stores/post', castle: castle.id, facility: f, her: e.target.value || null })}>
          <option value="">{w.nobody}</option>
          {free.map((id) => <option key={id} value={id}>{name(id)}</option>)}
        </select>
      </label>
      {her && <i>{line(f)}</i>}
    </li>
  })}</ul>
}

/** The kingdom's stores at the table (docs/upkeep.md, "Gathering"): what's in, what's ready, one action to gather it, what each day takes,
 * and each crowned castle's steward, caravan and posts. */
export function KingdomStores() {
  const { state, send, person } = useGame(), kept = state<KingdomState>('stores'), rpg = state<RpgState>('rpg')
  const [said, say] = useState('')
  if (!kept) return null
  const w = UPKEEP_WORDS, waiting = ready(kept, QUEST_STORES).amounts, castles = Object.values(rpg?.trips ?? {}).filter((t) => t.beat === 'crowned')
  const name = (id: string) => person(id)?.name ?? 'Someone'
  const order = (c: KingdomCommand) => { const reply = send(c as never); say(reply.ok ? '' : reply.reason) }
  const upkeep = dailyUpkeep(kept, castles.length), daily = w.daily(upkeep.garrisons, upkeep.rations, upkeep.materials)
  return <section className="qw-envoy" aria-label={w.stores}>
    <h3>{w.stores}</h3>
    <p>{w.hud(Math.floor(kept.have.rations ?? 0), kept.have.materials ?? 0)} · {w.seed(kept.seed ?? 0)}</p>
    {daily && <p>{daily}</p>}
    {kept.hungry ? <p role="status">{w.hungryGarrisons(kept.hungry)}</p> : null}
    <div className="qw-envoy-answers">
      <span>{(waiting.rations ?? 0) + (waiting.materials ?? 0) > 0 ? w.ready(waiting.rations ?? 0, waiting.materials ?? 0) : w.nothingReady}</span>
      <button type="button" data-main disabled={(waiting.rations ?? 0) + (waiting.materials ?? 0) === 0 && !kept.away.some((a) => a.days >= GATHER.caravan.days)} onClick={() => order({ type: 'stores/gather' })}>{w.gather}</button>
    </div>
    {!castles.length ? <p>{w.noCastles}</p> : <ul>{castles.map((t) => {
      const steward = kept.stewards?.[t.id], away = steward && kept.away.find((a) => a.who.includes(steward))
      return <li key={t.id}>
        <b>{REALM_WORDS.five(Number(/(\d+)$/.exec(t.id)?.[1]))}</b>{' '}
        {steward ? <>{w.stewardOf(name(steward))}{' '}
          {away ? <i>{w.away(GATHER.caravan.days - away.days)}</i>
            : <button type="button" onClick={() => order({ type: 'stores/caravan', kingdom: kingdomOfTrip(t), with: steward })}>{w.caravan(name(steward))}</button>}
          {!away && <button type="button" onClick={() => order({ type: 'stores/steward', castle: t.id, her: null })}>{w.home}</button>}
        </> : <>{w.steward}: {t.road.party.filter((id) => !Object.values(kept.stewards ?? {}).includes(id) && !(kept.resting?.[id] ?? 0) && !Object.values(kept.posts?.[t.id] ?? {}).includes(id)).map((id) =>
          <button key={id} type="button" onClick={() => order({ type: 'stores/steward', castle: t.id, her: id })}>{name(id)}</button>)}</>}
        <CastlePosts castle={t} kept={kept} name={name} order={order} />
      </li>
    })}</ul>}
    {Object.entries(kept.resting ?? {}).length > 0 && <p>{Object.entries(kept.resting ?? {}).map(([id, n]) => w.resting(name(id), n)).join(' · ')}</p>}
    {said && <p role="alert">{said}</p>}
  </section>
}

/** The Crown's table, from the hall at the hub. */
export default function RealmScreen() {
  const { back, go } = useGame()
  return <section className="qw-atlas" aria-label={REALM_WORDS.title}>
    <header><button type="button" onClick={back}>Back</button><h2>{REALM_WORDS.title}</h2>
      <button type="button" onClick={() => go('week')}>Week</button></header>
    <CrownsLeft />
    <Envoy />
    <KingdomStores />
    <RealmList />
  </section>
}
