// A new game (Q64; the design's docs/design/new-game.md): the lean opening, then Choose five, then the Hub. Only for a
// save with no party; a save with one goes back to the title. The opening is the story pack's (or its three-line
// placeholder), played in the text box over a dusk backdrop; Choose five offers the cast slot's travelers (the story
// pack's, or the ten known), each with her bust and name from master data. Loaded on demand.
import { Button, Tabs } from '@luismlorenzana/uma-kit/ui'
import {
  CLASS_NAME, noHealer, PICK_WORDS, pickBlock, PARTY_SIZE, startClassOf, startParty, suggest, swapIn, WAY_NAME, WAYS, withFlag,
  type Step, type Way,
} from '@quest/domain'
import { AVERAGE_OUTFIT, rpgPresetWeapons, travelerAlly } from '@quest/domain/fight'
import { TurnedStage, type StageLayout } from '@luismlorenzana/uma-stage'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { loadOutfitStats, outfitStats, useOutfitStats } from '../master/outfits'
import { nameOr, useNames } from '../roster/names'
import { changeSave, useGame } from '../save/game'
import { castInfo, castPortrait, type CastInfo } from '../story/cast'
import { castOf, loadStoryPack, openingOf, useStoryPack } from '../story/pack'
import { NARRATOR } from '../story/runner'
import { WAY_COLOR } from './ways'

/** The flag the opening sets when it ends or is skipped. */
export const OPENING_DONE = 'opening.done'
const kindWord = (k: string): string => (k.startsWith('tome-') ? `${k.slice(5)} tome` : k)
const setFlag = (flag: string, set = true) => void changeSave((s) => { const story = withFlag(s.story, flag, set); return story === s.story ? s : { ...s, story } })

export default function NewGame() {
  const save = useGame((g) => g.save)
  // `?preview` (the account page's New game preview) plays the opening and Choose five on any save and saves nothing, so
  // a save that already has a party can still see them.
  const preview = useSearchParams()[0].has('preview')
  useEffect(() => { void loadStoryPack(); void loadOutfitStats() }, [])
  if (!save) return <div className="fixed inset-0 flex items-center justify-center bg-page text-ink-soft">Loading</div>
  if (save.parties.length && !preview) return <Navigate to="/" replace />
  return <TurnedStage>{(layout) => <NewGameView layout={layout} opened={!preview && save.story.flags.includes(OPENING_DONE)} preview={preview} />}</TurnedStage>
}

function NewGameView({ layout, opened, preview }: { layout: StageLayout; opened: boolean; preview: boolean }) {
  const [phase, setPhase] = useState<'opening' | 'choose'>(opened ? 'choose' : 'opening')
  return phase === 'opening' ? <Opening layout={layout} preview={preview} onDone={() => setPhase('choose')} /> : <ChooseFive layout={layout} preview={preview} />
}

// --- The opening --------------------------------------------------------------------------------------------------------

const isText = (s: Step): s is Extract<Step, { kind: 'line' | 'narrate' }> => s.kind === 'line' || s.kind === 'narrate'

