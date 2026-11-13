// The shop (Q29; the spec's SP49–SP53): a full panel from any town's shop, three tabs. **Buy:** the three field items and
// each member's armor one grade up (150 × g, to what this shop's band sells). **Smith:** a member's ten weapon kinds, each
// one grade up for 100 × g and a material of its kind at that grade, her class's three first. **Exchange:** three of one
// material for one of another kind at the same grade. The purse, the bag and the materials on every tab.
import { Button, Tabs } from '@luismlorenzana/uma-kit/ui'
import {
  armorOnSale, armorPrice, CLASS_NAME, EXCHANGE_RATE, exchangeMaterials, GEAR_GRADE_MAX, ITEM_IDS, materialLines, raiseArmor, raiseWeapon, SMITH_ERROR_WORDS,
  weaponPrice, type ItemId, type MaterialLine, type Roster, type Save, type SmithChange,
} from '@quest/domain'
import { buyItem, ITEMS, rpgPresetWeapons } from '@quest/domain/fight'
import { useState } from 'react'
import { kindWord } from '../party/TravelerSheet'
import { nameOr, useNames } from '../roster/names'
import { changeSave, useGame } from '../save/game'

const KINDS = ['greatsword', 'axe', 'lance', 'bow', 'katana', 'tome-fire', 'tome-ice', 'tome-lightning', 'tome-light', 'tome-dark'] as const
const TABS = [{ value: 'buy', label: 'Buy' }, { value: 'smith', label: 'Smith' }, { value: 'exchange', label: 'Exchange' }] as const
type Tab = (typeof TABS)[number]['value']

/** Materials as one line each: "3 greatsword G1". */
export const materialWord = (m: MaterialLine): string => `${m.count} ${kindWord(m.kind).toLowerCase()} G${m.grade}`

/** The materials held, by grade, as small chips (the shop, the Bag). */
export function MaterialChips({ materials, picked, onPick }: { materials: Readonly<Record<string, number>>; picked?: string | null; onPick?: (m: MaterialLine) => void }) {
  const lines = materialLines(materials)
  if (!lines.length) return <p className="text-sm text-ink-soft">No materials yet: bosses, mini-bosses and half the chests drop them.</p>
  return (
    <div className="flex flex-wrap gap-1.5" data-testid="materials">
      {lines.map((m) => onPick
        ? <button key={m.id} type="button" onClick={() => onPick(m)} aria-pressed={picked === m.id}
          className={`min-h-9 rounded-full px-3 text-xs font-semibold ${picked === m.id ? 'bg-accent text-accent-ink' : 'bg-sunken'}`}>{materialWord(m)}</button>
        : <span key={m.id} className="rounded-full bg-sunken px-3 py-1.5 text-xs font-semibold">{materialWord(m)}</span>)}
    </div>
  )
}

export interface ShopPanelProps {
  save: Save
  roster: Roster
  /** The town the shop is in: its band sets the armor it sells. */
  placeId: string
  /** Who shops: the active party's members. */
  members: readonly number[]
  insets: { left: number; right: number; top: number; bottom: number }
  onClose: () => void
}

