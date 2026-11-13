// The traveler sheet (Q28; the spec's SP20–SP24, SP72): where growth is spent. A full panel over the stage from a member
// anywhere (the party menu, the inn's Classes, the lodge, the dungeon's Party sheet), with five tabs: Status, Classes (JP
// into ranks, opening her Way's classes, and at an inn the class she fights as), Skills (her equipped slots; none set is
// Auto), Gear (the ten kinds' grades and her armor) and Path (her clears and chapters). Every change is the domain's rule.
import { Button, Tabs } from '@luismlorenzana/uma-kit/ui'
import {
  CLASS_NAME, classOf, expToNext, LEVEL_MAX, OPEN_CLASS_JP, placeName, RANK_MAX, rankCost, travelerOf, WAY_NAME, wayClasses, type ClassId, type Roster,
  type Save,
} from '@quest/domain'
import {
  AVERAGE_OUTFIT, changeClass, classSkills, equipSkills, MIGHT_BY_GRADE, openWayClass, raiseClassRank, rpgPresetWeapons, SHEET_ERROR_WORDS, travelerAlly,
  travelerBuild, type SheetChange,
} from '@quest/domain/fight'
import { useState } from 'react'
import { outfitStats } from '../master/outfits'
import { nameOr, useNames, usePortraits } from '../roster/names'
import { changeSave, useGame } from '../save/game'
import { Face } from './PartyMenu'

const TABS = [
  { value: 'status', label: 'Status' }, { value: 'classes', label: 'Classes' }, { value: 'skills', label: 'Skills' }, { value: 'gear', label: 'Gear' },
  { value: 'path', label: 'Path' },
] as const
type Tab = (typeof TABS)[number]['value']
/** The ten weapon kinds, as the smith names them. */
const KINDS = ['greatsword', 'axe', 'lance', 'bow', 'katana', 'tome-fire', 'tome-ice', 'tome-lightning', 'tome-light', 'tome-dark'] as const
export const kindWord = (k: string): string => (k.startsWith('tome-') ? `${k.slice(5)} tome` : k).replace(/^./, (c) => c.toUpperCase())

export interface TravelerSheetProps {
  save: Save
  roster: Roster
  outfitId: number
  /** Opened at an inn: her class can change (SP23). */
  atInn: boolean
  insets: { left: number; right: number; top: number; bottom: number }
  onClose: () => void
}

