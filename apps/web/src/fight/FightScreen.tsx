// The fight screen (Q9, R10): the fight stage on the canvas and the slice's own controls over it (SL10): the party strip,
// the foes' intents and shields, the commands, the speeds, Skip and Auto, and the result. Rules come from the copied
// engine; this screen only plays its cues and sends the player's acts.
import {
  actFor, applyBattleAction, autoAction, battleActionsLeft, BATTLE_LIMIT_MAX, createBattle, fightCarry, forestFight, skillChoices, SLICE_PARTY,
  sliceParty, type BattleAction, type BattleAlly, type BattleCue, type BattleState, type FightCarry, type FightKind,
} from '@quest/domain/fight'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { WebGLRenderer } from 'three'
import { type ActorSource, type StageLayout } from '@luismlorenzana/uma-stage'
import { usePortraits } from '../roster/names'
import { KEY_SETS } from '../sprites/keySets'
import type { KeySource } from './keyActor'
import { applyShown, groupCues, shownFrom, type Shown } from './playback'
import { FightStage } from './stage'
import { WAVE_2 } from './waves'

export interface FightResult { outcome: 'victory' | 'loss' | 'fled'; carry: FightCarry[]; rounds: number }

interface Popup { key: number; id: string; text: string; tone: 'hit' | 'weak' | 'heal' | 'mp' | 'note' }

const CALLING: Record<string, string> = Object.fromEntries([
  ...SLICE_PARTY.map((p) => [String(p.outfitId), p.calling] as const),
  ...Object.entries(WAVE_2).map(([calling, id]) => [String(id), calling] as const),
].map(([id, calling]) => [id, calling.charAt(0).toUpperCase() + calling.slice(1)]))

/** Wave 2 on curve at a level (Q45's review): the slice's five classes, each Way's wave 2 lead in her place. */
function waveTwoParty(level: number): BattleAlly[] {
  return sliceParty(level).map((a, i) => ({ ...a, id: String(WAVE_2[SLICE_PARTY[i]!.calling]) }))
}
const SPEEDS = [1, 2, 4] as const
/** How long a fight waits for the adult keys before it starts on the sprites instead. */
const KEYS_WAIT_MS = 8000

/** The party's adult keys (Q45): null while they load, then whichever arrived (none when the pack can't be reached). */
function usePartyKeys(ids: readonly string[]): ReadonlyMap<string, KeySource> | null {
  const [keys, setKeys] = useState<ReadonlyMap<string, KeySource> | null>(null)
  const key = ids.join(',')
  useEffect(() => {
    const outfits = key.split(',').map(Number).filter((n) => Number.isFinite(n) && n > 0)
    let settled = false
    const done = (map: ReadonlyMap<string, KeySource>) => { if (!settled) { settled = true; setKeys(map) } }
    const timer = window.setTimeout(() => done(new Map()), KEYS_WAIT_MS)
    void Promise.all(outfits.map((id) => KEY_SETS.hold(id).catch(() => null))).then((sets) => {
      window.clearTimeout(timer)
      done(new Map(sets.flatMap((s, i) => (s ? [[String(outfits[i]), s as KeySource] as const] : []))))
    })
    return () => { settled = true; window.clearTimeout(timer); for (const id of outfits) KEY_SETS.release(id, performance.now()) }
  }, [key])
  return keys
}

