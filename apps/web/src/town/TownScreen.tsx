// The town screen (Q12, R13; any built town by id since Q23: the Hub and the five zone-1 towns, each on its region's kit). The party walks in single file; UA10's
// three townsfolk stand or stroll; Interact at the inn (rest, who leads), the shop (DN14's three items), the townsperson at
// the chapter marker (the chapter's scenes, R16) and the south gate (the world map, CM24). Scenes play on arrival when the
// chapter calls for one. From Q20 the inn rests the active party's run and Who leads sets its leader. Loaded on demand with
// three.js (N1).
import { Button, readPref, Sheet, writePref } from '@luismlorenzana/uma-kit/ui'
import {
  activeParty, candidates, waitsAt, BAND_1_DUNGEONS, chapterState, CLASS_NAME, classOf, dueScene, fieldOrderOf, HOME_TOWN, ITEM_IDS, lodgeOf, partyRun, placeName, SLICE_PARTY,
  STAND_IN_CHAPTER, TOWNS, withFlag, withLeader, withPartyAt, type MarkerKind, type Scene, type TownEntry,
} from '@quest/domain'
import { ITEMS, partyBuilder, restAtInn } from '@quest/domain/fight'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { APP_BUILD_ID } from '../app/build'
import { flushMeasurements, saveMeasurement } from '../measure/queue'
import { buildMeasurement, chunkSizes } from '../measure/recorder'
import { loadOutfitStats, outfitStats, useOutfitStats } from '../master/outfits'
import { changeSave, saveRun, useGame } from '../save/game'
import { BATCH_SETS } from '../sprites/batch1'
import { townKitWithin } from '../stage/world/kits'
import { routeOf } from '../map/where'
import { PartyMenu } from '../party/PartyMenu'
import { TravelerSheet } from '../party/TravelerSheet'
import { MaterialChips, ShopPanel } from './ShopPanel'
import { nameOr, useNames } from '../roster/names'
import { loadRoster, useRoster } from '../roster/roster'
import { standInSet, capture, initialSaver, standalone, ToggleRow, StageEngine, BUTTON_SIZE, TurnedStage, type StageLayout, useFieldInput } from '@luismlorenzana/uma-stage'
import { useScenes } from '../story/useScenes'
import { castOf, useStoryPack } from '../story/pack'
import { StagePeople } from '../presentation/StagePeople'
import { loadTownLook } from '../presentation/concordWalking'
import { RecruitPanel } from '../map/RecruitPanel'

const CHAPTER = STAND_IN_CHAPTER
const CALLING: Record<number, string> = Object.fromEntries(SLICE_PARTY.map((p) => [p.outfitId, p.calling.charAt(0).toUpperCase() + p.calling.slice(1)]))
/** How near a marker or a townsperson the leader must stand for Interact. */
const REACH = 1.6
type AnyMarker = MarkerKind | 'lodge' | 'register'
const MARKER_LABEL: Partial<Record<AnyMarker, string>> = { inn: 'Inn', shop: 'Shop', chapter: 'Talk', 'world-map': 'World map', lodge: 'Lodge', register: 'Register board' }
/** What a townsperson says when no scene is due: generic, short (N11). The home town's chapter townsperson speaks to the
 * stand-in chapter; everyone else says her town's line. */
function folkLine(entry: TownEntry, outfitId: number, chapter: 'none' | 'open' | 'done'): string {
  const i = entry.folk.findIndex((f) => f.outfitId === outfitId)
  if (entry.design.id === HOME_TOWN && outfitId === CHAPTER.scenes[0]!.cast[1]!.outfitId) return chapter === 'done' ? 'The town is quiet again, thanks to you.' : entry.lines[0]!
  return entry.lines[Math.max(0, i)] ?? entry.lines[0]!
}
const talkScene = (place: string, outfitId: number, text: string): Scene => ({
  id: 'talk', place, trigger: { kind: 'talk', marker: 'chapter' }, needs: [], unless: [], cast: [{ outfitId }],
  steps: [{ kind: 'emote', actor: outfitId, emote: 'nod' }, { kind: 'line', speaker: outfitId, text }],
})
const setFlag = (flag: string, set: boolean) => void changeSave((s) => { const story = withFlag(s.story, flag, set); return story === s.story ? s : { ...s, story } })
/** The active party's field order, leader first. */
const orderOf = (save: NonNullable<ReturnType<typeof useGame.getState>['save']>): number[] => {
  const party = activeParty(save)
  return party ? fieldOrderOf(party) : SLICE_PARTY.map((p) => p.outfitId as number)
}

