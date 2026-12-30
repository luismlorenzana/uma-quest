// docs/realm.md, "The Crown's table". The realm as the save has it: each kingdom's ten districts, whose road each seat is on and how
// far it's got, a crowned castle's Law, siege and defence, the strongholds, and the crowns still waiting in the Empty Crown. The rules
// read it from the trips (`realmOf`); this only shows it. The hall's table opens it, and the menu's map shows the same list.
import { useEffect, useMemo, useState } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { plainName } from '@luismlorenzana/uma-life'
import { districtId, kingdomOf, realmOf, REALM_ORDER, type Realm, type RealmFive, type RealmSeat, type RpgState } from '@quest/rules/battle'
import { partiesOf } from '../chapters/routes'
import { LAW_WORDS, lawText, readLaws, type Law } from '../road/laws'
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

/** The Crown's table, from the hall at the hub. */
export default function RealmScreen() {
  const { back, go } = useGame()
  return <section className="qw-atlas" aria-label={REALM_WORDS.title}>
    <header><button type="button" onClick={back}>Back</button><h2>{REALM_WORDS.title}</h2>
      <button type="button" onClick={() => go('week')}>Week</button></header>
    <CrownsLeft />
    <RealmList />
  </section>
}
