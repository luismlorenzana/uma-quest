// The test room (Q4): the stage, the camera, the stick and buttons, battery saver and a measured play, on stand-in blocks
// and a stand-in Uma. Loaded on demand with three.js (N1). The slice draws its own few menus over the canvas (SL10).
import { readPref, writePref } from '@luismlorenzana/uma-kit/ui'
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type PointerEvent as ReactPointerEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { APP_BUILD_ID } from '../app/build'
import { CONTENT } from '../content/client'
import { SetCache } from '../sprites/cache'
import { BATCH_1, decodeImage, loadSpriteSet, type LoadedSet } from '../sprites/loader'
import { flushMeasurements, saveMeasurement } from '../measure/queue'
import { batteryPercent, buildMeasurement, chunkSizes, clock } from '../measure/recorder'
import { StageEngine, type EngineDebug, type SceneName } from './engine'
import { BUTTON_SIZE, DASH_KEYS, INTERACT_KEYS, isStickSide, keyMove, STICK_RADIUS, stickKnob, stickMove, STILL } from './input'
import { stageRequestedAt } from './timing'
import { TurnedStage } from './TurnedStage'
import { toStage, type Point, type StageLayout } from './turn'

const MODULE_LOADED_AT = performance.now()
/** The fight screen (Q9), loaded the first time a fight starts. */
const FightScreen = lazy(() => import('../fight/FightScreen'))
type FightKind = 'random' | 'miniboss' | 'boss'
const FIGHT_LABEL: Record<FightKind, string> = { random: 'Forest foes', miniboss: 'Mini-boss', boss: 'Boss' }

/** Batch 1's sets, kept a minute after the room closes so coming back doesn't download or decode them again (N5). */
const SETS = new SetCache<LoadedSet<HTMLImageElement> | null>(async (id) => {
  const client = await CONTENT.release()
  const manifest = await CONTENT.manifest()
  const art = await client.art(manifest)
  return art ? loadSpriteSet(client, manifest, art, id, decodeImage) : null
}, () => undefined)
/** A measured play: ten minutes of time on screen (R17, N2). */
export const PLAY_MS = 10 * 60_000

type Measure =
  | { phase: 'idle' }
  | { phase: 'start' }
  | { phase: 'running'; startedAt: string; batteryStart: number | null }
  | { phase: 'end'; startedAt: string; batteryStart: number | null }
  | { phase: 'saving' }
  | { phase: 'done'; synced: boolean }

/** Battery saver: on by default on a touch phone (DN27), remembered on this device, never in the save. */
function initialSaver(): boolean {
  const stored = readPref('saver')
  if (stored === 'on' || stored === 'off') return stored === 'on'
  return window.matchMedia?.('(pointer: coarse)').matches ?? false
}
/** Keeps a pointer's moves coming to this element; a capture that fails (an unknown pointer) never drops the touch. */
function capture(el: Element, id: number): void {
  try { el.setPointerCapture(id) } catch { /* the touch still works without it */ }
}
const standalone = (): boolean => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export default function TestRoom() {
  return <TurnedStage>{(layout) => <Room layout={layout} />}</TurnedStage>
}