export default function TownScreen() {
  const save = useGame((g) => g.save)
  const { id } = useParams()
  // The inn rests the party on its outfits' own stats (Q20), so the town waits for them once too.
  const outfits = useOutfitStats()
  useEffect(() => { void loadOutfitStats(); void loadRoster() }, [])
  // Only built towns have a screen (Q22, Q23); any other id goes to the map.
  const entry = id ? TOWNS[id] : undefined
  if (!entry) return <Navigate to="/map" replace />
  if (!save || !outfits) return <div className="fixed inset-0 flex items-center justify-center bg-page text-ink-soft">Loading</div>
  // A save with no party yet (a new game, Q64) starts at the title.
  if (!save.parties.length) return <Navigate to="/" replace />
  return <TurnedStage>{(layout) => <Town key={entry.design.id} layout={layout} entry={entry} />}</TurnedStage>
}

type Target = { kind: 'marker'; marker: AnyMarker } | { kind: 'folk'; outfitId: number }

/** The first run's hints in the Hub (Q64). */
const HINTS = [
  { id: 'map', text: 'The south gate opens the world map' },
  { id: 'recruit', text: 'More travelers wait in the towns: recruit them from the world map' },
  { id: 'inn', text: 'At any inn: rest, and change your party' },
  { id: 'sheet', text: 'Tap a traveler in the party menu to spend her Job Points' },
] as const