export function ShopPanel({ save, roster, placeId, members, insets, onClose }: ShopPanelProps) {
  const [tab, setTab] = useState<Tab>('buy')
  const [note, setNote] = useState<string | null>(null)
  const [who, setWho] = useState(members[0] ?? 0)
  const [from, setFrom] = useState<MaterialLine | null>(null)
  const names = useNames([...members])
  const name = (id: number) => nameOr(names, roster, id)
  const onSale = armorOnSale(placeId)

  const act = (rule: (s: Save) => SmithChange, done: string) => {
    const now = useGame.getState().save
    if (!now) return
    const r = rule(now)
    if ('error' in r) { setNote(SMITH_ERROR_WORDS[r.error]); return }
    void changeSave(() => r.save)
    setNote(done)
  }
  const buy = (id: ItemId) => {
    const now = useGame.getState().save
    if (!now) return
    const r = buyItem(now, id)
    if ('error' in r) { setNote(r.error === 'gold' ? 'Not enough gold' : 'Your bag is full'); return }
    void changeSave((s) => ({ ...s, ...r }))
    setNote(`Bought a ${ITEMS[id].label.toLowerCase()}`)
  }
  const t = save.travelers[String(who)]
  const own = new Set<string>(t ? rpgPresetWeapons(t.classId) : [])
  const kinds = [...KINDS].sort((a, b) => Number(own.has(b)) - Number(own.has(a)))

  return (
    <div className="absolute inset-0 z-30 flex flex-col gap-2 bg-page text-ink" role="dialog" aria-label="Shop" data-testid="shop"
      style={{ paddingLeft: insets.left + 12, paddingRight: insets.right + 12, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }}
      onPointerDown={(ev) => ev.stopPropagation()}>
      <header className="flex items-center gap-3">
        <h2 className="font-display text-lg font-bold">Shop</h2>
        <span className="text-sm font-semibold tabular-nums" data-testid="shop-purse">{save.gold.toLocaleString()} gold</span>
        <span className="hidden text-xs text-ink-soft sm:inline">{ITEM_IDS.map((id) => `${ITEMS[id].label} ×${save.bag[id]}`).join(' · ')}</span>
        <span className="min-w-0 flex-1 truncate text-right text-sm text-ink-soft" role="status" data-testid="shop-note">{note ?? ''}</span>
        <Button variant="secondary" size="sm" onClick={onClose}>Leave</Button>
      </header>
      <Tabs label="Shop" value={tab} onChange={(v) => { setTab(v); setNote(null) }} options={TABS} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'buy' && (
          <div className="grid gap-3 sm:grid-cols-2" data-testid="shop-buy">
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-semibold text-ink-soft">Field items (up to 99 each)</p>
              {ITEM_IDS.map((id) => (
                <div key={id} className="flex items-center justify-between gap-3 rounded-sm bg-sunken px-3 py-2">
                  <div className="flex flex-col"><span className="font-semibold">{ITEMS[id].label} <span className="text-xs text-ink-soft">×{save.bag[id]}</span></span><span className="text-xs text-ink-soft">{ITEMS[id].what}</span></div>
                  <Button size="sm" disabled={save.gold < ITEMS[id].price} onClick={() => buy(id)}>{`${ITEMS[id].price} gold`}</Button>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-semibold text-ink-soft">Armor, one grade at a time · this shop sells to G{onSale}</p>
              {members.map((id) => {
                const a = save.travelers[String(id)]?.armor ?? 0
                const g = a + 1
                const top = a >= GEAR_GRADE_MAX, far = g > onSale
                return (
                  <div key={id} className="flex items-center justify-between gap-3 rounded-sm bg-sunken px-3 py-2">
                    <div className="flex min-w-0 flex-col"><span className="truncate font-semibold">{name(id)}</span><span className="text-xs text-ink-soft">Armor G{a}</span></div>
                    <Button size="sm" disabled={top || far || save.gold < armorPrice(g)}
                      onClick={() => act((s) => raiseArmor(s, id, placeId), `${name(id)}: armor G${g}`)}>{top ? 'Top' : far ? `G${g} further out` : `G${g} · ${armorPrice(g)} gold`}</Button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {tab === 'smith' && (
          <div className="flex flex-col gap-2" data-testid="shop-smith">
            <div className="flex flex-wrap gap-1.5">
              {members.map((id) => (
                <Button key={id} size="sm" variant={id === who ? 'primary' : 'secondary'} aria-pressed={id === who} onClick={() => setWho(id)}>{name(id)}</Button>
              ))}
            </div>
            {t && <p className="text-xs text-ink-soft">{name(who)} · {CLASS_NAME[t.classId]}: her three highlighted. A raise takes 100 × the grade in gold and one material of that kind at that grade.</p>}
            <div className="grid gap-1.5 sm:grid-cols-2">
              {t && kinds.map((k) => {
                const g = (t.weapons[k] ?? 0) + 1
                const need = `${k}.${g}`
                const have = save.materials[need] ?? 0
                const top = g > GEAR_GRADE_MAX
                return (
                  <div key={k} className={`flex items-center justify-between gap-2 rounded-sm px-3 py-2 ${own.has(k) ? 'bg-accent-wash' : 'bg-sunken'}`}>
                    <div className="flex min-w-0 flex-col">
                      <span className="text-sm font-semibold">{kindWord(k)} <span className="font-normal text-ink-soft">G{g - 1}</span></span>
                      <span className="text-xs text-ink-soft">{top ? 'Top grade' : `needs ${kindWord(k).toLowerCase()} G${g} · have ${have}`}</span>
                    </div>
                    <Button size="sm" disabled={top || have < 1 || save.gold < weaponPrice(g)}
                      onClick={() => act((s) => raiseWeapon(s, who, k), `${name(who)}: ${kindWord(k).toLowerCase()} G${g}`)}>{top ? 'Top' : `G${g} · ${weaponPrice(g)} gold`}</Button>
                  </div>
                )
              })}
            </div>
            <MaterialChips materials={save.materials} />
          </div>
        )}

        {tab === 'exchange' && (
          <div className="flex flex-col gap-2" data-testid="shop-exchange">
            <p className="text-sm text-ink-soft">Pick a material you hold {EXCHANGE_RATE} of, then the kind you want: {EXCHANGE_RATE} for 1 at the same grade, free.</p>
            <MaterialChips materials={save.materials} picked={from?.id ?? null} onPick={(m) => { setFrom(m); setNote(null) }} />
            {from && (
              <div className="flex flex-wrap gap-1.5">
                {KINDS.filter((k) => k !== from.kind).map((k) => (
                  <Button key={k} size="sm" variant="secondary" disabled={(save.materials[from.id] ?? 0) < EXCHANGE_RATE}
                    onClick={() => act((s) => exchangeMaterials(s, from.kind, k, from.grade), `${EXCHANGE_RATE} ${kindWord(from.kind).toLowerCase()} G${from.grade} → 1 ${kindWord(k).toLowerCase()} G${from.grade}`)}>
                    {`→ ${kindWord(k)} G${from.grade}`}
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