export default function FightScreen({ layout, renderer, party, kind, level, seed, allies, wave = 1, canFlee = true, autoStart = false, reward, onAuto, onDone }: {
  layout: StageLayout
  renderer: WebGLRenderer
  /** The five's sets in party order. */
  party: readonly ActorSource[]
  kind: FightKind
  /** The foes' level. */
  level: number
  seed: number
  /** The party as it enters (Q20: each her own traveler, carrying her HP and MP); the five on curve at the foes' level when
   * none is given (the test room). */
  allies?: readonly BattleAlly[]
  /** The test room's adult review (Q45): wave 2's leads instead of the slice's five, when no party is given. */
  wave?: 1 | 2
  /** What a win pays, shown on its Victory (Q26): its gold and any materials. */
  reward?: { gold: number; items: string[] }
  /** Whether the party may flee (random fights; never a mini-boss or a boss, D21). */
  canFlee?: boolean
  /** Auto on from the start (a run remembers it between fights, Q11), and told when it changes. */
  autoStart?: boolean
  onAuto?: (on: boolean) => void
  onDone: (result: FightResult) => void
}) {
  const input = useMemo(() => forestFight(kind, level, seed, allies ? [...allies] : wave === 2 ? waveTwoParty(level) : sliceParty(level)), [kind, level, seed, allies, wave])
  const stage = useRef<FightStage | null>(null)
  const state = useRef<BattleState>(createBattle(input).state)
  const shown = useRef<Map<string, Shown>>(shownFrom(state.current))
  const [, redraw] = useState(0)
  const [phase, setPhase] = useState<'start' | 'choose' | 'playing' | 'over'>('start')
  const [auto, setAuto] = useState(autoStart)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1)
  const [menu, setMenu] = useState<'main' | 'skills'>('main')
  const [target, setTarget] = useState<string | null>(null)
  const [popups, setPopups] = useState<Popup[]>([])
  const [banner, setBanner] = useState<string | null>(null)
  const [paused, setPaused] = useState(false)
  const popupKey = useRef(0)
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const battlePortraits = usePortraits(input.allies.map(ally => Number(ally.id)), 'battle')
  const keys = usePartyKeys(useMemo(() => input.allies.map((a) => a.id), [input]))

  // The stage borrows the field's renderer for the fight, once the adult keys have arrived (or haven't, in time).
  useEffect(() => {
    if (!keys) return
    const sources = new Map(input.allies.map((a, i) => [a.id, party[i]!] as const))
    const s = new FightStage({ renderer, input, party: sources, keys, reducedMotion: reduced })
    stage.current = s
    s.resize(layout.width, layout.height, window.devicePixelRatio || 1)
    s.start()
    if (new URLSearchParams(window.location.search).has('debug')) (window as { questFight?: FightStage }).questFight = s
    const first = createBattle(input)
    state.current = first.state
    shown.current = shownFrom(first.state)
    void s.play(groupCues(first.cues, input), () => undefined).then(() => setPhase('choose'))
    return () => { s.dispose(); stage.current = null }
    // One stage for the fight's life, made once the keys are settled.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys])
  useEffect(() => stage.current?.resize(layout.width, layout.height, window.devicePixelRatio || 1), [layout])
  useEffect(() => stage.current?.setSpeed(speed), [speed])

  const pop = useCallback((id: string, text: string, tone: Popup['tone']) => {
    const key = ++popupKey.current
    setPopups((p) => [...p, { key, id, text, tone }])
    window.setTimeout(() => setPopups((p) => p.filter((x) => x.key !== key)), 900 / speed)
  }, [speed])

  const onCue = useCallback((cue: BattleCue) => {
    applyShown(shown.current, cue, input)
    if (cue.kind === 'hit') pop(cue.targetId, String(cue.amount), cue.weak ? 'weak' : 'hit')
    else if (cue.kind === 'heal') pop(cue.targetId, cue.label === 'Revived' ? 'Revived' : `+${cue.amount ?? 0}`, 'heal')
    else if (cue.kind === 'mp') pop(cue.targetId, `+${cue.amount ?? 0} MP`, 'mp')
    else if (cue.kind === 'break') pop(cue.targetId, 'Break', 'weak')
    else if (cue.kind === 'status' && cue.label) pop(cue.targetId, cue.label, 'note')
    else if (cue.kind === 'limit' || cue.kind === 'summon' || cue.kind === 'wave' || cue.kind === 'phase') setBanner(cue.label ?? null)
    else if (cue.kind === 'result') setBanner(cue.label === 'victory' ? 'Victory' : 'Defeat')
    redraw((n) => n + 1)
  }, [input, pop])

  const actor = state.current.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(state.current, u.id) > 0)
  const ally = actor ? input.allies.find((a) => a.id === actor.id) : undefined
  const foes = state.current.units.filter((u) => u.side === 'enemy' && u.hp > 0)
  const aim = target && foes.some((f) => f.id === target) ? target : foes[0]?.id ?? ''

  const settle = useCallback((next: BattleState) => {
    state.current = next
    shown.current = shownFrom(next)
    for (const a of input.allies) {
      const s = shown.current.get(a.id)
      stage.current?.setWeary(a.id, !!s && !s.down && s.hp / s.maxHp < 0.25)
    }
    setMenu('main')
    setBanner(null)
    setPhase(next.outcome === 'active' ? 'choose' : 'over')
  }, [input])

  const send = useCallback(async (action: BattleAction) => {
    const step = applyBattleAction(state.current, action)
    if (step.error) { setBanner(step.error === 'insufficient-mp' ? 'Not enough MP' : 'Not now'); return }
    setPhase('playing')
    await stage.current?.play(groupCues(step.cues, input), onCue)
    settle(step.state)
  }, [input, onCue, settle])

  // Auto plays each Uma's act as her turn comes.
  useEffect(() => {
    if (phase !== 'choose' || !auto || !actor) return
    const timer = window.setTimeout(() => void send(autoAction(state.current, actor.id)), 60)
    return () => window.clearTimeout(timer)
  }, [phase, auto, actor, send])

  /** Skip: on Auto, the whole fight to its end at once; otherwise the act playing now. */
  const skip = () => {
    if (!auto) { stage.current?.skip(); return }
    stage.current?.skip()
    let s = state.current
    for (let n = 0; n < 2_000 && s.outcome === 'active'; n++) {
      const a = s.units.find((u) => u.side === 'ally' && u.hp > 0 && battleActionsLeft(s, u.id) > 0)
      if (!a) break
      const step = applyBattleAction(s, autoAction(s, a.id))
      if (step.error) break
      s = step.state
    }
    stage.current?.settle(s)
    settle(s)
  }

  const limitAct = ally && actor && actor.limit >= BATTLE_LIMIT_MAX
    ? ([{ kind: 'limit', actorId: ally.id, targetId: aim }, ...(ally.inherits ?? []).map((i) => ({ kind: 'limit', actorId: ally.id, targetId: aim, hero: i.limit }))] as BattleAction[])
      .find((a) => !applyBattleAction(state.current, a).error)
    : undefined
  const hurtFriend = ally ? input.allies.filter((a) => a.id !== ally.id && !(shown.current.get(a.id)?.down))
    .sort((a, b) => (shown.current.get(a.id)!.hp / shown.current.get(a.id)!.maxHp) - (shown.current.get(b.id)!.hp / shown.current.get(b.id)!.maxHp))[0] : undefined
  const inset = layout.insets
  const at = (id: string) => stage.current?.project(id) ?? null
  const intents = new Map(state.current.intents.map((i) => [i.enemyId, i] as const))
  const moveLabel = (foeId: string, moveId: string) => {
    const f = [...input.enemies, ...(input.waves ?? []).flat()].find((e) => e.id === foeId)
    return [...(f?.moves ?? []), ...(f?.phaseTwo?.moves ?? [])].find((m) => m.id === moveId)?.label ?? ''
  }

  return (
    <div className="absolute inset-0" data-testid="fight">
      {/* Foes: a tap aims at one; above each, its shield and what it will do. */}
      {[...shown.current.entries()].filter(([id, s]) => s.present && !s.down && !input.allies.some((a) => a.id === id)).map(([id, s]) => {
        const p = at(id)
        if (!p) return null
        const intent = intents.get(id)
        const toward = intent ? (intent.targetId === 'all' ? 'All' : CALLING[intent.targetId] ?? '') : ''
        return (
          <button key={id} type="button" aria-label={`Aim at ${id}`} onClick={() => setTarget(id)}
            className={`absolute flex w-28 -translate-x-1/2 flex-col items-center gap-0.5 rounded-md p-1 text-[11px] text-white ${aim === id && phase === 'choose' ? 'bg-accent/40' : 'bg-black/35'}`}
            style={{ left: p.x, top: Math.max(inset.top + 40, p.y - 34) }}>
            <span className="h-1.5 w-full rounded bg-black/50"><span className="block h-full rounded bg-danger" style={{ width: `${(s.hp / s.maxHp) * 100}%` }} /></span>
            <span>{s.broken ? 'Broken' : '◆'.repeat(Math.min(8, s.shield))}</span>
            {intent && <span className="truncate opacity-90">{moveLabel(id, intent.moveId)}{toward ? ` → ${toward}` : ''}</span>}
          </button>
        )
      })}

      {/* Numbers where they land. */}
      {popups.map((p) => {
        const q = at(p.id)
        if (!q) return null
        const color = p.tone === 'weak' ? 'text-warning' : p.tone === 'heal' ? 'text-success' : p.tone === 'mp' ? 'text-info' : p.tone === 'note' ? 'text-white/80' : 'text-white'
        return <span key={p.key} className={`pointer-events-none absolute -translate-x-1/2 font-display text-lg font-bold drop-shadow ${color}`} style={{ left: q.x, top: q.y + 10 }}>{p.text}</span>
      })}

      {banner && <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-4 py-1.5 font-display text-base font-bold text-white" style={{ top: inset.top + 12 }}>{banner}</div>}

      {/* The fight's own pause (D21): resume, or flee a random fight with the HP the party has now. */}
      <button type="button" aria-label="Pause" onClick={() => setPaused(true)}
        className="absolute flex size-11 items-center justify-center rounded-full bg-black/45 text-lg font-bold text-white"
        style={{ left: inset.left + 10, top: inset.top + 10 }}>II</button>
      {paused && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50">
          <div className="flex w-64 flex-col gap-2 rounded-lg bg-panel p-4 shadow-2" role="dialog" aria-label="Fight paused">
            <p className="font-display text-lg font-bold">Paused</p>
            {canFlee && kind === 'random' && (
              <Cmd onClick={() => { stage.current?.skip(); onDone({ outcome: 'fled', carry: fightCarry(state.current), rounds: state.current.round }) }}>Flee</Cmd>
            )}
            {!(canFlee && kind === 'random') && <p className="text-sm text-ink-soft">No fleeing this one.</p>}
            <button type="button" className="min-h-11 rounded-sm bg-accent font-semibold text-accent-ink" onClick={() => setPaused(false)}>Resume</button>
          </div>
        </div>
      )}

      {/* Speed, Auto and Skip. */}
      <div className="absolute flex gap-2" style={{ top: inset.top + 10, right: inset.right + 10 }}>
        <button type="button" className="min-h-11 min-w-11 rounded-full bg-black/45 px-3 text-sm font-bold text-white" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!)}>{speed}×</button>
        <button type="button" aria-pressed={auto} className={`min-h-11 rounded-full px-3 text-sm font-bold ${auto ? 'bg-accent text-accent-ink' : 'bg-black/45 text-white'}`} onClick={() => { setAuto(!auto); onAuto?.(!auto) }}>Auto</button>
        <button type="button" className="min-h-11 rounded-full bg-black/45 px-3 text-sm font-bold text-white" onClick={skip}>Skip</button>
      </div>

      {/* The party strip. */}
      <div className="absolute flex gap-1.5" style={{ left: inset.left + 10, bottom: inset.bottom + 10 }}>
        {input.allies.map((a) => {
          const s = shown.current.get(a.id)!
          const u = state.current.units.find((x) => x.id === a.id)
          return (
            <div key={a.id} className={`w-[76px] rounded-md p-1.5 text-[11px] text-white ${actor?.id === a.id && phase === 'choose' ? 'bg-accent/50' : 'bg-black/50'} ${s.down ? 'opacity-50' : ''}`}>
              <div className="flex items-center gap-1 font-semibold">
                {battlePortraits[Number(a.id)] && <img src={battlePortraits[Number(a.id)]} alt=""
                  className="size-6 shrink-0 rounded-sm object-cover object-top" />}
                <span className="truncate">{CALLING[a.id]}</span>
              </div>
              <div className="mt-0.5 h-1.5 rounded bg-black/50"><div className="h-full rounded bg-success" style={{ width: `${(s.hp / s.maxHp) * 100}%` }} /></div>
              <div className="mt-0.5 flex justify-between"><span>{s.hp}</span><span className="text-info">{s.mp} MP</span></div>
              <div className="mt-0.5 h-1 rounded bg-black/50"><div className="h-full rounded bg-accent" style={{ width: `${((u?.limit ?? 0) / BATTLE_LIMIT_MAX) * 100}%` }} /></div>
            </div>
          )
        })}
      </div>

      {/* The commands for the Uma whose turn it is (Q45, D42): one short strip along the bottom, so the party's feet show;
          her skills open above it. */}
      {phase === 'choose' && !auto && ally && (
        <div className="absolute flex flex-col items-end gap-1.5" style={{ right: inset.right + 10, bottom: inset.bottom + 10 }}>
          {menu === 'skills' && (
            <div className="flex max-h-44 w-56 flex-col gap-1 overflow-y-auto rounded-lg bg-panel/95 p-2 shadow-2" role="menu" aria-label="Skills">
              {skillChoices(ally).map((sk) => (
                <Cmd key={sk.ref.id} disabled={(shown.current.get(ally.id)?.mp ?? 0) < sk.mp} onClick={() => void send(actFor(ally, aim, { skill: sk.ref }))}>
                  <span className="flex w-full justify-between"><span className="truncate">{sk.label}</span><span className="text-info">{sk.mp}</span></span>
                </Cmd>
              ))}
              <Cmd onClick={() => setMenu('main')}>Back</Cmd>
            </div>
          )}
          <div className="flex items-center gap-1.5 rounded-lg bg-panel/95 p-1.5 shadow-2" data-testid="commands">
            <div className="w-14 px-0.5 text-[11px] font-semibold leading-tight"><div className="truncate">{CALLING[ally.id]}</div><div className="text-info">{shown.current.get(ally.id)?.mp} MP</div></div>
            <Cmd onClick={() => void send(actFor(ally, aim, {}))}>Attack</Cmd>
            <Cmd onClick={() => setMenu(menu === 'skills' ? 'main' : 'skills')}>Skill</Cmd>
            <Cmd disabled={!hurtFriend} onClick={() => hurtFriend && void send({ kind: 'guard', actorId: ally.id, targetId: hurtFriend.id })}>Guard</Cmd>
            <Cmd disabled={!limitAct} onClick={() => limitAct && void send(limitAct)}>Limit</Cmd>
          </div>
        </div>
      )}

      {!keys && <div className="pointer-events-none absolute inset-0 flex items-center justify-center"><span className="rounded-full bg-black/55 px-4 py-1.5 text-sm font-semibold text-white">Getting ready…</span></div>}

      {phase === 'over' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <div className="flex w-64 flex-col gap-3 rounded-lg bg-panel p-4 shadow-2" role="dialog" aria-label="Fight over">
            <p className="font-display text-xl font-bold">{state.current.outcome === 'victory' ? 'Victory' : 'Defeat'}</p>
            <p className="text-sm text-ink-soft">Round {state.current.round}</p>
            {reward && state.current.outcome === 'victory' && (
              <p className="text-sm font-semibold" data-testid="fight-reward">+{reward.gold} gold{reward.items.length ? ` · ${reward.items.join(' · ')}` : ''}</p>
            )}
            <button type="button" className="min-h-11 rounded-sm bg-accent font-semibold text-accent-ink"
              onClick={() => onDone({ outcome: state.current.outcome === 'victory' ? 'victory' : 'loss', carry: fightCarry(state.current), rounds: state.current.round })}>Continue</button>
          </div>
        </div>
      )}
    </div>
  )
}

function Cmd({ children, disabled, onClick }: { children: React.ReactNode; disabled?: boolean; onClick: () => void }) {
  return <button type="button" disabled={disabled} onClick={onClick} className="min-h-11 min-w-14 rounded-sm bg-sunken px-2 text-sm font-semibold text-ink disabled:opacity-40">{children}</button>
}