function Town({ layout, entry }: { layout: StageLayout; entry: TownEntry }) {
  const TOWN = entry.design
  const home = TOWN.id === HOME_TOWN
  const FOLK_IDS = entry.folk.map((f) => f.outfitId)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const save = useGame((g) => g.save)!
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<StageEngine | null>(null)
  const loadVisible = useRef<(id: number) => void>(() => undefined)
  const walkingSources = useRef(new Map<number, import('@luismlorenzana/uma-stage').ActorSource>())
  const marks = useRef<string[]>([])
  const [menu, setMenu] = useState<null | 'pause' | 'inn' | 'shop' | 'lodge' | 'register' | 'parties' | 'bag'>(null)
  const roster = useRoster(save.travelers)
  const cast = castOf(useStoryPack())
  const waiting = candidates(save, cast).filter(entry => waitsAt(entry) === TOWN.id)
  const [recruiting, setRecruiting] = useState<number>()
  const placementKey = waiting.slice(0, 8).map(row => row.outfitId).join(',')
  const lastPosition = useRef<{ x: number; z: number } | undefined>(undefined)
  /** The traveler sheet (Q28): whose, whether at the inn, and the menu to return to. */
  const [sheet, setSheet] = useState<{ id: number; atInn: boolean; back: 'inn' | 'lodge' | 'parties' } | null>(null)
  const openSheet = (id: number, back: 'inn' | 'lodge' | 'parties') => { setSheet({ id, atInn: back !== 'lodge', back }); if (back !== 'parties') setMenu(null) }
  /** The sets this screen holds, released when it closes. */
  const held = useRef<Set<number>>(new Set())
  const [prompt, setPrompt] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [saver, setSaver] = useState(initialSaver)
  const scenes = useScenes(engine, layout, (id) => CALLING[id] ?? 'Townsperson')
  const playRef = useRef(scenes.play)
  playRef.current = scenes.play
  const say = (text: string) => { setToast(text); window.setTimeout(() => setToast((t) => (t === text ? null : t)), 2200) }

  const play = async (scene: Scene) => {
    if (scene.id !== 'talk') marks.current.push(`${CHAPTER.id}.${scene.id}`.slice(0, 32))
    await playRef.current(scene, setFlag)
    const story = useGame.getState().save?.story
    if (scene.id === 'opening' && story?.flags.includes(CHAPTER.opens)) say('The forest is open on the world map')
    if (story && chapterState(CHAPTER, story) === 'done' && scene.id === 'closing') say(`${CHAPTER.title}: done`)
  }

  useEffect(() => {
    const current = useGame.getState().save
    if (!canvas.current || !current) return
    const startedAt = new Date().toISOString(), t0 = performance.now()
    const e = new StageEngine(canvas.current, { saver: initialSaver() })
    engine.current = e
    walkingSources.current.clear()
    const order = orderOf(current)
    for (const id of order) held.current.add(id)
    e.setPartyOrder(order)
    e.resize(layout.width, layout.height, window.devicePixelRatio || 1)
    const marker = TOWN.markers.find((m) => m.kind === 'spawn')!
    const spawn = lastPosition.current ?? marker
    // Arriving stands the party here (Q22's withPartyAt), unless it's out on a run (SP36).
    const here = activeParty(current)
    if (here && !here.run && here.at !== TOWN.id) void changeSave((s) => withPartyAt(s, here.id, TOWN.id))
    const square = TOWN.markers.find(mark => mark.kind === 'chapter') ?? marker
    const visitors = waiting.filter(row => !FOLK_IDS.includes(row.outfitId)).slice(0, 8)
    let townBuilt = false
    const folkSources = new Map<number, import('@luismlorenzana/uma-stage').ActorSource>()
    const build = () => {
      e.loadTown(TOWN, spawn, [
      ...entry.folk.map((f, i) => ({
        outfitId: f.outfitId, source: standInSet(i + 2),
        ...('stand' in f ? { stand: f.stand } : { route: TOWN.paths.find((p) => p.id === f.path)!.points }),
      })),
      ...visitors.map((row, i) => ({ outfitId: row.outfitId, source: standInSet(i + 4),
        stand: { x: square.x + (i % 4) - 1, z: square.z + Math.floor(i / 4) + 1 } })),
      ])
      townBuilt = true
      for (const [id, source] of folkSources) e.setFolkSource(id, source)
    }
    // Its region's town kit (Q38, Q23): the town builds once, on the kit if its page arrives within 2.5 s (it's in the
    // install, so it usually does), else on the stand-in.
    void townKitWithin(entry.kit, 2500).then((kit) => {
      if (engine.current !== e) return
      if (kit) e.setKit('town', kit)
      build()
    })
    e.start()
    const onVisible = () => (document.visibilityState === 'visible' ? e.start() : e.stop())
    document.addEventListener('visibilitychange', onVisible)
    void flushMeasurements()
    // The party and the townsfolk from master data (Q6, UA10): stand-ins until each set arrives.
    let live = true
    const bytes: Record<string, number> = {}
    BATCH_SETS.sweep(performance.now())
    void Promise.all(order.map(id => BATCH_SETS.hold(id).catch(() => null))).then((sets) => {
      if (!live) return
      e.setParty(sets.map((s, i) => (walkingSources.current.get(order[i]!) ?? (s ? { set: s.set, pages: s.pages } : null))))
      for (const s of sets) Object.assign(bytes, s?.bytes ?? {})
    })
    for (const id of [...FOLK_IDS, ...visitors.map(row => row.outfitId)]) {
      void BATCH_SETS.hold(id).then(current => {
        if (live && current && !walkingSources.current.has(id)) {
          const display = { set: current.set, pages: current.pages }
          folkSources.set(id, display)
          if (townBuilt) e.setFolkSource(id, display)
        }
      }).catch(() => undefined)
    }
    const requested = new Set<number>()
    loadVisible.current = id => {
      if (requested.has(id)) return
      requested.add(id)
      void loadTownLook(TOWN.id, id).then(source => {
        const current = useGame.getState().save
        if (!live || !source || !current) return
        walkingSources.current.set(id, source)
        const currentOrder = orderOf(current)
        if (currentOrder.includes(id)) e.setParty(e.partySourcesFor(currentOrder).map((previous, slot) =>
          currentOrder[slot] === id ? source : previous))
        else if (townBuilt) e.setFolkSource(id, source)
      })
    }
    // A scene the chapter plays on arrival (the closing, R16).
    const arrival = dueScene(CHAPTER, current.story, { place: TOWN.id, trigger: { kind: 'arrive' } })
    const timer = arrival ? window.setTimeout(() => void play(arrival), 500) : 0
    return () => {
      live = false
      loadVisible.current = () => undefined
      window.clearTimeout(timer)
      // The visit, for the measurements (R17): minutes in town and the chapter's scenes played here.
      const ms = performance.now() - t0
      if (ms >= 1_000) {
        const fps = e.record.stats(), l = layout
        void chunkSizes().then((chunks) => saveMeasurement(buildMeasurement({
          id: crypto.randomUUID(), build: APP_BUILD_ID, kind: 'town', scene: TOWN.id, startedAt, endedAt: new Date().toISOString(), durationMs: ms, fps, loads: {},
          chunks: { ...chunks, ...bytes }, battery: null, marks: marks.current.slice(0, 8),
          device: { dpr: window.devicePixelRatio || 1, width: l.width, height: l.height, saver: readPref('saver') === 'on', standalone: standalone() },
        }))).catch(() => undefined)
      }
      for (const id of [...held.current, ...FOLK_IDS, ...visitors.map(row => row.outfitId)]) BATCH_SETS.release(id, performance.now())
      document.removeEventListener('visibilitychange', onVisible)
      lastPosition.current = { x: Math.floor(e.leader.x), z: Math.floor(e.leader.z) }
      e.dispose()
      engine.current = null
    }
    // Made once; resizes come through the next effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placementKey])
  useEffect(() => engine.current?.resize(layout.width, layout.height, window.devicePixelRatio || 1), [layout])
  // The first run's three hints (Q64), once each on this phone, in the Hub only.
  useEffect(() => {
    if (TOWN.id !== 'hub') return
    const due = HINTS.filter((h) => readPref(`hint.${h.id}`) !== 'seen')
    if (!due.length) return
    const timers = due.map((h, i) => window.setTimeout(() => { setHint(h.text); writePref(`hint.${h.id}`, 'seen') }, 1200 + i * 4200))
    const clear = window.setTimeout(() => setHint(null), 1200 + due.length * 4200)
    return () => { timers.forEach(window.clearTimeout); window.clearTimeout(clear) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // The party menu changed the active party (Q27): the field walks the new order, stand-ins in places nobody fills.
  const partyKey = (() => { const p = activeParty(save); return p ? `${p.id}:${fieldOrderOf(p).join(',')}` : '' })()
  const shownKey = useRef(partyKey)
  useEffect(() => {
    if (partyKey === shownKey.current) return
    shownKey.current = partyKey
    const e = engine.current, now = useGame.getState().save
    if (!e || !now) return
    const order = orderOf(now)
    e.setPartyOrder(order)
    for (const id of order) held.current.add(id)
    let live = true
    void Promise.all(order.map(id => BATCH_SETS.hold(id).catch(() => null))).then((sets) => {
      if (!live || engine.current !== e) return
      e.setParty(Array.from({ length: 5 }, (_, i) => { const s = sets[i]; return walkingSources.current.get(order[i]!) ?? (s ? { set: s.set, pages: s.pages } : standInSet(i)) }))
    })
    return () => { live = false }
  }, [partyKey])
  useEffect(() => { engine.current?.setSaver(saver); writePref('saver', saver ? 'on' : 'off') }, [saver])
  useEffect(() => {
    if (!params.has('debug')) return
    const w = window as { questStage?: StageEngine | null }
    w.questStage = engine.current
    return () => { w.questStage = null }
  }, [params])

  /** What Interact reaches: the nearest townsperson or marker. */
  const target = (): Target | null => {
    const e = engine.current
    if (!e) return null
    const at = e.leader
    const folk = e.folkNear(REACH)
    if (folk !== null) return { kind: 'folk', outfitId: folk }
    let best: { marker: AnyMarker; d: number } | null = null
    for (const m of [...TOWN.markers, ...entry.extras] as { kind: AnyMarker; x: number; z: number }[]) {
      if (!MARKER_LABEL[m.kind]) continue
      const d = Math.hypot(m.x + 0.5 - at.x, m.z + 0.5 - at.z)
      if (d <= REACH && (!best || d < best.d)) best = { marker: m.kind, d }
    }
    return best ? { kind: 'marker', marker: best.marker } : null
  }
  useEffect(() => {
    const timer = window.setInterval(() => {
      const t = target()
      const label = !t ? null : t.kind === 'folk' ? 'Talk' : MARKER_LABEL[t.marker] ?? null
      setPrompt((p) => (p === label ? p : label))
    }, 200)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const interact = (chosen?: Target) => {
    const t = chosen ?? target()
    if (!t) { say('Nothing here'); return }
    const story = useGame.getState().save!.story
    const state = chapterState(CHAPTER, story)
    if (t.kind === 'folk' && waiting.some(row => row.outfitId === t.outfitId)) { setRecruiting(t.outfitId); return }
    if (t.kind === 'folk' || t.marker === 'chapter') {
      const who = t.kind === 'folk' ? t.outfitId : FOLK_IDS[0]!
      const scene = home && who === FOLK_IDS[0] ? dueScene(CHAPTER, story, { place: TOWN.id, trigger: { kind: 'talk', marker: 'chapter' } }) : null
      void play(scene ?? talkScene(TOWN.id, who, folkLine(entry, who, state)))
      return
    }
    if (t.marker === 'world-map') { void navigate('/map'); return }
    setMenu(t.marker === 'inn' ? 'inn' : t.marker === 'shop' ? 'shop' : t.marker === 'lodge' ? 'lodge' : 'register')
  }

  const busy = !!menu || !!sheet || recruiting !== undefined || scenes.playing
  const input = useFieldInput({ layout, engine, enabled: !busy, onInteract: () => interact(), onEscape: () => { if (!scenes.playing) setMenu((m) => (m ? null : 'pause')) } })

  const party = activeParty(save)
  const rest = () => {
    const run = party ? partyRun(save, party.id) : null
    const rested = run ? restAtInn(run, partyBuilder(save.travelers, outfitStats)) : null
    if (!rested) { say('Everyone is rested'); return }
    void saveRun(rested)
    say('Rested: everyone is well')
  }
  const lead = (outfitId: number) => {
    const e = engine.current
    if (!e || !party) return
    const order = fieldOrderOf({ ...party, leader: outfitId })
    const sources = e.partySourcesFor(order)
    e.setPartyOrder(order)
    e.setParty(sources)
    void changeSave((s) => withLeader(s, party.id, outfitId))
  }


  const inset = layout.insets
  const chapter = chapterState(CHAPTER, save.story)
  const chapterNote = chapter === 'done' ? 'done' : save.story.flags.includes(CHAPTER.bossFlag) ? 'back in town' : chapter === 'open' ? 'to the forest' : 'in the square'
  const leader = orderOf(save)[0]
  // The lodge (SP6): travelers touched and in no party. The register board (SP39): each claimed dungeon's party and Umas.
  const resting = lodgeOf(save, roster).map((e) => e.outfitId)
  const names = useNames([...roster.map((e) => e.outfitId), ...FOLK_IDS, ...waiting.map(e => e.outfitId), ...Object.values(save.dungeons).flatMap((d) => d.register ?? [])])
  const playParty = (partyId: string) => void (async () => {
    if (useGame.getState().save?.active !== partyId) await changeSave((s) => ({ ...s, active: partyId }))
    setMenu(null)
    void navigate(routeOf(useGame.getState().save ?? save, partyId))
  })()
  return (
    <>
      <canvas ref={canvas} data-testid="stage-canvas" className="absolute inset-0 block size-full" />
      <div className="absolute inset-0" data-testid="stage-input" {...input.handlers} />
      {input.stickView}
      <StagePeople engine={engine} enabled={!busy} onVisible={id => loadVisible.current(id)} people={[
        ...[...new Set([...FOLK_IDS, ...waiting.map(row => row.outfitId)])].map(id => ({ id, label: names[id] ?? 'Townsperson',
          select: () => interact({ kind: 'folk', outfitId: id }) })),
        ...orderOf(save).filter(id => !FOLK_IDS.includes(id)).map(id => ({ id, label: names[id] ?? CALLING[id] ?? 'Traveler',
          select: () => openSheet(id, 'inn') })),
      ]} />
      {waiting.length > 0 && !busy && <button className="absolute left-3 top-16 z-10 min-h-11 rounded-lg bg-black/70 px-3 text-white" onClick={() => setRecruiting(waiting[0]!.outfitId)}>Recruit · {waiting.length}</button>}
      {recruiting !== undefined && <RecruitPanel save={save} cast={cast} focus={recruiting} insets={inset} onClose={() => setRecruiting(undefined)} />}

      {!scenes.playing && (
        <>
          <button type="button" aria-label="Pause" onClick={() => setMenu('pause')}
            className="absolute flex size-11 items-center justify-center rounded-full bg-black/40 text-lg font-bold text-white"
            style={{ left: inset.left + 10, top: inset.top + 10 }}>II</button>
          <div className="pointer-events-none absolute rounded-md bg-black/45 px-3 py-1.5 text-center text-xs font-semibold text-white"
            style={{ top: inset.top + 10, left: '50%', transform: 'translateX(-50%)' }} data-testid="chapter">
            {home ? `${CHAPTER.title} · ${chapterNote}` : placeName(TOWN.id)}
          </div>
          <div className="pointer-events-none absolute rounded-md bg-black/45 px-3 py-1.5 text-xs font-semibold text-white" style={{ top: inset.top + 10, right: inset.right + 10 }} data-testid="gold">
            {save.gold} gold
          </div>
          <div className="absolute flex items-end gap-4" style={{ right: inset.right + 18, bottom: inset.bottom + 18 }}>
            <button type="button" aria-label="Dash" className="flex items-center justify-center rounded-full bg-black/45 font-bold text-white active:bg-black/70"
              style={{ width: BUTTON_SIZE, height: BUTTON_SIZE }}
              onPointerDown={(ev) => { capture(ev.currentTarget, ev.pointerId); engine.current?.setDash(true) }}
              onPointerUp={() => engine.current?.setDash(false)} onPointerCancel={() => engine.current?.setDash(false)}>Dash</button>
            <div className="mb-10 flex flex-col items-center gap-2">
              {prompt && <span className="rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-white" data-testid="prompt">{prompt}</span>}
              <button type="button" aria-label="Interact" onClick={() => { if (!busy) interact() }}
                className={`flex items-center justify-center rounded-full font-bold ${prompt ? 'bg-accent text-accent-ink' : 'bg-black/45 text-white'}`} style={{ width: BUTTON_SIZE, height: BUTTON_SIZE }}>A</button>
            </div>
          </div>
        </>
      )}

      {hint && !toast && !scenes.playing && !menu && (
        <div className="pointer-events-none absolute max-w-[60%] rounded-md bg-accent/90 px-3 py-2 text-center text-sm font-semibold text-accent-ink" role="status" data-testid="hint"
          style={{ top: inset.top + 54, left: '50%', transform: 'translateX(-50%)' }}>{hint}</div>
      )}

      {toast && !scenes.playing && (
        <div className="pointer-events-none absolute max-w-[60%] rounded-md bg-black/65 px-3 py-2 text-center text-sm text-white" role="status"
          style={{ bottom: inset.bottom + 24, left: '50%', transform: 'translateX(-50%)' }}>{toast}</div>
      )}

      <Sheet open={menu === 'pause'} onClose={() => setMenu(null)} title="Paused"
        footer={<Button className="w-full" onClick={() => setMenu(null)}>Resume</Button>}>
        <div className="flex flex-col gap-2">
          <ToggleRow label="Battery saver" on={saver} onChange={setSaver} />
          <Button variant="secondary" size="sm" onClick={() => setMenu('bag')}>Bag</Button>
          <Button variant="secondary" size="sm" onClick={() => void navigate('/map')}>World map</Button>
          <Button variant="secondary" size="sm" onClick={() => void navigate('/')}>Home</Button>
        </div>
      </Sheet>

      <Sheet open={menu === 'inn'} onClose={() => setMenu(null)} title="Inn"
        footer={<Button variant="secondary" className="w-full" onClick={() => setMenu(null)}>Leave</Button>}>
        <div className="flex flex-col gap-2">
          <Button variant="secondary" size="sm" onClick={rest}>Rest</Button>
          <Button variant="secondary" size="sm" onClick={() => setMenu('parties')}>Parties</Button>
          <p className="mt-2 text-sm text-ink-soft">Classes: each member's sheet, her class changed here</p>
          <div className="grid grid-cols-2 gap-2">
            {(party?.members ?? []).map((id) => (
              <Button key={id} variant="secondary" size="sm" onClick={() => openSheet(id, 'inn')}>{`${nameOr(names, roster, id)} · ${CLASS_NAME[classOf(save, roster, id) ?? 'brawler']}`}</Button>
            ))}
          </div>
          <p className="mt-2 text-sm text-ink-soft">Who leads</p>
          <div className="grid grid-cols-2 gap-2">
            {(party?.members ?? []).map((id) => (
              <Button key={id} variant={id === leader ? 'primary' : 'secondary'} size="sm" aria-pressed={id === leader} onClick={() => lead(id)}>{nameOr(names, roster, id)}</Button>
            ))}
          </div>
        </div>
      </Sheet>


      <Sheet open={menu === 'lodge'} onClose={() => setMenu(null)} title="The lodge" label="Lodge"
        footer={<Button variant="secondary" className="w-full" onClick={() => setMenu(null)}>Leave</Button>}>
        <div className="flex flex-col gap-2">
          {resting.length === 0
            ? <p className="text-sm text-ink-soft">Every traveler is out with a party.</p>
            : resting.map((id) => {
              const c = classOf(save, roster, id)
              return (
                <div key={id} className="flex items-center justify-between gap-3 rounded-sm bg-sunken px-3 py-2">
                  <button type="button" className="min-h-10 text-left font-semibold underline-offset-2 hover:underline" onClick={() => openSheet(id, 'lodge')}>{nameOr(names, roster, id)}</button>
                  <span className="text-xs text-ink-soft">Lv {save.travelers[String(id)]?.level ?? 1}{c ? ` · ${CLASS_NAME[c]}` : ''}</span>
                </div>
              )
            })}
          <p className="text-xs text-ink-soft">Travelers in no party rest here (SP6); any inn's Parties moves them in and out.</p>
        </div>
      </Sheet>

      <Sheet open={menu === 'register'} onClose={() => setMenu(null)} title="The register board" label="Register board"
        footer={<Button variant="secondary" className="w-full" onClick={() => setMenu(null)}>Leave</Button>}>
        <div className="flex flex-col gap-2">
          {BAND_1_DUNGEONS.map((d) => {
            const entryOf = save.dungeons[d.id]
            return (
              <div key={d.id} className="flex items-center justify-between gap-3 rounded-sm bg-sunken px-3 py-2">
                <span className="font-semibold">{d.name} <span className="text-xs font-normal text-ink-soft">Lv {d.level}</span></span>
                <span className="text-right text-xs text-ink-soft">{entryOf?.claimedBy
                  ? `${entryOf.claimedBy} · ${(entryOf.register ?? []).map((u) => nameOr(names, roster, u)).join(', ')}`
                  : 'Unclaimed'}</span>
              </div>
            )
          })}
        </div>
      </Sheet>

      {menu === 'shop' && (
        <ShopPanel save={save} roster={roster} placeId={TOWN.id} members={party ? fieldOrderOf(party) : []} insets={inset} onClose={() => setMenu(null)} />
      )}
      <Sheet open={menu === 'bag'} onClose={() => setMenu(null)} title={`Bag · ${save.gold} gold`} label="Bag"
        footer={<Button variant="secondary" className="w-full" onClick={() => setMenu('pause')}>Back</Button>}>
        <div className="flex flex-col gap-2">
          {ITEM_IDS.map((id) => (
            <div key={id} className="flex items-center justify-between rounded-sm bg-sunken px-3 py-2"><span className="font-semibold">{ITEMS[id].label}</span><span className="tabular-nums">×{save.bag[id]}</span></div>
          ))}
          <p className="mt-1 text-sm text-ink-soft">Materials</p>
          <MaterialChips materials={save.materials} />
        </div>
      </Sheet>
      {menu === 'parties' && (
        <PartyMenu save={save} roster={roster} at={TOWN.id} insets={inset} onClose={() => setMenu('inn')} onPlay={playParty} onTraveler={(id) => openSheet(id, 'parties')} />
      )}
      {sheet && (
        <TravelerSheet save={save} roster={roster} outfitId={sheet.id} atInn={sheet.atInn} insets={inset}
          onClose={() => { const back = sheet.back; setSheet(null); setMenu(back) }} />
      )}

      {scenes.layer}
    </>
  )
}