function Room({ layout }: { layout: StageLayout }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<StageEngine | null>(null)
  const held = useRef(new Set<string>())
  const loads = useRef<Record<string, number>>({})
  const spriteBytes = useRef<Record<string, number>>({})
  const wake = useRef<{ release: () => Promise<void> } | null>(null)
  const [saver, setSaver] = useState(initialSaver)
  const [auto, setAuto] = useState(false)
  const [scene, setScene] = useState<SceneName>('room')
  const [floor, setFloor] = useState(1)
  const [fightKind, setFightKind] = useState<FightKind>('random')
  const [fight, setFight] = useState<{ kind: FightKind; level: number; seed: number } | null>(null)
  const fights = useRef(0)
  const [paused, setPaused] = useState(false)
  const [stick, setStick] = useState<{ id: number; origin: Point; at: Point } | null>(null)
  const [measure, setMeasure] = useState<Measure>({ phase: 'idle' })
  const [left, setLeft] = useState(PLAY_MS)
  const [battery, setBattery] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const [debug, setDebug] = useState<EngineDebug | null>(null)
  const showDebug = params.has('debug')

  // The engine lives as long as the room; the app hidden pauses it.
  useEffect(() => {
    if (!canvas.current) return
    const requested = stageRequestedAt()
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (nav) loads.current.app = nav.domContentLoadedEventEnd
    if (requested !== null) loads.current.stage = MODULE_LOADED_AT - requested
    const e = new StageEngine(canvas.current, {
      saver: initialSaver(),
      onFirstFrame: () => { if (requested !== null) loads.current['first-frame'] = performance.now() - requested },
    })
    engine.current = e
    e.resize(layout.width, layout.height, window.devicePixelRatio || 1)
    e.start()
    const onVisible = () => (document.visibilityState === 'visible' ? e.start() : e.stop())
    document.addEventListener('visibilitychange', onVisible)
    void flushMeasurements()
    // Batch 1 from master data (Q6, SL3): the stand-ins walk until each set arrives; one that fails keeps its stand-in.
    let live = true
    const t0 = performance.now()
    SETS.sweep(performance.now())
    void Promise.all(BATCH_1.map((id) => SETS.hold(id).catch(() => null))).then((sets) => {
      if (!live) return
      e.setParty(sets.map((l) => (l ? { set: l.set, pages: l.pages } : null)))
      if (sets.some(Boolean)) loads.current.sprites = performance.now() - t0
      spriteBytes.current = Object.assign({}, ...sets.map((l) => l?.bytes ?? {}))
    })
    return () => {
      live = false
      for (const id of BATCH_1) SETS.release(id, performance.now())
      document.removeEventListener('visibilitychange', onVisible)
      e.dispose()
      engine.current = null
    }
    // The engine is made once; resizes come through the next effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => engine.current?.resize(layout.width, layout.height, window.devicePixelRatio || 1), [layout])
  // `?debug`: the engine on the window, so a check can step frames by hand where none run.
  useEffect(() => {
    if (!showDebug) return
    ;(window as { questStage?: StageEngine | null }).questStage = engine.current
    return () => { (window as { questStage?: StageEngine | null }).questStage = null }
  }, [showDebug])
  useEffect(() => { engine.current?.setSaver(saver); writePref('saver', saver ? 'on' : 'off') }, [saver])
  useEffect(() => engine.current?.setAuto(auto), [auto])
  useEffect(() => { if (engine.current && engine.current.sceneName !== scene) engine.current.load(scene) }, [scene])

  const say = useCallback((text: string) => {
    setToast(text)
    window.setTimeout(() => setToast((t) => (t === text ? null : t)), 1600)
  }, [])
  const interact = useCallback(() => say('Nothing here yet'), [say])

  // The keyboard on a desktop (SL17).
  useEffect(() => {
    const down = (ev: KeyboardEvent) => {
      if ((ev.target as HTMLElement | null)?.tagName === 'INPUT') return
      if (ev.code === 'Escape') { setPaused((p) => !p); return }
      held.current.add(ev.code)
      if (DASH_KEYS.includes(ev.code)) engine.current?.setDash(true)
      if (INTERACT_KEYS.includes(ev.code) && !ev.repeat) interact()
      if (ev.code.startsWith('Arrow') || ev.code === 'Space') ev.preventDefault()
      engine.current?.setMove(keyMove(held.current))
    }
    const up = (ev: KeyboardEvent) => {
      held.current.delete(ev.code)
      if (DASH_KEYS.includes(ev.code)) engine.current?.setDash(false)
      engine.current?.setMove(keyMove(held.current))
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [interact])

  // The floating stick on the left half (DN26).
  const onDown = (ev: ReactPointerEvent<HTMLDivElement>) => {
    const p = toStage(layout, ev.clientX, ev.clientY)
    if (paused || stick || !isStickSide(p.x, layout.width)) return
    capture(ev.currentTarget, ev.pointerId)
    setStick({ id: ev.pointerId, origin: p, at: p })
  }
  const onMove = (ev: ReactPointerEvent<HTMLDivElement>) => {
    if (!stick || ev.pointerId !== stick.id) return
    const at = toStage(layout, ev.clientX, ev.clientY)
    setStick({ ...stick, at })
    engine.current?.setMove(stickMove(stick.origin, at))
  }
  const onUp = (ev: ReactPointerEvent<HTMLDivElement>) => {
    if (!stick || ev.pointerId !== stick.id) return
    setStick(null)
    engine.current?.setMove(held.current.size ? keyMove(held.current) : STILL)
  }

  // A measured play's clock: ten minutes on screen, the app hidden left out.
  useEffect(() => {
    if (measure.phase !== 'running') return
    const timer = window.setInterval(() => {
      const record = engine.current?.record
      if (!record) return
      const rest = PLAY_MS - record.activeMs
      setLeft(rest)
      if (rest <= 0) setMeasure({ ...measure, phase: 'end' })
    }, 500)
    return () => window.clearInterval(timer)
  }, [measure])
  useEffect(() => {
    if (measure.phase === 'running') {
      void (navigator as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
        ?.request('screen').then((lock) => { wake.current = lock }).catch(() => undefined)
    } else if (wake.current) {
      void wake.current.release().catch(() => undefined)
      wake.current = null
    }
  }, [measure.phase])

  const startPlay = (start: number | null) => {
    engine.current?.beginRecord()
    setLeft(PLAY_MS)
    setBattery('')
    setPaused(false)
    setMeasure({ phase: 'running', startedAt: new Date().toISOString(), batteryStart: start })
  }
  const endPlay = async (end: number | null) => {
    if (measure.phase !== 'end' || !engine.current) return
    const { startedAt, batteryStart } = measure
    const record = engine.current.record
    setMeasure({ phase: 'saving' })
    try {
      const m = buildMeasurement({
        id: crypto.randomUUID(), build: APP_BUILD_ID, scene: scene === 'room' ? 'test-room' : scene === 'town' ? 'test-town' : 'test-dungeon', startedAt, endedAt: new Date().toISOString(),
        durationMs: record.activeMs, fps: record.stats(), loads: loads.current, chunks: { ...(await chunkSizes()), ...spriteBytes.current },
        device: { dpr: window.devicePixelRatio || 1, width: layout.width, height: layout.height, saver, standalone: standalone() },
        battery: batteryStart !== null && end !== null ? { start: batteryStart, end } : null,
      })
      const result = await saveMeasurement(m)
      setMeasure({ phase: 'done', synced: result.synced })
    } catch {
      setMeasure({ phase: 'done', synced: false })
    }
    setBattery('')
  }

  // Debug readout (?debug): the preview pane can't screenshot WebGL, so state is shown as text.
  useEffect(() => {
    if (!showDebug) return
    const timer = window.setInterval(() => setDebug(engine.current?.debug ?? null), 300)
    return () => window.clearInterval(timer)
  }, [showDebug])

  const inset = layout.insets
  const asking = measure.phase === 'start' || measure.phase === 'end'
  const typed = batteryPercent(battery)
  return (
    <>
      <canvas ref={canvas} data-testid="stage-canvas" className="absolute inset-0 block size-full" />
      <div className="absolute inset-0" data-testid="stage-input" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />

      {stick && (
        <div aria-hidden className="pointer-events-none absolute">
          <div className="absolute rounded-full border-2 border-white/40 bg-black/20"
            style={{ left: stick.origin.x - STICK_RADIUS, top: stick.origin.y - STICK_RADIUS, width: STICK_RADIUS * 2, height: STICK_RADIUS * 2 }} />
          {(() => { const k = stickKnob(stick.origin, stick.at); return <div className="absolute size-10 rounded-full bg-white/70" style={{ left: k.x - 20, top: k.y - 20 }} /> })()}
        </div>
      )}

      {!fight && <button type="button" aria-label="Pause" onClick={() => setPaused(true)}
        className="absolute flex size-11 items-center justify-center rounded-full bg-black/40 text-lg font-bold text-white"
        style={{ left: inset.left + 10, top: inset.top + 10 }}>II</button>}

      {measure.phase === 'running' && (
        <div className="absolute rounded-full bg-black/50 px-3 py-1.5 text-sm font-semibold text-white" style={{ top: inset.top + 14, left: '50%', transform: 'translateX(-50%)' }}>
          Measuring · {clock(left)}
        </div>
      )}

      <div className="absolute flex items-end gap-4" style={{ right: inset.right + 18, bottom: inset.bottom + 18 }}>
        <button type="button" aria-label="Dash" className="flex items-center justify-center rounded-full bg-black/45 font-bold text-white active:bg-black/70"
          style={{ width: BUTTON_SIZE, height: BUTTON_SIZE }}
          onPointerDown={(ev) => { capture(ev.currentTarget, ev.pointerId); engine.current?.setDash(true) }}
          onPointerUp={() => engine.current?.setDash(false)} onPointerCancel={() => engine.current?.setDash(false)}>Dash</button>
        <button type="button" aria-label="Interact" onClick={interact}
          className="mb-10 flex items-center justify-center rounded-full bg-accent font-bold text-accent-ink" style={{ width: BUTTON_SIZE, height: BUTTON_SIZE }}>A</button>
      </div>

      {toast && <div className="absolute rounded-md bg-black/60 px-3 py-2 text-sm text-white" style={{ bottom: inset.bottom + 24, left: '50%', transform: 'translateX(-50%)' }}>{toast}</div>}

      {showDebug && debug && (
        <pre data-testid="stage-debug" className="pointer-events-none absolute rounded bg-black/60 p-2 text-[11px] leading-tight text-white"
          style={{ right: inset.right + 8, top: inset.top + 8 }}>
          {[`x ${debug.leader.x.toFixed(2)} z ${debug.leader.z.toFixed(2)} y ${debug.leader.y.toFixed(2)}`,
            `${debug.scene}${debug.floor ? ` ${debug.floor}` : ''} · ${debug.fps} fps · ${debug.drawCalls} calls · ${debug.triangles} tris`,
            `party ${debug.party.join(' ')} · ${debug.action}`,
            `lights ${debug.lights} · effects ${debug.effects ? 'on' : 'off'}`,
            `${debug.device.width}×${debug.device.height} @${debug.device.ratio} · saver ${debug.saver ? 'on' : 'off'}`,
            `stage ${layout.width}×${layout.height} ${layout.turned ? 'turned' : 'upright'} · insets ${inset.top} ${inset.right} ${inset.bottom} ${inset.left}`].join('\n')}
        </pre>
      )}

      {paused && !asking && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50" onPointerDown={(ev) => ev.stopPropagation()}>
          <div className="flex w-72 flex-col gap-2 rounded-lg bg-panel p-4 shadow-2" role="dialog" aria-label="Paused">
            <p className="font-display text-lg font-bold">Paused</p>
            <ToggleRow label="Battery saver" on={saver} onChange={setSaver} />
            <ToggleRow label="Auto-walk" on={auto} onChange={setAuto} />
            <button type="button" onClick={() => setScene(scene === 'room' ? 'town' : scene === 'town' ? 'dungeon' : 'room')} className="flex min-h-11 items-center justify-between rounded-sm bg-sunken px-3 text-ink">
              <span>Scene</span><span className="font-semibold text-accent">{scene === 'room' ? 'Room' : scene === 'town' ? 'Town' : `Dungeon · ${floor}`}</span>
            </button>
            {scene === 'dungeon' && <MenuButton onClick={() => { engine.current?.nextFloor(); setFloor(engine.current?.floorNumber ?? 1) }}>Next floor</MenuButton>}
            {measure.phase === 'running'
              ? <MenuButton onClick={() => setMeasure({ ...measure, phase: 'end' })}>Stop and save</MenuButton>
              : <MenuButton onClick={() => setMeasure({ phase: 'start' })}>Measure 10 min</MenuButton>}
            <button type="button" onClick={() => setFightKind(fightKind === 'random' ? 'miniboss' : fightKind === 'miniboss' ? 'boss' : 'random')}
              className="flex min-h-11 items-center justify-between rounded-sm bg-sunken px-3 text-ink">
              <span>Fight</span><span className="font-semibold text-accent">{FIGHT_LABEL[fightKind]}</span>
            </button>
            <MenuButton onClick={() => {
              engine.current?.stop()
              setPaused(false)
              setFight({ kind: fightKind, level: scene === 'dungeon' ? floor : 1, seed: 9_001 + fights.current++ })
            }}>Start fight</MenuButton>
            <MenuButton onClick={() => void navigate('/')}>Leave</MenuButton>
            <MenuButton primary onClick={() => setPaused(false)}>Resume</MenuButton>
          </div>
        </div>
      )}

      {asking && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50" onPointerDown={(ev) => ev.stopPropagation()}>
          <form className="flex w-72 flex-col gap-3 rounded-lg bg-panel p-4 shadow-2" role="dialog" aria-label="Battery"
            onSubmit={(ev) => { ev.preventDefault(); if (typed === null) return; if (measure.phase === 'start') startPlay(typed); else void endPlay(typed) }}>
            <label className="flex flex-col gap-1">
              <span className="font-display text-lg font-bold">{measure.phase === 'start' ? 'Battery now' : 'Battery at the end'}</span>
              <input autoFocus inputMode="numeric" value={battery} onChange={(ev) => setBattery(ev.target.value)} placeholder="%" aria-label="Battery percent"
                className="min-h-12 rounded-sm bg-sunken px-3 text-lg text-ink outline-none ring-accent focus:ring-2" />
            </label>
            <MenuButton primary disabled={typed === null} type="submit">{measure.phase === 'start' ? 'Start' : 'Save'}</MenuButton>
            <MenuButton onClick={() => (measure.phase === 'start' ? startPlay(null) : void endPlay(null))}>Without battery</MenuButton>
          </form>
        </div>
      )}

      {fight && engine.current && (
        <Suspense fallback={null}>
          <FightScreen layout={layout} renderer={engine.current.webgl} party={engine.current.partySources()} kind={fight.kind} level={fight.level} seed={fight.seed}
            onDone={() => { setFight(null); engine.current?.resize(layout.width, layout.height, window.devicePixelRatio || 1); engine.current?.start() }} />
        </Suspense>
      )}

      {(measure.phase === 'saving' || measure.phase === 'done') && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50" onPointerDown={(ev) => ev.stopPropagation()}>
          <div className="flex w-72 flex-col gap-3 rounded-lg bg-panel p-4 shadow-2" role="dialog" aria-label="Measured play">
            <p className="font-display text-lg font-bold">{measure.phase === 'saving' ? 'Saving' : measure.synced ? 'Saved' : 'Saved on this phone'}</p>
            {measure.phase === 'done' && !measure.synced && <p className="text-sm text-ink-soft">It syncs next time you're online.</p>}
            {measure.phase === 'done' && <MenuButton primary onClick={() => setMeasure({ phase: 'idle' })}>OK</MenuButton>}
          </div>
        </div>
      )}
    </>
  )
}

function MenuButton({ children, primary, ...rest }: { children: string; primary?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest}
      className={`min-h-11 rounded-sm px-3 font-semibold disabled:opacity-40 ${primary ? 'bg-accent text-accent-ink' : 'bg-sunken text-ink'}`}>
      {children}
    </button>
  )
}

function ToggleRow({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className="flex min-h-11 items-center justify-between rounded-sm bg-sunken px-3 text-ink">
      <span>{label}</span>
      <span className={`font-semibold ${on ? 'text-accent' : 'text-ink-soft'}`}>{on ? 'On' : 'Off'}</span>
    </button>
  )
}