function Opening({ layout, onDone, preview }: { layout: StageLayout; onDone: () => void; preview: boolean }) {
  const flag = (f: string, set = true) => { if (!preview) setFlag(f, set) }
  const pack = useStoryPack()
  // The steps are fixed once the pack has been read (a few hundred ms), so a pack arriving mid-opening can't jump it.
  const [steps, setSteps] = useState<Step[] | null>(null)
  useEffect(() => { if (pack.status === 'ready' && !steps) setSteps(openingOf(pack).scenes.flatMap((s) => s.steps)) }, [pack, steps])
  const [i, setI] = useState(0)
  const [info, setInfo] = useState<CastInfo | null>(null)
  const done = useRef(false)
  const finish = () => { if (done.current) return; done.current = true; flag(OPENING_DONE); onDone() }
  // Flags apply as they're reached; steps the opening can't stage (walks, camera beats, emotes) pass by.
  useEffect(() => {
    if (!steps) return
    let j = i
    while (j < steps.length && !isText(steps[j]!)) { const s = steps[j]!; if (s.kind === 'flag') flag(s.flag, s.set); j++ }
    if (j >= steps.length) { finish(); return }
    if (j !== i) setI(j)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, steps])
  const step = steps?.[i]
  const speaker = step && step.kind === 'line' ? step.speaker : NARRATOR
  useEffect(() => {
    setInfo(null)
    if (speaker === NARRATOR) return
    let live = true
    void castInfo(speaker).then((x) => { if (live) setInfo(x) })
    return () => { live = false }
  }, [speaker])
  const next = () => setI((n) => n + 1)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next() } if (e.key === 'Escape') finish() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const inset = layout.insets
  return (
    <div className="absolute inset-0 select-none" onClick={next} data-testid="opening"
      style={{ background: 'linear-gradient(180deg, #3b4a5e 0%, #56636f 52%, #6f6a62 70%, #3a3530 100%)' }}>
      <div aria-hidden className="absolute left-1/2 top-[48%] size-40 -translate-x-1/2 rounded-full bg-[#9fb7c9]/35 blur-md" />
      <button type="button" onClick={(e) => { e.stopPropagation(); finish() }}
        className="absolute min-h-11 rounded-full bg-black/45 px-4 text-sm font-bold text-white" style={{ top: inset.top + 10, right: inset.right + 10 }}>Skip</button>
      {step && isText(step) && (
        <div className="absolute flex items-start gap-3 rounded-lg bg-black/75 p-3 text-white shadow-2" role="dialog" aria-label="Line" data-testid="line"
          style={{ left: inset.left + 16, right: inset.right + 16, bottom: inset.bottom + 14, minHeight: 96 }}>
          {speaker !== NARRATOR && (
            <div className="size-[76px] shrink-0 overflow-hidden rounded-md bg-white/10">
              {info?.portrait && <img src={info.portrait} alt="" className="size-full object-cover object-top" />}
            </div>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {speaker !== NARRATOR && <span className="text-sm font-bold text-accent">{info?.name ?? ''}</span>}
            <p className="text-base leading-snug">{step.text}</p>
          </div>
          <span aria-hidden className="self-end text-xs text-white/60">▼</span>
        </div>
      )}
    </div>
  )
}

// --- Choose five --------------------------------------------------------------------------------------------------------

/** Her bust, loaded when its card scrolls near; her Way's silhouette until then, or when there's none. */
function Bust({ id, way, size, initial }: { id: number; way: Way; size: number; initial: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let live = true
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      io.disconnect()
      void castPortrait(id).then((url) => { if (live) setSrc(url) })
    }, { rootMargin: '240px' })
    io.observe(el)
    return () => { live = false; io.disconnect() }
  }, [id])
  return (
    <div ref={ref} className="flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold text-white"
      style={{ width: size, height: size, background: `${WAY_COLOR[way]}66`, fontSize: size * 0.4 }}>
      {src ? <img src={src} alt="" className="size-full object-cover object-top" /> : initial}
    </div>
  )
}

type Tab = 'all' | Way