export function TravelerSheet({ save, roster, outfitId, atInn, insets, onClose }: TravelerSheetProps) {
  const [tab, setTab] = useState<Tab>('status')
  const [note, setNote] = useState<string | null>(null)
  const entry = roster.find((e) => e.outfitId === outfitId)
  const way = entry?.way ?? 'warrior'
  const t = travelerOf(save, outfitId, way)
  const [skillClass, setSkillClass] = useState<ClassId>(t.classId)
  const names = useNames([outfitId])
  const pics = usePortraits([outfitId])
  const outfit = outfitStats(outfitId) ?? AVERAGE_OUTFIT
  const ally = travelerAlly(outfit, travelerBuild(outfitId, t))

  const act = (rule: (s: Save) => SheetChange, done: string) => {
    const now = useGame.getState().save
    if (!now) return
    const r = rule(now)
    if ('error' in r) { setNote(SHEET_ERROR_WORDS[r.error]); return }
    void changeSave(() => r.save)
    setNote(done)
  }
  const memberClass = (id: number) => classOf(useGame.getState().save ?? save, roster, id)

  const held = t.classes[skillClass] ? skillClass : t.classId
  const skills = classSkills(t, outfitId, held, outfit)
  const toggle = (id: string) => {
    const on = skills.skills.filter((s) => s.equipped).map((s) => s.id)
    const next = on.includes(id) ? on.filter((x) => x !== id) : [...on, id]
    if (next.length > skills.slots) { setNote(`${skills.slots} slots: drop one first`); return }
    act((s) => equipSkills(s, outfitId, way, held, next), next.length ? `${next.length} of ${skills.slots} slots set` : 'Skills on Auto')
  }
  const own = new Set(rpgPresetWeapons(t.classId))
  const kinds = [...KINDS].sort((a, b) => Number(own.has(b as never)) - Number(own.has(a as never)))

  return (
    <div className="absolute inset-0 z-40 flex flex-col gap-2 bg-page text-ink" role="dialog" aria-label={`${nameOr(names, roster, outfitId)}'s sheet`} data-testid="traveler-sheet"
      style={{ paddingLeft: insets.left + 12, paddingRight: insets.right + 12, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }}
      onPointerDown={(ev) => ev.stopPropagation()}>
      <header className="flex items-center gap-3">
        <Face pic={pics[outfitId]} way={way} size={38} />
        <div className="flex min-w-0 flex-col">
          <h2 className="truncate font-display text-lg leading-tight font-bold">{nameOr(names, roster, outfitId)}</h2>
          <span className="truncate text-xs text-ink-soft">{WAY_NAME[way]} · Lv {t.level} · {CLASS_NAME[t.classId]} · {t.jp.toLocaleString()} JP</span>
        </div>
        <span className="min-w-0 flex-1 truncate text-right text-sm text-ink-soft" role="status" data-testid="sheet-note">{note ?? ''}</span>
        <Button variant="secondary" size="sm" onClick={onClose}>Done</Button>
      </header>
      <Tabs label="Sheet" value={tab} onChange={(v) => { setTab(v); setNote(null) }} options={TABS} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'status' && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="sheet-status">
            {[
              ['Level', `${t.level}`], ['EXP to next', t.level >= LEVEL_MAX ? '—' : `${(expToNext(t.level) - t.exp).toLocaleString()}`], ['JP', t.jp.toLocaleString()],
              ['Class', `${CLASS_NAME[t.classId]} · Rank ${t.classes[t.classId]?.rank ?? 10}`],
              ['HP', `${ally.stats.hp}`], ['MP', `${ally.stats.mp}`], ['ATK', `${ally.stats.atk}`], ['M.ATK', `${ally.stats.matk}`], ['DEF', `${ally.stats.pdef}`],
              ['M.DEF', `${ally.stats.mdef}`], ['Speed', `${ally.stats.speed}`], ['Skill slots', `${skills.slots}`],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col rounded-sm bg-sunken px-3 py-2"><span className="text-xs text-ink-soft">{k}</span><span className="font-semibold tabular-nums">{v}</span></div>
            ))}
          </div>
        )}

        {tab === 'classes' && (
          <div className="flex flex-col gap-1.5" data-testid="sheet-classes">
            {wayClasses(way).map((c) => {
              const hc = t.classes[c]
              const cost = hc && hc.rank < RANK_MAX ? rankCost(hc.rank) : null
              return (
                <div key={c} className="flex items-center gap-2 rounded-sm bg-sunken px-3 py-2">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-semibold">{CLASS_NAME[c]}{t.classId === c ? <span className="ml-2 text-xs text-ink-soft">fights as</span> : null}</span>
                    <span className="text-xs text-ink-soft">{hc ? `Rank ${hc.rank}${cost ? ` · next ${cost} JP` : ' · top rank'}${hc.rank >= 20 ? ' · branch in Phase 6' : ''}` : `Not open · ${OPEN_CLASS_JP.toLocaleString()} JP`}</span>
                  </span>
                  {hc
                    ? <Button size="sm" disabled={!cost || t.jp < cost} onClick={() => act((s) => raiseClassRank(s, outfitId, way, c), `${CLASS_NAME[c]}: Rank ${hc.rank + 1}`)}>Raise</Button>
                    : <Button size="sm" disabled={t.jp < OPEN_CLASS_JP} onClick={() => act((s) => openWayClass(s, outfitId, way, c), `${CLASS_NAME[c]} opened at Rank 10`)}>Open</Button>}
                  {hc && atInn && t.classId !== c && (
                    <Button size="sm" variant="secondary" onClick={() => act((s) => changeClass(s, outfitId, way, c, memberClass), `Fights as ${CLASS_NAME[c]}`)}>Fight as this</Button>
                  )}
                </div>
              )
            })}
            <p className="text-xs text-ink-soft">{atInn ? 'Her class changes here, at the inn; each keeps its own rank and skills.' : 'JP spends anywhere outside a fight; her class changes at an inn.'}</p>
          </div>
        )}

        {tab === 'skills' && (
          <div className="flex flex-col gap-2" data-testid="sheet-skills">
            <div className="flex flex-wrap items-center gap-2">
              {(Object.keys(t.classes) as ClassId[]).map((c) => (
                <Button key={c} size="sm" variant={c === held ? 'primary' : 'secondary'} aria-pressed={c === held} onClick={() => setSkillClass(c)}>{CLASS_NAME[c]}</Button>
              ))}
              <span className="text-sm text-ink-soft">{skills.skills.filter((s) => s.equipped).length} of {skills.slots} slots · {skills.auto ? 'Auto' : 'her pick'}</span>
              <Button size="sm" variant="secondary" disabled={skills.auto} onClick={() => act((s) => equipSkills(s, outfitId, way, held, []), 'Skills on Auto')}>Auto</Button>
            </div>
            {rpgPresetWeapons(held).map((w) => (
              <div key={w} className="flex flex-col gap-1">
                <p className="text-xs font-semibold text-ink-soft">{kindWord(w)}</p>
                {skills.skills.filter((s) => s.weapon === w).map((s) => (
                  <button key={s.id} type="button" onClick={() => toggle(s.id)} aria-pressed={s.equipped}
                    className={`flex min-h-10 items-center justify-between gap-3 rounded-sm px-3 py-1.5 text-left text-sm ${s.equipped ? 'bg-accent-wash ring-2 ring-accent' : 'bg-sunken'}`}>
                    <span className="font-semibold">{s.label}</span>
                    <span className="text-xs text-ink-soft tabular-nums">depth {s.depth} · {s.mp} MP{s.equipped ? ' · equipped' : ''}</span>
                  </button>
                ))}
              </div>
            ))}
            <p className="text-xs text-ink-soft">Tap to equip or drop. Auto picks each weapon's deepest in turn; once you pick, her loadout is exactly your pick.</p>
          </div>
        )}

        {tab === 'gear' && (
          <div className="flex flex-col gap-1.5" data-testid="sheet-gear">
            <div className="flex items-center justify-between rounded-sm bg-sunken px-3 py-2"><span className="font-semibold">Armor</span><span className="tabular-nums">G{t.armor}</span></div>
            <div className="grid grid-cols-2 gap-1.5">
              {kinds.map((k) => {
                const g = t.weapons[k as keyof typeof t.weapons] ?? 0
                return (
                  <div key={k} className={`flex items-center justify-between rounded-sm px-3 py-2 ${own.has(k as never) ? 'bg-accent-wash' : 'bg-sunken'}`}>
                    <span className="text-sm font-semibold">{kindWord(k)}</span>
                    <span className="text-xs text-ink-soft tabular-nums">G{g} · might {MIGHT_BY_GRADE[g]}</span>
                  </div>
                )
              })}
            </div>
            <p className="text-xs text-ink-soft">Highlighted: her class's three. Grades are hers by kind and serve every class; the smith raises them (Q29).</p>
          </div>
        )}

        {tab === 'path' && (
          <div className="flex flex-col gap-1.5" data-testid="sheet-path">
            <p className="text-sm">Chapters done: <b>{t.story.done} of 5</b>{t.story.open ? ' · the next is open' : ''}</p>
            {t.path.length === 0
              ? <p className="text-sm text-ink-soft">No dungeon cleared yet.</p>
              : t.path.map((d, i) => <div key={d} className="rounded-sm bg-sunken px-3 py-2 text-sm"><span className="text-ink-soft">{i + 1}.</span> {placeName(d)}</div>)}
          </div>
        )}
      </div>
    </div>
  )
}
