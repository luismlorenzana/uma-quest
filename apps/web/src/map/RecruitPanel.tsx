// The Recruit panel (Q85; the design's new-game.md §3): everyone in the cast not on the roster, in Way tabs, each with
// where she waits; her card with her Lv 1 numbers and **Recruit**, free and at once when her place is open. Recruiting
// plays her recruit line from the story pack's cast (or one plain line) and puts her at the Hub's lodge.
import { Button, Tabs } from '@luismlorenzana/uma-kit/ui'
import {
  candidates, canRecruit, CLASS_NAME, placeName, recruit, RECRUIT_WORDS, startClassOf, WAY_NAME, WAYS, waitsAt, type CastEntry, type Save, type Step, type Way,
} from '@quest/domain'
import { AVERAGE_OUTFIT, travelerAlly } from '@quest/domain/fight'
import { useEffect, useMemo, useState } from 'react'
import { outfitStats } from '../master/outfits'
import { Bust } from '../roster/Bust'
import { useNames } from '../roster/names'
import { changeSave, useGame } from '../save/game'
import { castInfo, type CastInfo } from '../story/cast'
import { NARRATOR } from '../story/runner'
import { ConcordDialogue } from '../presentation/ConcordDialogue'

type Tab = 'all' | Way

/** Her recruit line in the text box, step by step; a tap goes on. */
function RecruitLine({ steps, inset, onDone }: { steps: Extract<Step, { kind: 'line' | 'narrate' }>[]; inset: { left: number; right: number; bottom: number }; onDone: () => void }) {
  const [i, setI] = useState(0)
  const [frame, setFrame] = useState<{ index: number; info: CastInfo }>()
  const info = frame?.index === i ? frame.info : undefined
  const step = steps[i]
  const speaker = step?.kind === 'line' ? step.speaker : NARRATOR
  useEffect(() => { if (!step) onDone() }, [step, onDone])
  useEffect(() => {
    if (speaker === NARRATOR) return
    let live = true
    void castInfo(speaker, 'recruitment', step?.kind === 'line' ? step.expression : undefined)
      .then(info => { if (live) setFrame({ index: i, info }) })
    return () => { live = false }
  }, [speaker, step, i])
  if (!step) return null
  return (
    <div className="absolute inset-0 z-50" onClick={() => setI((n) => n + 1)} data-testid="recruit-line">
      <div className="absolute flex items-start gap-3 rounded-lg bg-black/80 p-3 text-white shadow-2" role="dialog" aria-label="Line"
        style={{ left: inset.left + 16, right: inset.right + 16, bottom: inset.bottom + 14, minHeight: 96 }}>
        {speaker !== NARRATOR && (
          <ConcordDialogue nativeOutfit={speaker} consumer="recruitment" identity={String(i)} src={info?.portrait ?? undefined}
            expression={step.kind === 'line' ? step.expression : undefined} label={info?.name ?? 'Traveler'} />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {speaker !== NARRATOR && <span className="text-sm font-bold text-accent">{info?.name ?? ''}</span>}
          <p className="text-base leading-snug">{step.text}</p>
        </div>
        <span aria-hidden className="self-end text-xs text-white/60">▼</span>
      </div>
    </div>
  )
}

export function RecruitPanel({ save, cast, focus, insets, onClose }: {
  save: Save
  cast: readonly CastEntry[]
  /** The traveler to open on (from a zone sheet). */
  focus?: number | null
  insets: { left: number; right: number; top: number; bottom: number }
  onClose: () => void
}) {
  const waiting = useMemo(() => candidates(save, cast), [save, cast])
  const ids = useMemo(() => waiting.map((e) => e.outfitId), [waiting])
  const names = useNames(ids)
  const name = (e: CastEntry) => e.name ?? names[e.outfitId] ?? WAY_NAME[e.way]
  const [tab, setTab] = useState<Tab>(() => (focus ? cast.find((e) => e.outfitId === focus)?.way ?? 'all' : 'all'))
  const [picked, setPicked] = useState<number | null>(focus ?? null)
  const [note, setNote] = useState<string | null>(null)
  const [line, setLine] = useState<Extract<Step, { kind: 'line' | 'narrate' }>[] | null>(null)
  const shown = waiting.filter((e) => tab === 'all' || e.way === tab).sort((a, b) => WAYS.indexOf(a.way) - WAYS.indexOf(b.way) || name(a).localeCompare(name(b)))
  const card = waiting.find((e) => e.outfitId === picked) ?? shown[0] ?? null
  const stats = card ? travelerAlly(outfitStats(card.outfitId) ?? AVERAGE_OUTFIT,
    { id: String(card.outfitId), level: 1, classId: startClassOf(card), classRank: 10, grades: {}, armor: 0 }).stats : null

  const doRecruit = (e: CastEntry) => {
    const now = useGame.getState().save
    if (!now) return
    const r = recruit(now, cast, e.outfitId)
    if ('error' in r) { setNote(RECRUIT_WORDS[r.error]); return }
    void changeSave(() => r.save)
    const said = (e.recruit ?? []).filter((s): s is Extract<Step, { kind: 'line' | 'narrate' }> => s.kind === 'line' || s.kind === 'narrate')
    setLine(said.length ? said : [{ kind: 'narrate', text: `${name(e)} joins the roster. She rests at the Hub's lodge.` }])
    setNote(`${name(e)} joined the roster`)
    setPicked(null)
  }

  return (
    <div className="absolute inset-0 z-40 flex flex-col gap-2 bg-page text-ink" role="dialog" aria-label="Recruit" data-testid="recruit"
      style={{ paddingLeft: insets.left + 12, paddingRight: insets.right + 12, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }}
      onPointerDown={(ev) => ev.stopPropagation()}>
      <header className="flex items-center gap-3">
        <h2 className="shrink-0 font-display text-lg font-bold">Recruit</h2>
        <Tabs label="Ways" value={tab} onChange={(v) => { setTab(v); setPicked(null) }} className="min-w-0 flex-1"
          options={[{ value: 'all' as Tab, label: `All ${waiting.length}` }, ...WAYS.map((w) => ({ value: w as Tab, label: `${WAY_NAME[w]} ${waiting.filter((e) => e.way === w).length}` }))]} />
        <Button variant="secondary" size="sm" onClick={onClose}>Done</Button>
      </header>
      <p className="text-xs text-ink-soft" role="status" data-testid="recruit-note">{note ?? 'Free and at once when her place is open. Recruits rest at the Hub\'s lodge; any inn puts them in a party.'}</p>
      <div className="flex min-h-0 flex-1 gap-3">
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-1" data-testid="recruit-list">
          {shown.length === 0 && <p className="text-sm text-ink-soft">{waiting.length ? 'Nobody of this Way is waiting.' : 'Everyone in the cast is on your roster.'}</p>}
          {shown.map((e) => {
            const open = canRecruit(save, e)
            return (
              <div key={e.outfitId} className={`flex items-center gap-2 rounded-md bg-panel px-2 py-1 ${card?.outfitId === e.outfitId ? 'ring-2 ring-accent' : ''}`}>
                <button type="button" className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left" onClick={() => { setPicked(e.outfitId); setNote(null) }} aria-label={name(e)}>
                  <Bust use="recruitment" id={e.outfitId} way={e.way} size={34} initial={name(e).slice(0, 1)} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-semibold">{name(e)}</span>
                    <span className="truncate text-xs text-ink-soft">{WAY_NAME[e.way]} · {CLASS_NAME[startClassOf(e)]} · waits in {placeName(waitsAt(e))}</span>
                  </span>
                </button>
                <Button size="sm" disabled={!open} onClick={() => doRecruit(e)}>{open ? 'Recruit' : 'Not open'}</Button>
              </div>
            )
          })}
        </div>
        {card && (
          <aside className="flex w-[17.5rem] shrink-0 flex-col gap-2 overflow-y-auto rounded-lg bg-panel p-3" data-testid="recruit-card">
            <div className="flex items-center gap-3">
              <Bust use="recruitment" key={card.outfitId} id={card.outfitId} way={card.way} size={72} initial={name(card).slice(0, 1)} />
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-display text-base font-bold">{name(card)}</span>
                <span className="text-xs text-ink-soft">{WAY_NAME[card.way]} · starts as {CLASS_NAME[startClassOf(card)]}</span>
                <span className="text-xs text-ink-soft">Waits in {placeName(waitsAt(card))} · Lv 1</span>
              </div>
            </div>
            {stats && (
              <div className="grid grid-cols-3 gap-1 text-xs tabular-nums">
                {[['HP', stats.hp], ['MP', stats.mp], ['ATK', stats.atk], ['M.ATK', stats.matk], ['DEF', stats.pdef], ['M.DEF', stats.mdef]].map(([k, v]) => (
                  <span key={k} className="rounded-sm bg-sunken px-2 py-1"><span className="text-ink-soft">{k}</span> <b>{v}</b></span>
                ))}
              </div>
            )}
            {card.intro && <p className="text-xs italic text-ink-soft">“{card.intro}”</p>}
            <div className="mt-auto">
              {canRecruit(save, card)
                ? <Button className="w-full" onClick={() => doRecruit(card)}>Recruit: she rests at the Hub's lodge</Button>
                : <p className="text-xs text-ink-soft">Waits in {placeName(waitsAt(card))}: not open yet</p>}
            </div>
          </aside>
        )}
      </div>
      {line && <RecruitLine steps={line} inset={insets} onDone={() => setLine(null)} />}
    </div>
  )
}
