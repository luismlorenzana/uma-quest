// The party menu (Q27; the spec's SP70, SP23; the campaign's CM4, CM5): a full panel over the stage from any inn. Up to 20
// parties on the left; the chosen party's five in the middle (who leads, out to the lodge, her sheet); the roster on the
// right in five Way tabs, each traveler with her level, class and party. Every change is the domain's rule: a refusal is
// one line, the no-healer warning stays while it holds. Names and busts come from master data at run time.
import { Button, Tabs } from '@luismlorenzana/uma-kit/ui'
import {
  addToParty, CLASS_NAME, classOf, disbandParty, newParty, PARTIES_MAX, PARTY_ERROR_WORDS, PARTY_SIZE, partyWarning, partyWith, placeName,
  removeFromParty, WAY_NAME, WAYS, withLeader, type PartyChange, type Roster, type Save, type Way,
} from '@quest/domain'
import { useState } from 'react'
import { changeSave, useGame } from '../save/game'
import { nameOr, useNames, usePortraits } from '../roster/names'

export interface PartyMenuProps {
  save: Save
  roster: Roster
  /** The town whose inn this is: where a new party stands. */
  at: string
  insets: { left: number; right: number; top: number; bottom: number }
  onClose: () => void
  /** Play a party: make it active and open where it stands. */
  onPlay: (partyId: string) => void
  /** Open a traveler's sheet (Q28). */
  onTraveler?: (outfitId: number) => void
}

/** A small round bust, or her Way's initial while it loads. */
export function Face({ pic, way, size = 34 }: { pic?: string; way?: Way; size?: number }) {
  return pic
    ? <img src={pic} alt="" className="shrink-0 rounded-full bg-sunken object-cover object-top" style={{ width: size, height: size }} />
    : <span className="flex shrink-0 items-center justify-center rounded-full bg-sunken text-xs font-bold text-ink-soft" style={{ width: size, height: size }}>{way ? WAY_NAME[way][0] : '?'}</span>
}

