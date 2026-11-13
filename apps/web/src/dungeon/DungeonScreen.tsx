// The dungeon screen (Q11, R12; any band-1 dungeon by id since Q24): a run through a dungeon's five floors on the turned stage. The field is Q4–Q6's engine on
// Q10's floors; the rules are the run director's (director.ts) and the domain's; this screen draws the slice's own HUD and
// menus over the canvas (SL10), opens each fight on Q9's fight screen, saves every change to the run and records each
// floor as it's played (R17). Q12 adds the chapter's boss scene, chests paying into the save's gold and bag, and items on
// the Party sheet. Q20 plays the active party's run, each Uma as her own traveler, and pays EXP and JP after every win.
// Loaded on demand with three.js (N1).
import { Button, readPref, Sheet, writePref } from '@luismlorenzana/uma-kit/ui'
import {
  activeParty, addMaterials, bossDrop, chapterState, clearDungeon, dropWords, dueScene, DUNGEONS, expToNext, fieldOrderOf, fightGold, firstClearGold, generateDungeon,
  isBuilt, ITEM_IDS, partyRun, roomsOf, STAND_IN_CHAPTER, WAY_NAME, withFlag, type Drop, type DungeonInfo, type ItemId, type PartyRun,
} from '@quest/domain'
import {
  changeFloor, earnFight, ITEMS, newRun, partyBuilder, runFieldSkills, runFound, runStatus, SLICE_PARTY, slotOpened, applyItem, type Encounters,
  type RpgNodeRef,
} from '@quest/domain/fight'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { APP_BUILD_ID } from '../app/build'
import type { FightResult } from '../fight/FightScreen'
import { standInFoe } from '../fight/foeSets'
import { loadOutfitStats, outfitStats, useOutfitStats } from '../master/outfits'
import { flushMeasurements, saveMeasurement } from '../measure/queue'
import { buildMeasurement, chunkSizes } from '../measure/recorder'
import { changeSave, saveRun, useGame } from '../save/game'
import { BATCH_1, BATCH_SETS } from '../sprites/batch1'
import { KEY_SETS } from '../sprites/keySets'
import { capture, initialSaver, standalone, ToggleRow, StageEngine, BUTTON_SIZE, STILL, TurnedStage, type StageLayout, useFieldInput } from '@luismlorenzana/uma-stage'
import { loadBiomeKit } from '../stage/world/kits'
import { TravelerSheet } from '../party/TravelerSheet'
import { MaterialChips } from '../town/ShopPanel'
import { nameOr, useNames } from '../roster/names'
import { loadRoster, useRoster } from '../roster/roster'
import { useScenes } from '../story/useScenes'
import { dungeonWords, leaveWords, RunDirector, type DirectorUi, type FightRequest, type FloorStat } from './director'

const FightScreen = lazy(() => import('../fight/FightScreen'))
/** "EXP 40 / 152 · JP 90": toward her next level, and her unspent Job Points. */
const expWords = (t: { level: number; exp: number; jp: number }): string =>
  `${t.level >= 50 ? 'EXP max' : `EXP ${t.exp} / ${expToNext(t.level)}`} · JP ${t.jp.toLocaleString('en-US')}`
/** The visible foes' bodies (Q16's stand-ins until its art lands). */
const FOE_BODY = { miniboss: ['forest-boar', 'sub-boss'], boss: ['forest-guardian', 'boss'] } as const
const CALLING: Record<number, string> = Object.fromEntries(SLICE_PARTY.map((p) => [p.outfitId, p.calling.charAt(0).toUpperCase() + p.calling.slice(1)]))
const CHAPTER = STAND_IN_CHAPTER
/** Each Uma as her traveler is now, on her outfit's stats (the average outfit until master data's arrive). */
const currentBuild = () => partyBuilder(useGame.getState().save!.travelers, outfitStats)

