// The town screen (Q12, R13): the Warrior region's inner town on the turned stage. The party walks in single file; UA10's
// three townsfolk stand or stroll; Interact at the inn (rest, who leads), the shop (DN14's three items), the townsperson at
// the chapter marker (the chapter's scenes, R16) and the south gate (the world map, CM24). Scenes play on arrival when the
// chapter calls for one. From Q20 the inn rests the active party's run and Who leads sets its leader. Loaded on demand with
// three.js (N1).
import { Button, readPref, Sheet, writePref } from '@luismlorenzana/uma-kit/ui'
import {
  activeParty, chapterState, dueScene, fieldOrderOf, ITEM_IDS, partyRun, SLICE_PARTY, STAND_IN_CHAPTER, WARRIOR_TOWN, WARRIOR_TOWNSFOLK, withFlag,
  withLeader, type ItemId, type MarkerKind, type Scene,
} from '@quest/domain'
import { buyItem, ITEMS, partyBuilder, restAtInn } from '@quest/domain/fight'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { APP_BUILD_ID } from '../app/build'
import { flushMeasurements, saveMeasurement } from '../measure/queue'
import { buildMeasurement, chunkSizes } from '../measure/recorder'
import { loadOutfitStats, outfitStats, useOutfitStats } from '../master/outfits'
import { changeSave, saveRun, useGame } from '../save/game'
import { BATCH_SETS } from '../sprites/batch1'
import { kitWithin } from '../stage/world/kits'
import { standInSet, capture, initialSaver, standalone, ToggleRow, StageEngine, BUTTON_SIZE, TurnedStage, type StageLayout, useFieldInput } from '@luismlorenzana/uma-stage'
import { useScenes } from '../story/useScenes'