function ChooseFive({ layout, preview }: { layout: StageLayout; preview: boolean }) {
  const pack = useStoryPack()
  const cast = castOf(pack)
  useOutfitStats()
  const navigate = useNavigate()
  const ids = useMemo(() => cast.map((e) => e.outfitId), [cast])
  const names = useNames(ids)
  const roster = useMemo(() => cast.map((e) => ({ outfitId: e.outfitId, way: e.way })), [cast])
  const name = (id: number) => cast.find((e) => e.outfitId === id)?.name ?? nameOr(names, roster, id)
  const [tab, setTab] = useState<Tab>('all')
  const [sort, setSort] = useState<'way' | 'name'>('way')
  const [picks, setPicks] = useState<number[]>([])
  const [suggested, setSuggested] = useState<number[]>([])
  const [seed, setSeed] = useState(1)
  const [focus, setFocus] = useState<number | null>(null)
  const [swapping, setSwapping] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const entry = (id: number) => cast.find((e) => e.outfitId === id)

  const shown = useMemo(() => {
    const list = cast.filter((e) => tab === 'all' || e.way === tab)
    return [...list].sort((a, b) => (sort === 'way' ? WAYS.indexOf(a.way) - WAYS.indexOf(b.way) : 0) || name(a.outfitId).localeCompare(name(b.outfitId)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cast, tab, sort, names])
  const focused = entry(focus ?? -1) ?? shown[0] ?? null

  const add = (id: number) => { setPicks((p) => [...p, id]); setSuggested((s) => s.filter((x) => x !== id)); setNote(null); setSwapping(false) }
  const remove = (id: number) => { setPicks((p) => p.filter((x) => x !== id)); setSuggested((s) => s.filter((x) => x !== id)); setNote(null) }
  const lead = (id: number) => setPicks((p) => [id, ...p.filter((x) => x !== id)])
  const swap = (slot: number, id: number) => {
    const next = swapIn(cast, picks, slot, id)
    if (!next) { setNote(PICK_WORDS[pickBlock(cast, picks.filter((_, i) => i !== slot), id) ?? 'full']); return }
    setPicks(next); setSwapping(false); setNote(null)
  }
  const suggestFill = () => {
    const kept = picks.filter((p) => !suggested.includes(p))
    const next = suggest(cast, kept, seed)
    setSeed((n) => n + 1)
    setSuggested(next.filter((p) => !kept.includes(p)))
    setPicks(next)
    setNote(null)
  }
  const setOut = () => {
    if (preview) { void navigate('/account'); return }
    const now = useGame.getState().save
    if (!now) return
    const r = startParty(now, cast, picks)
    if ('error' in r) { setConfirm(false); setNote(r.error === 'has-party' ? 'This save already has a party' : r.error === 'not-five' ? 'Pick five' : PICK_WORDS[r.error]); return }
    void changeSave(() => r.save).then(() => navigate('/town/hub'))
  }

  const block = focused ? pickBlock(cast, picks, focused.outfitId) : null
  const healerPick = picks.find((p) => { const e = entry(p); return !!e && ['cleric', 'paladin'].includes(startClassOf(e)) })
  const line = note
    ?? (focused && block === 'second-healer' && healerPick ? `One healer a party: swap her for ${name(healerPick)}?` : null)
    ?? (swapping ? 'Tap a place below to swap her in' : null)
    ?? (noHealer(cast, picks) ? '⚠ No healer: no heals in fights or on the field' : null)
  const inset = layout.insets
  const stats = focused ? travelerAlly(outfitStats(focused.outfitId) ?? AVERAGE_OUTFIT,
    { id: String(focused.outfitId), level: 1, classId: startClassOf(focused), classRank: 10, grades: {}, armor: 0 }).stats : null

  return (
    <div className="absolute inset-0 flex flex-col bg-page text-ink" data-testid="choose-five"
      style={{ paddingLeft: inset.left + 10, paddingRight: inset.right + 10, paddingTop: inset.top + 6, paddingBottom: inset.bottom + 6 }}>
      <header className="flex items-center gap-3 pb-1.5">
        <h1 className="shrink-0 font-display text-lg font-bold">Choose five</h1>
        {preview && <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-ink">Preview: nothing is saved</span>}
        <Tabs label="Ways" value={tab} onChange={setTab} className="min-w-0 flex-1"
          options={[{ value: 'all' as Tab, label: `All ${cast.length}` }, ...WAYS.map((w) => ({ value: w as Tab, label: `${WAY_NAME[w]} ${cast.filter((e) => e.way === w).length}` }))]} />
        <button type="button" className="min-h-9 shrink-0 rounded-full bg-sunken px-3 text-xs font-semibold" onClick={() => setSort(sort === 'way' ? 'name' : 'way')}>
          Sort: {sort === 'way' ? 'Way' : 'Name'}
        </button>
      </header>
      <div className="flex min-h-0 flex-1 gap-2.5">
        <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-1.5 overflow-y-auto pr-1" data-testid="cast-grid">
          {shown.map((e) => {
            const picked = picks.includes(e.outfitId)
            const b = picked ? null : pickBlock(cast, picks, e.outfitId)
            const locked = b === 'second-healer' || b === 'same-uma'
            return (
              <button key={e.outfitId} type="button" onClick={() => { setFocus(e.outfitId); setNote(null) }} aria-pressed={picked} aria-label={name(e.outfitId)}
                className={`relative flex flex-col items-center gap-1 rounded-md bg-panel px-1 pb-1.5 pt-2 text-center ${focused?.outfitId === e.outfitId ? 'ring-2 ring-accent' : ''}`}>
                <Bust id={e.outfitId} way={e.way} size={50} initial={name(e.outfitId).slice(0, 1)} />
                <span className="w-full truncate text-xs font-semibold">{name(e.outfitId)}</span>
                <span className="h-1 w-3/4 rounded-full" style={{ background: WAY_COLOR[e.way] }} />
                <span className="text-[10px] text-ink-soft">{WAY_NAME[e.way]}</span>
                {picked && <span className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-accent-ink">✓</span>}
                {locked && <span className="absolute inset-0 flex items-center justify-center rounded-md bg-page/60 text-lg" aria-label="Can't join now">🔒</span>}
              </button>
            )
          })}
          {!pack.cast && <p className="col-span-full px-1 text-xs text-ink-soft">More travelers arrive as the cast loads.</p>}
        </div>
        {focused && (
          <aside className="flex w-[17.5rem] shrink-0 flex-col gap-2 overflow-y-auto rounded-lg bg-panel p-3" data-testid="detail">
            <div className="flex items-center gap-3">
              <Bust key={focused.outfitId} id={focused.outfitId} way={focused.way} size={72} initial={name(focused.outfitId).slice(0, 1)} />
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-display text-base font-bold">{name(focused.outfitId)}</span>
                <span className="text-xs text-ink-soft">{WAY_NAME[focused.way]} · starts as {CLASS_NAME[startClassOf(focused)]}</span>
                <span className="text-xs text-ink-soft">{rpgPresetWeapons(startClassOf(focused)).map(kindWord).join(' · ')}</span>
              </div>
            </div>
            {stats && (
              <div className="grid grid-cols-3 gap-1 text-xs tabular-nums">
                {[['HP', stats.hp], ['MP', stats.mp], ['ATK', stats.atk], ['M.ATK', stats.matk], ['DEF', stats.pdef], ['M.DEF', stats.mdef]].map(([k, v]) => (
                  <span key={k} className="rounded-sm bg-sunken px-2 py-1"><span className="text-ink-soft">{k}</span> <b>{v}</b></span>
                ))}
              </div>
            )}
            {focused.intro && <p className="text-xs italic text-ink-soft">“{focused.intro}”</p>}
            <div className="mt-auto flex flex-col gap-1.5">
              {picks.includes(focused.outfitId)
                ? <>
                    {picks[0] !== focused.outfitId && <Button size="sm" variant="secondary" onClick={() => lead(focused.outfitId)}>Make leader</Button>}
                    <Button size="sm" variant="secondary" onClick={() => remove(focused.outfitId)}>Remove</Button>
                  </>
                : block === null ? <Button size="sm" onClick={() => add(focused.outfitId)}>Add to party</Button>
                  : block === 'second-healer' && healerPick ? <Button size="sm" onClick={() => swap(picks.indexOf(healerPick), focused.outfitId)}>Swap for {name(healerPick)}</Button>
                    : block === 'full' ? <Button size="sm" variant={swapping ? 'primary' : 'secondary'} onClick={() => setSwapping(!swapping)}>Swap for…</Button>
                      : <p className="text-xs text-ink-soft">{PICK_WORDS[block]}</p>}
            </div>
          </aside>
        )}
      </div>
      <footer className="mt-1.5 flex items-center gap-2 rounded-lg bg-sunken p-1.5" data-testid="five">
        {Array.from({ length: PARTY_SIZE }, (_, slot) => {
          const id = picks[slot]
          const e = id !== undefined ? entry(id) : undefined
          return e
            ? <div key={slot} className={`relative flex h-14 w-[6.4rem] shrink-0 items-center gap-1.5 rounded-md bg-panel px-1.5 ${swapping ? 'ring-2 ring-accent' : ''}`}>
                <button type="button" className="flex min-w-0 flex-1 items-center gap-1.5 text-left" onClick={() => (swapping && focused ? swap(slot, focused.outfitId) : setFocus(e.outfitId))}
                  aria-label={swapping ? `Swap into place ${slot + 1}` : name(e.outfitId)}>
                  <Bust id={e.outfitId} way={e.way} size={30} initial={name(e.outfitId).slice(0, 1)} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-[11px] font-semibold">{name(e.outfitId)}</span>
                    <span className="text-[10px] text-ink-soft">{WAY_NAME[e.way]}</span>
                  </span>
                </button>
                <button type="button" className="absolute right-0.5 top-0.5 size-6 text-xs text-ink-soft" aria-label={`Remove ${name(e.outfitId)}`} onClick={() => remove(e.outfitId)}>×</button>
                {slot === 0 && <span className="absolute -left-1 -top-1.5 flex size-5 items-center justify-center rounded-full bg-accent text-[11px] text-accent-ink" aria-label="Leads">★</span>}
              </div>
            : <div key={slot} className="flex h-14 w-[6.4rem] shrink-0 items-center justify-center rounded-md border border-dashed border-hairline-strong text-lg text-ink-soft">+</div>
        })}
        <p className={`min-w-0 flex-1 px-1 text-xs ${note || swapping ? 'text-ink' : 'font-semibold text-warning'}`} role="status" data-testid="choose-line">{line ?? ''}</p>
        <Button size="sm" variant="secondary" onClick={suggestFill}>Suggest</Button>
        <Button size="sm" disabled={picks.length !== PARTY_SIZE} onClick={() => setConfirm(true)}>Set out ›</Button>
      </footer>
      {confirm && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50" onClick={() => setConfirm(false)}>
          <div className="flex w-[22rem] flex-col gap-3 rounded-lg bg-panel p-4 shadow-2" role="dialog" aria-label="Set out" onClick={(e) => e.stopPropagation()}>
            <p className="text-center font-display text-lg font-bold">{preview ? 'End the preview?' : 'Set out with these five?'}</p>
            <p className="text-center text-sm text-ink-soft">{preview ? 'A preview saves nothing: your save and parties stay as they are.' : cast.length > PARTY_SIZE ? `The other ${cast.length - PARTY_SIZE} wait on the world map.` : 'More travelers arrive as the cast loads.'}</p>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setConfirm(false)}>Back</Button>
              <Button className="flex-1" onClick={setOut}>{preview ? 'End preview' : 'Set out'}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