/** Encounters (DN8): Normal or Half, remembered on this device, never in the save. */
function initialEncounters(): Encounters {
  return readPref('encounters') === 'half' ? 'half' : 'normal'
}
/** Sweeps (SP41): on unless turned off, remembered on this device like Encounters. */
const initialSweeps = (): boolean => readPref('sweeps') !== 'off'

/** What a won fight pays, shown on its Victory (Q26): its gold, a mini-boss's or boss's drop, a first clear's bonus. */
export interface FightPay { gold: number; drops: Drop[]; firstClear: number }
function payFor(kind: FightRequest['kind'], level: number, info: DungeonInfo, clearedBefore: boolean): FightPay {
  const drops = kind === 'random' ? [] : [bossDrop(kind, info, clearedBefore)]
  return { gold: fightGold(kind, level), drops, firstClear: kind === 'boss' && !clearedBefore ? firstClearGold(level) : 0 }
}
const setFlag = (flag: string, set: boolean) => void changeSave((s) => { const story = withFlag(s.story, flag, set); return story === s.story ? s : { ...s, story } })

export default function DungeonScreen() {
  const save = useGame((g) => g.save)
  const { id } = useParams()
  // The party stands on its outfits' own stats (Q20): the field waits for them, once, so a run never changes them midway.
  const outfits = useOutfitStats()
  useEffect(() => { void loadOutfitStats(); void loadRoster() }, [])
  // Only built dungeons have a screen (Q22, Q24); any other id goes to the map.
  const info = id && isBuilt(id) ? DUNGEONS[id] : undefined
  if (!info) return <Navigate to="/map" replace />
  // A party with a run open elsewhere goes back to it (one run a party, SP36).
  const open = save && activeParty(save)?.run
  if (open && open.dungeonId !== info.id) return <Navigate to={`/dungeon/${open.dungeonId}`} replace />
  if (!save || !outfits) return <div className="fixed inset-0 flex items-center justify-center bg-page text-ink-soft">Loading</div>
  // A save with no party yet (a new game, Q64) starts at the title.
  if (!save.parties.length) return <Navigate to="/" replace />
  return <TurnedStage>{(layout) => <Field key={info.id} layout={layout} info={info} />}</TurnedStage>
}