const TOWN = WARRIOR_TOWN
const CHAPTER = STAND_IN_CHAPTER
const CALLING: Record<number, string> = Object.fromEntries(SLICE_PARTY.map((p) => [p.outfitId, p.calling.charAt(0).toUpperCase() + p.calling.slice(1)]))
const FOLK_IDS = WARRIOR_TOWNSFOLK.map((f) => f.outfitId as number)
/** How near a marker or a townsperson the leader must stand for Interact. */
const REACH = 1.6
const MARKER_LABEL: Partial<Record<MarkerKind, string>> = { inn: 'Inn', shop: 'Shop', chapter: 'Talk', 'world-map': 'World map' }
/** What each townsperson says when no scene is due: generic, short (N11). */
function folkLine(outfitId: number, chapter: 'none' | 'open' | 'done'): string {
  if (outfitId === CHAPTER.scenes[0]!.cast[1]!.outfitId) return chapter === 'done' ? 'The town is quiet again, thanks to you.' : 'The forest is past the south gate.'
  return outfitId === FOLK_IDS[1] ? 'Lovely day for a walk around the square.' : 'You can see the whole square from up here.'
}
const talkScene = (outfitId: number, text: string): Scene => ({
  id: 'talk', place: TOWN.id, trigger: { kind: 'talk', marker: 'chapter' }, needs: [], unless: [], cast: [{ outfitId }],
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
  useEffect(() => { void loadOutfitStats() }, [])
  // Only built towns have a screen (Q22); any other id goes to the map.
  if (id !== TOWN.id) return <Navigate to="/map" replace />
  if (!save || !outfits) return <div className="fixed inset-0 flex items-center justify-center bg-page text-ink-soft">Loading</div>
  return <TurnedStage>{(layout) => <Town layout={layout} />}</TurnedStage>
}

type Target = { kind: 'marker'; marker: MarkerKind } | { kind: 'folk'; outfitId: number }

function Town({ layout }: { layout: StageLayout }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const save = useGame((g) => g.save)!
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<StageEngine | null>(null)
  const marks = useRef<string[]>([])
  const [menu, setMenu] = useState<null | 'pause' | 'inn' | 'shop'>(null)
  const [prompt, setPrompt] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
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
    const order = orderOf(current)
    e.setPartyOrder(order)
    e.resize(layout.width, layout.height, window.devicePixelRatio || 1)
    const spawn = TOWN.markers.find((m) => m.kind === 'spawn')!
    const build = () => e.loadTown(TOWN, spawn, WARRIOR_TOWNSFOLK.map((f, i) => ({
      outfitId: f.outfitId, source: standInSet(i + 2),
      ...('stand' in f ? { stand: f.stand } : { route: TOWN.paths.find((p) => p.id === f.path)!.points }),
    })))
    // The Warrior town kit (Q38): the town builds once, on the kit if its page arrives within 2.5 s (it's in the install,
    // so it usually does), else on the stand-in. The engine keeps the kit for the next build.
    void kitWithin('town', 2500).then((kit) => {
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
    void Promise.all(order.map((id) => BATCH_SETS.hold(id).catch(() => null))).then((sets) => {
      if (!live) return
      e.setParty(sets.map((s) => (s ? { set: s.set, pages: s.pages } : null)))
      for (const s of sets) Object.assign(bytes, s?.bytes ?? {})
    })
    for (const id of FOLK_IDS) {
      void BATCH_SETS.hold(id).then((s) => { if (live && s) { e.setFolkSource(id, { set: s.set, pages: s.pages }); Object.assign(bytes, s.bytes) } }).catch(() => undefined)
    }
    // A scene the chapter plays on arrival (the closing, R16).
    const arrival = dueScene(CHAPTER, current.story, { place: TOWN.id, trigger: { kind: 'arrive' } })
    const timer = arrival ? window.setTimeout(() => void play(arrival), 500) : 0
    return () => {
      live = false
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
      for (const id of [...order, ...FOLK_IDS]) BATCH_SETS.release(id, performance.now())
      document.removeEventListener('visibilitychange', onVisible)
      e.dispose()
      engine.current = null
    }
    // Made once; resizes come through the next effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => engine.current?.resize(layout.width, layout.height, window.devicePixelRatio || 1), [layout])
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
    let best: { marker: MarkerKind; d: number } | null = null
    for (const m of TOWN.markers) {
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

  const interact = () => {
    const t = target()
    if (!t) { say('Nothing here'); return }
    const story = useGame.getState().save!.story
    const state = chapterState(CHAPTER, story)
    if (t.kind === 'folk' || t.marker === 'chapter') {
      const who = t.kind === 'folk' ? t.outfitId : FOLK_IDS[0]!
      const scene = who === FOLK_IDS[0] ? dueScene(CHAPTER, story, { place: TOWN.id, trigger: { kind: 'talk', marker: 'chapter' } }) : null
      void play(scene ?? talkScene(who, folkLine(who, state)))
      return
    }
    if (t.marker === 'world-map') { void navigate('/map'); return }
    setMenu(t.marker === 'inn' ? 'inn' : 'shop')
  }

  const busy = !!menu || scenes.playing
  const input = useFieldInput({ layout, engine, enabled: !busy, onInteract: interact, onEscape: () => { if (!scenes.playing) setMenu((m) => (m ? null : 'pause')) } })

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
  const buy = (id: ItemId) => {
    const bought = buyItem(save, id)
    if ('error' in bought) { say(bought.error === 'gold' ? 'Not enough gold' : 'Your bag is full'); return }
    void changeSave((s) => ({ ...s, ...bought }))
    say(`Bought a ${ITEMS[id].label.toLowerCase()}`)
  }

  const inset = layout.insets
  const chapter = chapterState(CHAPTER, save.story)
  const chapterNote = chapter === 'done' ? 'done' : save.story.flags.includes(CHAPTER.bossFlag) ? 'back in town' : chapter === 'open' ? 'to the forest' : 'in the square'
  const leader = orderOf(save)[0]
  return (
    <>
      <canvas ref={canvas} data-testid="stage-canvas" className="absolute inset-0 block size-full" />
      <div className="absolute inset-0" data-testid="stage-input" {...input.handlers} />
      {input.stickView}

      {!scenes.playing && (
        <>
          <button type="button" aria-label="Pause" onClick={() => setMenu('pause')}
            className="absolute flex size-11 items-center justify-center rounded-full bg-black/40 text-lg font-bold text-white"
            style={{ left: inset.left + 10, top: inset.top + 10 }}>II</button>
          <div className="pointer-events-none absolute rounded-md bg-black/45 px-3 py-1.5 text-center text-xs font-semibold text-white"
            style={{ top: inset.top + 10, left: '50%', transform: 'translateX(-50%)' }} data-testid="chapter">
            {CHAPTER.title} · {chapterNote}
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

      {toast && !scenes.playing && (
        <div className="pointer-events-none absolute max-w-[60%] rounded-md bg-black/65 px-3 py-2 text-center text-sm text-white" role="status"
          style={{ bottom: inset.bottom + 24, left: '50%', transform: 'translateX(-50%)' }}>{toast}</div>
      )}

      <Sheet open={menu === 'pause'} onClose={() => setMenu(null)} title="Paused"
        footer={<Button className="w-full" onClick={() => setMenu(null)}>Resume</Button>}>
        <div className="flex flex-col gap-2">
          <ToggleRow label="Battery saver" on={saver} onChange={setSaver} />
          <Button variant="secondary" size="sm" onClick={() => void navigate('/map')}>World map</Button>
          <Button variant="secondary" size="sm" onClick={() => void navigate('/')}>Home</Button>
        </div>
      </Sheet>

      <Sheet open={menu === 'inn'} onClose={() => setMenu(null)} title="Inn"
        footer={<Button variant="secondary" className="w-full" onClick={() => setMenu(null)}>Leave</Button>}>
        <div className="flex flex-col gap-2">
          <Button variant="secondary" size="sm" onClick={rest}>Rest</Button>
          <p className="mt-2 text-sm text-ink-soft">Who leads</p>
          <div className="grid grid-cols-2 gap-2">
            {(party?.members ?? []).map((id) => (
              <Button key={id} variant={id === leader ? 'primary' : 'secondary'} size="sm" aria-pressed={id === leader} onClick={() => lead(id)}>{CALLING[id]}</Button>
            ))}
          </div>
        </div>
      </Sheet>

      <Sheet open={menu === 'shop'} onClose={() => setMenu(null)} title={`Shop · ${save.gold} gold`} label="Shop"
        footer={<Button variant="secondary" className="w-full" onClick={() => setMenu(null)}>Leave</Button>}>
        <div className="flex flex-col gap-2">
          {ITEM_IDS.map((id) => (
            <div key={id} className="flex items-center justify-between gap-3 rounded-sm bg-sunken px-3 py-2">
              <div className="flex flex-col"><span className="font-semibold">{ITEMS[id].label} <span className="text-xs text-ink-soft">×{save.bag[id]}</span></span><span className="text-xs text-ink-soft">{ITEMS[id].what}</span></div>
              <Button size="sm" disabled={save.gold < ITEMS[id].price} onClick={() => buy(id)}>{`${ITEMS[id].price} gold`}</Button>
            </div>
          ))}
        </div>
      </Sheet>

      {scenes.layer}
    </>
  )
}