export function PartyMenu({ save, roster, at, insets, onClose, onPlay, onTraveler }: PartyMenuProps) {
  const [chosen, setChosen] = useState(save.active ?? save.parties[0]?.id ?? 'p1')
  const [tab, setTab] = useState<Way>('warrior')
  const [note, setNote] = useState<string | null>(null)
  const ids = roster.map((e) => e.outfitId)
  const names = useNames(ids)
  const party = save.parties.find((p) => p.id === chosen) ?? save.parties[0]!
  const pics = usePortraits([...party.members, ...roster.filter(entry => entry.way === tab).map(entry => entry.outfitId)])
  const wayOf = (id: number) => roster.find((e) => e.outfitId === id)?.way
  const name = (id: number) => nameOr(names, roster, id)
  const cls = (id: number) => { const c = classOf(save, roster, id); return c ? CLASS_NAME[c] : '' }
  const level = (id: number) => save.travelers[String(id)]?.level ?? 1

  /** Applies a rule to the save as it is now; a refusal becomes the note. */
  const act = (rule: (s: Save) => PartyChange, done?: (partyId: string, s: Save) => string | null) => {
    const now = useGame.getState().save
    if (!now) return
    const r = rule(now)
    if ('error' in r) { setNote(PARTY_ERROR_WORDS[r.error]); return }
    void changeSave(() => r.save)
    setChosen(r.partyId)
    setNote(done ? done(r.partyId, r.save) : null)
  }
  const warning = partyWarning(save, roster, party.members)
  const onRun = !!party.run

  return (
    <div className="absolute inset-0 z-30 flex flex-col gap-2 bg-page text-ink" role="dialog" aria-label="Parties" data-testid="party-menu"
      style={{ paddingLeft: insets.left + 12, paddingRight: insets.right + 12, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }}
      onPointerDown={(ev) => ev.stopPropagation()}>
      <header className="flex items-center gap-3">
        <h2 className="font-display text-lg font-bold">Parties</h2>
        <span className="min-w-0 flex-1 truncate text-sm text-ink-soft" role="status" data-testid="party-note">{note ?? `${save.parties.length} of ${PARTIES_MAX} · any inn changes them`}</span>
        <Button variant="secondary" size="sm" onClick={onClose}>Done</Button>
      </header>
      <div className="flex min-h-0 flex-1 gap-3">
        {/* The parties. */}
        <nav className="flex w-20 shrink-0 flex-col gap-1.5 overflow-y-auto" aria-label="Parties">
          {save.parties.map((p) => (
            <button key={p.id} type="button" onClick={() => { setChosen(p.id); setNote(null) }} aria-pressed={p.id === party.id}
              className={`flex min-h-11 flex-col items-start rounded-sm px-2 py-1 text-left text-sm ${p.id === party.id ? 'bg-accent text-accent-ink' : 'bg-sunken'}`}>
              <span className="font-bold">{p.id}{p.id === save.active ? ' ★' : ''}</span>
              <span className="text-xs opacity-80">{p.members.length} · {p.run ? 'on a run' : placeName(p.at).replace(/ town$/, '')}</span>
            </button>
          ))}
          <Button variant="secondary" size="sm" disabled={save.parties.length >= PARTIES_MAX}
            onClick={() => act((s) => newParty(s, roster, at), (id, s) => `${id} made at ${placeName(at)}: ${s.parties.find((p) => p.id === id)!.members.length} filled`)}>+ New</Button>
        </nav>

        {/* The chosen party. */}
        <section className="flex w-[17.5rem] shrink-0 flex-col gap-1.5 overflow-y-auto" aria-label={`Party ${party.id}`} data-testid="party-members">
          <p className="text-sm font-semibold">{party.id} <span className="font-normal text-ink-soft">· {party.run ? `on a run in ${placeName(party.run.dungeonId)}` : `at ${placeName(party.at)}`}</span></p>
          {party.members.map((id) => (
            <div key={id} className="flex items-center gap-2 rounded-sm bg-sunken px-2 py-1">
              <button type="button" className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left" onClick={() => onTraveler?.(id)} aria-label={`${name(id)}'s sheet`}>
                <Face pic={pics[id]} way={wayOf(id)} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-semibold">{name(id)}</span>
                  <span className="truncate text-xs text-ink-soft">Lv {level(id)} · {cls(id)}</span>
                </span>
              </button>
              <Button size="sm" variant={party.leader === id ? 'primary' : 'secondary'} aria-pressed={party.leader === id} disabled={onRun}
                onClick={() => void changeSave((s) => withLeader(s, party.id, id))}>{party.leader === id ? 'Leads' : 'Lead'}</Button>
              <Button size="sm" variant="secondary" aria-label={`${name(id)} to the lodge`} disabled={onRun}
                onClick={() => act((s) => removeFromParty(s, party.id, id), () => `${name(id)} rests at the lodge`)}>×</Button>
            </div>
          ))}
          {Array.from({ length: PARTY_SIZE - party.members.length }, (_, i) => (
            <div key={`empty-${i}`} className="flex min-h-11 items-center rounded-sm border border-dashed border-hairline-strong px-3 text-xs text-ink-soft">Empty: add from the roster</div>
          ))}
          {warning && <p className="text-xs font-semibold text-warning" role="note" data-testid="party-warning">No healer class: no heals in fights or on the field</p>}
          <div className="mt-1 flex gap-2">
            <Button size="sm" className="flex-1" disabled={party.id === save.active} onClick={() => onPlay(party.id)}>{party.id === save.active ? 'Playing' : 'Play this party'}</Button>
            <Button size="sm" variant="secondary" disabled={onRun || save.parties.length === 1}
              onClick={() => act((s) => disbandParty(s, party.id), () => `${party.id} disbanded; its travelers rest at the lodge`)}>Disband</Button>
          </div>
        </section>

        {/* The roster, by Way. */}
        <section className="flex min-w-0 flex-1 flex-col gap-1.5" aria-label="Roster" data-testid="roster">
          <Tabs label="Ways" value={tab} onChange={setTab}
            options={WAYS.map((w) => ({ value: w, label: `${WAY_NAME[w]} ${roster.filter((e) => e.way === w).length}` }))} />
          <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto">
            {roster.filter((e) => e.way === tab).map((e) => {
              const id = e.outfitId
              const home = partyWith(save, id)
              const here = home?.id === party.id
              return (
                <div key={id} className="flex items-center gap-2 rounded-sm bg-sunken px-2 py-1">
                  <button type="button" className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left" onClick={() => onTraveler?.(id)} aria-label={`${name(id)}'s sheet`}>
                    <Face pic={pics[id]} way={e.way} />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-semibold">{name(id)}</span>
                      <span className="truncate text-xs text-ink-soft">Lv {level(id)} · {cls(id)} · {home ? home.id : 'Lodge'}</span>
                    </span>
                  </button>
                  <Button size="sm" variant={here ? 'secondary' : 'primary'} disabled={here || onRun}
                    onClick={() => act((s) => addToParty(s, roster, party.id, id), () => `${name(id)} joins ${party.id}${home ? ` from ${home.id}` : ''}`)}>
                    {here ? 'In' : home ? 'Move' : 'Add'}
                  </Button>
                </div>
              )
            })}
            {roster.every((e) => e.way !== tab) && <p className="text-sm text-ink-soft">No {WAY_NAME[tab]} has her art yet.</p>}
          </div>
        </section>
      </div>
    </div>
  )
}