function Field({ layout, info }: { layout: StageLayout; info: DungeonInfo }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const save = useGame((g) => g.save)!
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<StageEngine | null>(null)
  const director = useRef<RunDirector | null>(null)
  const layoutRef = useRef(layout)
  const spriteBytes = useRef<Record<string, number>>({})
  const fightAuto = useRef(false)
  const [run, setRun] = useState<PartyRun | null>(null)
  const [fight, setFight] = useState<FightRequest | null>(null)
  const [exploring, setExploring] = useState(false)
  const [menu, setMenu] = useState<null | 'pause' | 'party'>(null)
  /** The traveler whose sheet is open (Q28), from the Party sheet. */
  const [sheetId, setSheetId] = useState<number | null>(null)
  const roster = useRoster(save.travelers)
  const names = useNames(roster.map((e) => e.outfitId))
  /** Her name from master data, else her Way's; a ref so the run's callbacks read the latest. */
  const nameRef = useRef((id: number) => nameOr(names, roster, id))
  nameRef.current = (id: number) => nameOr(names, roster, id)
  const wayWord = (id: number) => { const w = roster.find((e) => e.outfitId === id)?.way; return w ? WAY_NAME[w] : CALLING[id] ?? '' }
  const [item, setItem] = useState<ItemId | null>(null)
  const [ending, setEnding] = useState(false)
  const [cleared, setCleared] = useState(false)
  /** The boss's first clear and claim, for the cleared dialog (SP39, SP40). */
  const [clearNote, setClearNote] = useState<{ firstClear: number; claimed: boolean } | null>(null)
  const [sweepsOn, setSweepsOn] = useState(initialSweeps)
  const sweepsRef = useRef(sweepsOn)
  sweepsRef.current = sweepsOn
  /** The last win's pay and growth, for a sweep's line. */
  const lastWin = useRef<{ gold: number; exp: number } | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [hud, setHud] = useState<{ danger: number; prompt: string | null }>({ danger: 0, prompt: null })
  const [encounters, setEncounters] = useState<Encounters>(initialEncounters)
  const [saver, setSaver] = useState(initialSaver)
  const scenes = useScenes(engine, layout, (id) => CALLING[id] ?? 'Someone')
  const playScene = useRef(scenes.play)
  playScene.current = scenes.play
  const showDebug = params.has('debug')
  layoutRef.current = layout

  // The run, the engine and the director live as long as the screen.
  useEffect(() => {
    const current = useGame.getState().save
    const party = current && activeParty(current)
    if (!canvas.current || !current || !party) return
    // A reopened run starts at its last waystone (DN18); none open starts a new one on the dungeon's own seed (SP38).
    const stored = partyRun(current, party.id)
    let opened = stored ?? newRun(current, party.id, info.id, currentBuild())
    if (opened.floor !== opened.waystone) opened = changeFloor(opened, opened.waystone)
    if (!stored || opened.floor !== stored.floor) void saveRun(opened)
    // The dungeon is a reached place on the world map (CM24).
    void changeSave((s) => (s.story.places.includes(info.id) ? s : { ...s, story: { ...s.story, places: [...s.story.places, info.id] } }))
    setRun(opened)
    const e = new StageEngine(canvas.current, { saver: initialSaver() })
    engine.current = e
    // Its biome's kit (Q7, Q37; Q33, Q24): the floor builds on the stand-in until the kit's page loads, then rebuilds on it.
    void loadBiomeKit(info.biome).then((kit) => { if (kit && engine.current === e) e.setKit('biome', kit) })
    const order = fieldOrderOf(party)
    e.setPartyOrder(order)
    e.resize(layout.width, layout.height, window.devicePixelRatio || 1)
    let toastTimer = 0
    const say = (text: string, ms = 2200) => {
      setToast(text)
      window.clearTimeout(toastTimer)
      toastTimer = window.setTimeout(() => setToast(null), ms)
    }
    const ui: DirectorUi = {
      say,
      changed: (next) => { setRun(next); void saveRun(next) },
      fight: (request) => {
        setMenu(null)
        // Sweeps (SP41): a random fight in a cleared dungeon, its foes five levels under the party, plays itself on Auto;
        // one it wouldn't win opens on the fight screen at its start.
        const now = useGame.getState().save
        const p = now && activeParty(now)
        if (request.kind === 'random' && now && p) {
          const levels = p.members.map((m) => now.travelers[String(m)]?.level ?? 1)
          const avg = levels.reduce((a, b) => a + b, 0) / Math.max(1, levels.length)
          void import('@quest/domain/fight').then(({ forestFight, sweepFight, sweeps }) => {
            if (!sweeps({ on: sweepsRef.current, cleared: p.cleared.includes(info.id), foeLevel: request.level, partyAverage: avg })) { e.stop(); setFight(request); return }
            const swept = sweepFight(forestFight('random', request.level, request.seed, request.allies))
            if (!swept) { e.stop(); setFight(request); return }
            lastWin.current = null
            director.current?.fightDone(swept)
            const w = lastWin.current as { gold: number; exp: number } | null
            say(`Swept: ${swept.foes} foes · +${w?.exp ?? 0} EXP · +${w?.gold ?? 0} gold`)
          })
          return
        }
        // The chapter's boss meets the party with its scene first (CM26), then the fight.
        const story = useGame.getState().save?.story
        const scene = request.kind === 'boss' && story ? dueScene(CHAPTER, story, { place: info.id, trigger: { kind: 'boss' } }) : null
        if (!scene) { e.stop(); setFight(request); return }
        void playScene.current(scene, setFlag).finally(() => { e.stop(); setFight(request) })
      },
      exploring: setExploring,
      cleared: () => setCleared(true),
      leave: () => void navigate('/map'),
      floorDone: (stat) => void recordFloor(e, stat),
      // A chest (SP48, SP52): its gold and, in half of them, a material, into the save's purse and materials.
      found: (reward) => void changeSave((s) => ({ ...s, gold: s.gold + reward.gold, materials: reward.material ? addMaterials(s.materials, [reward.material]) : s.materials })),
      beaten: (kind) => {
        const story = useGame.getState().save?.story
        if (kind === 'boss' && story && chapterState(CHAPTER, story) === 'open') setFlag(CHAPTER.bossFlag, true)
      },
      // Growth (SP18–SP20): EXP and JP into each standing Uma's traveler the moment the fight ends; a level gained raises
      // what she carries out by its gain, and says so.
      won: (request, next) => {
        const s = useGame.getState().save
        if (!s) return next
        const earned = earnFight({ travelers: s.travelers, run: next, foeLevel: request.level, kind: request.kind, outfits: outfitStats })
        // Pay (Q26, SP47, SP52, SP39, SP40): the fight's gold, a mini-boss's or boss's drop (doubled before the first clear),
        // and on the boss the first clear's bonus, the claim, the register and each member's path.
        const p = activeParty(s)
        const clearedBefore = !!p?.cleared.includes(info.id)
        const pay = payFor(request.kind, request.level, info, clearedBefore)
        const members = next.party.map((u) => u.outfitId)
        void changeSave((x) => {
          let out = { ...x, travelers: earned.gains.length ? { ...x.travelers, ...earned.travelers } : x.travelers, gold: x.gold + pay.gold + pay.firstClear,
            materials: addMaterials(x.materials, pay.drops) }
          if (request.kind === 'boss' && p) {
            const clear = clearDungeon(out, p.id, info.id, members)
            out = clear.save
            setClearNote({ firstClear: clear.firstClear ? pay.firstClear : 0, claimed: clear.claimed })
          }
          return out
        })
        if (pay.drops.length) say(`${pay.drops.map(dropWords).join(' · ')}${pay.firstClear ? ` · first clear +${pay.firstClear} gold` : ''}`, 3200)
        const standing = earned.gains.length
        lastWin.current = { gold: pay.gold, exp: standing ? Math.round(earned.gains.reduce((n, g) => n + g.exp, 0) / standing) : 0 }
        const ups = earned.gains.filter((g) => g.levels > 0)
        // The level-up toast (Q28): her name, her new level, and a skill slot when one opens (Lv 10, 20, 30, 40).
        if (ups.length) say(`Level up! ${ups.map((g) => `${nameRef.current(g.outfitId)} Lv ${g.level}${slotOpened(g.level - g.levels, g.level) ? ', a new skill slot' : ''}`).join(' · ')}`, 3500)
        return earned.run
      },
    }
    const recordFloor = async (eng: StageEngine, stat: FloorStat) => {
      const fps = eng.record.stats()
      eng.beginRecord()
      const l = layoutRef.current
      try {
        await saveMeasurement(buildMeasurement({
          id: crypto.randomUUID(), build: APP_BUILD_ID, kind: 'run', fights: stat.fights, scene: `${opened.dungeonId}-${stat.floor}`,
          startedAt: stat.startedAt, endedAt: new Date().toISOString(), durationMs: stat.ms, fps, loads: {},
          chunks: { ...(await chunkSizes()), ...spriteBytes.current },
          device: { dpr: window.devicePixelRatio || 1, width: l.width, height: l.height, saver: readPref('saver') === 'on', standalone: standalone() },
          battery: null,
        }))
      } catch { /* a record that can't be kept never stops the run */ }
    }
    const dungeon = generateDungeon({ id: opened.dungeonId, biome: info.biome, level: info.level, seed: opened.seed, designs: roomsOf(info) })
    const d = new RunDirector(e, dungeon, opened, ui, (kind) => standInFoe(FOE_BODY[kind][0], FOE_BODY[kind][1]),
      { encounters: initialEncounters(), clock: () => Date.now(), iso: () => new Date().toISOString(), build: currentBuild })
    director.current = d
    d.show(opened.floor, 'waystone')
    e.beginRecord()
    e.setOnStep((info) => d.step(info))
    e.start()
    const onVisible = () => (document.visibilityState === 'visible' ? (d.fighting ? undefined : e.start()) : e.stop())
    document.addEventListener('visibilitychange', onVisible)
    void flushMeasurements()
    // Batch 1 from master data (Q6): the stand-ins walk until each set arrives.
    let live = true
    BATCH_SETS.sweep(performance.now())
    KEY_SETS.sweep(performance.now())
    // The adult keys for her fights (Q45), so the first fight starts at once.
    for (const id of BATCH_1) void KEY_SETS.hold(id).catch(() => null)
    void Promise.all(order.map((id) => BATCH_SETS.hold(id).catch(() => null))).then((sets) => {
      if (!live) return
      e.setParty(sets.map((s) => (s ? { set: s.set, pages: s.pages } : null)))
      spriteBytes.current = Object.assign({}, ...sets.map((s) => s?.bytes ?? {}))
    })
    return () => {
      live = false
      window.clearTimeout(toastTimer)
      d.endFloor()
      for (const id of BATCH_1) { BATCH_SETS.release(id, performance.now()); KEY_SETS.release(id, performance.now()) }
      document.removeEventListener('visibilitychange', onVisible)
      e.dispose()
      engine.current = null
      director.current = null
    }
    // Made once; resizes come through the next effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { if (!fight) engine.current?.resize(layout.width, layout.height, window.devicePixelRatio || 1) }, [layout, fight])
  useEffect(() => { engine.current?.setSaver(saver); writePref('saver', saver ? 'on' : 'off') }, [saver])
  useEffect(() => { if (director.current) director.current.encounters = encounters; writePref('encounters', encounters) }, [encounters])
  useEffect(() => { writePref('sweeps', sweepsOn ? 'on' : 'off') }, [sweepsOn])
  useEffect(() => {
    if (!showDebug) return
    const w = window as { questStage?: StageEngine | null; questRun?: RunDirector | null }
    w.questStage = engine.current
    w.questRun = director.current
    return () => { w.questStage = null; w.questRun = null }
  }, [showDebug, run])

  // The HUD: the danger meter and what Interact would do, a few times a second.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const d = director.current
      if (!d) return
      const next = { danger: d.danger, prompt: d.prompt(Date.now()) }
      setHud((h) => (Math.abs(h.danger - next.danger) < 0.01 && h.prompt === next.prompt ? h : next))
    }, 200)
    return () => window.clearInterval(timer)
  }, [])

  const busy = !!fight || !!menu || sheetId !== null || cleared || scenes.playing
  const openMenu = (which: 'pause' | 'party') => { director.current?.setExplore(false); engine.current?.setMove(STILL); setEnding(false); setItem(null); setMenu(which) }
  const input = useFieldInput({
    layout, engine, enabled: !busy,
    onInteract: () => director.current?.interact(),
    onEscape: () => { if (!fight && !cleared && !scenes.playing) { if (menu) setMenu(null); else openMenu('pause') } },
    onManual: () => director.current?.setExplore(false),
  })

  const endFight = (result: FightResult) => {
    setFight(null)
    director.current?.fightDone(result)
    engine.current?.resize(layout.width, layout.height, window.devicePixelRatio || 1)
    engine.current?.start()
  }
  const leaveRun = (end: boolean) => {
    director.current?.endFloor()
    if (end) void saveRun(null)
    void navigate('/map')
  }
  const use = (id: ItemId, target?: number) => {
    const d = director.current
    if (!d) return
    const used = applyItem(d.run, d.build, save.bag, id, target)
    if ('error' in used) { setToast(used.error === 'nothing-to-do' ? 'It would do nothing' : used.error === 'none-left' ? 'None left' : 'Pick an Uma'); return }
    d.replaceRun(used.run)
    void changeSave((s) => ({ ...s, bag: used.bag }))
    setItem(null)
    setToast(`${ITEMS[id].label} used`)
  }

  const inset = layout.insets
  const build = partyBuilder(save.travelers, outfitStats)
  const level = director.current?.level ?? 1
  const status = run ? runStatus(run, build) : []
  const traveler = (outfitId: number) => save.travelers[String(outfitId)]
  const found = run ? runFound(run) : { gold: 0, materials: [] as Drop[] }
  const fightPay = fight ? payFor(fight.kind, fight.level, info, !!activeParty(save)?.cleared.includes(info.id)) : null
  const fightOrder = run ? run.party.map((u) => u.outfitId) : []
  return (
    <>
      <canvas ref={canvas} data-testid="stage-canvas" className="absolute inset-0 block size-full" />
      <div className="absolute inset-0" data-testid="stage-input" {...input.handlers} />
      {input.stickView}

      {!fight && !scenes.playing && run && (
        <>
          <button type="button" aria-label="Pause" onClick={() => openMenu('pause')}
            className="absolute flex size-11 items-center justify-center rounded-full bg-black/40 text-lg font-bold text-white"
            style={{ left: inset.left + 10, top: inset.top + 10 }}>II</button>

          {/* The floor and the danger meter (DN7): full starts a fight. */}
          <div className="pointer-events-none absolute flex flex-col items-center gap-1 rounded-md bg-black/45 px-3 py-1.5 text-white"
            style={{ top: inset.top + 10, left: '50%', transform: 'translateX(-50%)' }} data-testid="danger">
            <span className="text-xs font-semibold tracking-wide">Floor {run.floor} · Lv {level}</span>
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/25" role="meter" aria-label="Danger" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hud.danger * 100)}>
              <div className="h-full rounded-full" style={{ width: `${hud.danger * 100}%`, background: hud.danger > 0.75 ? '#e5484d' : hud.danger > 0.45 ? '#f5a524' : '#7ff0e0' }} />
            </div>
          </div>

          {/* The party strip: each Uma's HP and MP. */}
          <div className="pointer-events-none absolute flex gap-1.5" style={{ top: inset.top + 10, right: inset.right + 10 }} data-testid="party-strip">
            {status.map((u) => (
              <div key={u.outfitId} className={`flex w-12 flex-col gap-0.5 rounded bg-black/45 px-1 py-1 text-[10px] font-semibold text-white ${u.down ? 'opacity-50' : ''}`}>
                <span className="truncate">{wayWord(u.outfitId)} <span className="font-normal opacity-80">{traveler(u.outfitId)?.level ?? 1}</span></span>
                <div className="h-1 rounded-full bg-white/25"><div className="h-full rounded-full" style={{ width: `${(u.hp / u.maxHp) * 100}%`, background: u.hp < u.maxHp / 4 ? '#e5484d' : '#46a758' }} /></div>
                <div className="h-1 rounded-full bg-white/25"><div className="h-full rounded-full bg-sky-400" style={{ width: `${u.maxMp ? (u.mp / u.maxMp) * 100 : 0}%` }} /></div>
              </div>
            ))}
          </div>

          <div className="absolute flex items-end gap-4" style={{ right: inset.right + 18, bottom: inset.bottom + 18 }}>
            <div className="flex flex-col items-center gap-3">
              <button type="button" aria-pressed={exploring} onClick={() => director.current?.setExplore(!exploring)}
                className={`min-h-11 rounded-full px-4 text-sm font-bold ${exploring ? 'bg-accent text-accent-ink' : 'bg-black/45 text-white'}`}>Explore</button>
              <button type="button" aria-label="Dash" className="flex items-center justify-center rounded-full bg-black/45 font-bold text-white active:bg-black/70"
                style={{ width: BUTTON_SIZE, height: BUTTON_SIZE }}
                onPointerDown={(ev) => { capture(ev.currentTarget, ev.pointerId); engine.current?.setDash(true) }}
                onPointerUp={() => engine.current?.setDash(false)} onPointerCancel={() => engine.current?.setDash(false)}>Dash</button>
            </div>
            <div className="mb-10 flex flex-col items-center gap-2">
              {hud.prompt && <span className="rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-white" data-testid="prompt">{hud.prompt}</span>}
              <button type="button" aria-label="Interact" onClick={() => { if (!busy) director.current?.interact() }}
                className={`flex items-center justify-center rounded-full font-bold ${hud.prompt ? 'bg-accent text-accent-ink' : 'bg-black/45 text-white'}`} style={{ width: BUTTON_SIZE, height: BUTTON_SIZE }}>A</button>
            </div>
          </div>
        </>
      )}

      {toast && !fight && !scenes.playing && (
        <div className="pointer-events-none absolute max-w-[60%] rounded-md bg-black/65 px-3 py-2 text-center text-sm text-white" role="status"
          style={{ bottom: inset.bottom + 24, left: '50%', transform: 'translateX(-50%)' }}>{toast}</div>
      )}

      {showDebug && run && (
        <pre data-testid="stage-debug" className="pointer-events-none absolute rounded bg-black/60 p-2 text-[11px] leading-tight text-white" style={{ left: inset.left + 64, top: inset.top + 8 }}>
          {[`floor ${run.floor} · waystone ${run.waystone} · fights ${run.fightCount}`, `seen ${run.roomsSeen.length} · chests ${run.chests.join(' ') || '-'}`,
            `danger ${hud.danger.toFixed(2)} · explore ${exploring ? 'on' : 'off'} · gold ${save.gold}`].join('\n')}
        </pre>
      )}

      <Sheet open={menu === 'pause' && !!run} onClose={() => setMenu(null)} title="Paused"
        footer={<Button className="w-full" onClick={() => setMenu(null)}>Resume</Button>}>
        <div className="flex flex-col gap-2">
          <Button variant="secondary" size="sm" onClick={() => setMenu('party')}>Party</Button>
          <ToggleRow label="Encounters" on={encounters === 'normal'} value={encounters === 'normal' ? 'Normal' : 'Half'} onChange={(on) => setEncounters(on ? 'normal' : 'half')} />
          <ToggleRow label="Sweeps" on={sweepsOn} onChange={setSweepsOn} />
          <ToggleRow label="Battery saver" on={saver} onChange={setSaver} />
          <Button variant="secondary" size="sm" onClick={() => leaveRun(false)}>{leaveWords(info.id)}</Button>
          <Button variant={ending ? 'destructive' : 'secondary'} size="sm" onClick={() => (ending ? leaveRun(true) : setEnding(true))}>{ending ? 'Tap again to end the run' : 'End the run'}</Button>
        </div>
      </Sheet>

      <Sheet open={menu === 'party' && !!run} onClose={() => setMenu(null)} title={run ? `Party · Floor ${run.floor}` : 'Party'}
        footer={<div className="flex items-center gap-3"><span className="whitespace-nowrap text-sm font-semibold tabular-nums" data-testid="purse">{save.gold} gold</span><Button variant="secondary" className="w-full" onClick={() => setMenu('pause')}>Back</Button></div>}>
        {run && (
          <div className="flex flex-col gap-2">
            {status.map((u) => {
              const pickable = item === 'tonic' ? !u.down && u.hp < u.maxHp : item === 'revive' ? u.down : false
              return (
                <div key={u.outfitId} className="flex items-center gap-2">
                <button type="button" disabled={!!item && !pickable} onClick={() => { if (item && pickable) use(item, u.outfitId) }}
                  className={`flex min-h-11 flex-1 items-center justify-between gap-3 rounded-sm px-3 py-2 text-left text-sm ${pickable ? 'bg-accent-wash ring-2 ring-accent' : 'bg-sunken'} disabled:opacity-50`}>
                  <span className="flex flex-col">
                    <span className="font-semibold">{nameRef.current(u.outfitId)} · Lv {traveler(u.outfitId)?.level ?? 1}{u.down && <span className="ml-2 text-xs text-ink-soft">Down</span>}</span>
                    {traveler(u.outfitId) && <span className="text-xs text-ink-soft tabular-nums">{expWords(traveler(u.outfitId)!)}</span>}
                  </span>
                  <span className="tabular-nums">HP {u.hp}/{u.maxHp} · MP {u.mp}/{u.maxMp}</span>
                </button>
                <Button size="sm" variant="secondary" aria-label={`${nameRef.current(u.outfitId)}'s sheet`} disabled={!!item} onClick={() => { setMenu(null); setSheetId(u.outfitId) }}>Sheet</Button>
                </div>
              )
            })}
            {item && <p className="text-sm text-ink-soft">{ITEMS[item].label}: pick an Uma.</p>}
            {runFieldSkills(run, build).map((caster) => caster.skills.map((s) => (
              <Button variant="secondary" size="sm" key={`${caster.outfitId}-${s.ref.id}`} disabled={!s.affordable} onClick={() => director.current?.cast(caster.outfitId, s.ref as RpgNodeRef)}>
                {`${nameRef.current(caster.outfitId)}: ${s.label} · ${s.mp} MP`}
              </Button>
            )))}
            <div className="flex flex-wrap gap-2">
              {ITEM_IDS.map((id) => (
                <Button variant={item === id ? 'primary' : 'secondary'} size="sm" key={id} disabled={save.bag[id] === 0} onClick={() => (id === 'party-meal' ? use(id) : setItem(item === id ? null : id))}>
                  {`${ITEMS[id].label} ×${save.bag[id]}`}
                </Button>
              ))}
            </div>
            <MaterialChips materials={save.materials} />
            <p className="text-sm text-ink-soft">Fights {run.fightCount} · chests here gave {found.gold} gold · {save.gold} gold</p>
          </div>
        )}
      </Sheet>

      {sheetId !== null && (
        <TravelerSheet save={save} roster={roster} outfitId={sheetId} atInn={false} insets={inset} onClose={() => { setSheetId(null); setMenu('party') }} />
      )}

      {cleared && run && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/55" onPointerDown={(ev) => ev.stopPropagation()}>
          <div className="flex w-80 flex-col gap-3 rounded-lg bg-panel p-4 shadow-2" role="dialog" aria-label="Dungeon cleared">
            <p className="font-display text-xl font-bold">{dungeonWords(info.id).replace(/^the /, 'The ')} is cleared</p>
            <p className="text-sm text-ink-soft">{run.fightCount} fights · its chests gave {found.gold} gold{found.materials.length ? ` and ${found.materials.map(dropWords).join(', ')}` : ''}</p>
            {clearNote?.firstClear ? <p className="text-sm font-semibold">First clear: +{clearNote.firstClear} gold</p> : null}
            {clearNote?.claimed ? <p className="text-sm font-semibold">{activeParty(save)?.id ?? 'Your party'} claims {dungeonWords(info.id)}: its pennant flies on the map</p> : null}
            <Button onClick={() => leaveRun(true)}>{leaveWords(info.id)}</Button>
          </div>
        </div>
      )}

      {scenes.layer}

      {fight && engine.current && (
        <Suspense fallback={null}>
          <FightScreen layout={layout} renderer={engine.current.webgl} party={engine.current.partySourcesFor(fightOrder)} kind={fight.kind} level={fight.level} seed={fight.seed}
            allies={fight.allies} canFlee={fight.kind === 'random'} {...(fightPay ? { reward: { gold: fightPay.gold + fightPay.firstClear, items: fightPay.drops.map(dropWords) } } : {})} autoStart={fightAuto.current} onAuto={(on) => { fightAuto.current = on }} onDone={endFight} />
        </Suspense>
      )}
    </>
  )
}
