// The kingdom's upkeep on the road (docs/upkeep.md): supper for two at a rest, and the walls' ledger at the castle's gate. The rules
// decide everything; these only show it.
import { useState } from 'react'
import type { StoresState } from '@luismlorenzana/uma-life'
import { UPKEEP, wallsLedger, type HeroineId } from '@quest/rules/battle'
import { Paper } from './Panels'
import { UPKEEP_WORDS } from './words-upkeep'

/** Pick two of the five to share supper. */
export function Supper({ party, name, onSupper, onClose }: { party: readonly HeroineId[]; name: (id: HeroineId) => string; onSupper: (pair: [HeroineId, HeroineId]) => void; onClose: () => void }) {
  const [picked, pick] = useState<HeroineId[]>([])
  const toggle = (id: HeroineId) => pick(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id].slice(-2))
  return (
    <Paper title={UPKEEP_WORDS.supper} text={UPKEEP_WORDS.supperText} onClose={onClose}>
      {party.map((id) => <button key={id} type="button" className="ue-button" aria-pressed={picked.includes(id)} onClick={() => toggle(id)}>{name(id)}</button>)}
      <button type="button" className="ue-button" data-main disabled={picked.length !== 2} onClick={() => onSupper([picked[0]!, picked[1]!])}>{UPKEEP_WORDS.supperGo}</button>
    </Paper>
  )
}

/** What the walls need of the kingdom's stores, and what's short, before the siege begins. */
export function Ledger({ kept }: { kept: StoresState | undefined }) {
  const book = wallsLedger(kept)
  return (
    <div className="qr-ledger">
      <p className="qr-shelf">{UPKEEP_WORDS.ledger}</p>
      <ul className="qr-cracks">{book.rows.map((r) => <li key={r.store} data-ok={r.ok || undefined}>{UPKEEP_WORDS.row(UPKEEP_WORDS[r.store as 'rations' | 'materials'].name, r.have, r.need)}</li>)}</ul>
      {book.short > 0 && <p className="qr-note" role="note">{UPKEEP_WORDS.short(book.short * UPKEEP.short)}</p>}
    </div>
  )
}
