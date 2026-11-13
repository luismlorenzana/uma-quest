// What a shop sells and the smith does (Q29; the spec's part 4, SP49, SP51, SP53): armor one grade at a time for 150 × g
// at a shop in band ⌈g ÷ 2⌉ or beyond (the Hub sells G1–G2); a weapon kind one grade for 100 × g and one material of that
// kind at grade g, at any shop; and the exchange, three of one kind for one of another at the same grade, free. Weapon
// grades are hers by kind and serve every class (SP23). Pure, small tables only, so it rides in the domain's main entry.
// The prices are SP49's stand-ins until Q13's numbers, all in this one table.
import { RPG_WEAPONS, type RpgWeapon } from '../rpg/kinds'
import type { Save, Traveler } from '../save/save'
import { placeById } from '../world/places'
import { BAND_KINDS, MATERIAL_MAX, materialId } from './pay'

/** The top grade of armor and weapons. */
export const GEAR_GRADE_MAX = 10
/** Armor raised to grade g (SP49). */
export const armorPrice = (grade: number): number => 150 * grade
/** A weapon raised to grade g (SP49), with one material of its kind at grade g. */
export const weaponPrice = (grade: number): number => 100 * grade
/** Materials the exchange takes for one (SP53). */
export const EXCHANGE_RATE = 3

/** The highest armor grade a place's shop sells: a band-b town to G2b, the Hub G2 (SP49); 0 where there's no shop. */
export function armorOnSale(placeId: string): number {
  const p = placeById(placeId)
  if (!p) return 0
  if (p.kind === 'hub') return 2
  return p.kind === 'town' ? Math.min(GEAR_GRADE_MAX, 2 * p.band) : 0
}

export type SmithError = 'no-traveler' | 'not-sold' | 'max' | 'gold' | 'material' | 'kind' | 'same-kind' | 'few' | 'full'
export type SmithChange = { save: Save } | { error: SmithError }

/** What a refusal says, for the shop's one line. */
export const SMITH_ERROR_WORDS: Readonly<Record<SmithError, string>> = {
  'no-traveler': 'She isn\'t in a party here',
  'not-sold': 'This shop doesn\'t sell that grade; a town further out does',
  max: 'G10 is the top grade',
  gold: 'Not enough gold',
  material: 'The smith needs a material of that kind and grade',
  kind: 'Not a weapon kind',
  'same-kind': 'Exchange for another kind',
  few: `The exchange takes ${EXCHANGE_RATE} of one kind`,
  full: `That kind is already at ${MATERIAL_MAX}`,
}

function withTraveler(save: Save, outfitId: number, change: (t: Traveler) => { t: Traveler; gold: number; materials?: Record<string, number> } | SmithError): SmithChange {
  const t = save.travelers[String(outfitId)]
  if (!t) return { error: 'no-traveler' }
  const r = change(t)
  if (typeof r === 'string') return { error: r }
  return { save: { ...save, gold: r.gold, ...(r.materials ? { materials: r.materials } : {}), travelers: { ...save.travelers, [String(outfitId)]: r.t } } }
}

/** Her armor one grade up at this place's shop (SP49). */
export function raiseArmor(save: Save, outfitId: number, placeId: string): SmithChange {
  return withTraveler(save, outfitId, (t) => {
    const g = t.armor + 1
    if (g > GEAR_GRADE_MAX) return 'max'
    if (g > armorOnSale(placeId)) return 'not-sold'
    if (save.gold < armorPrice(g)) return 'gold'
    return { t: { ...t, armor: g }, gold: save.gold - armorPrice(g) }
  })
}

/** A material less, dropped from the save at 0 (the save keeps only 1–999). */
function spend(materials: Readonly<Record<string, number>>, id: string, n: number): Record<string, number> {
  const out = { ...materials }
  const left = (out[id] ?? 0) - n
  if (left > 0) out[id] = left
  else delete out[id]
  return out
}

/** One weapon kind one grade up at the smith (SP49, SP51, SP53): 100 × g gold and one material of that kind at grade g. */
export function raiseWeapon(save: Save, outfitId: number, kind: string): SmithChange {
  if (!(RPG_WEAPONS as readonly string[]).includes(kind)) return { error: 'kind' }
  return withTraveler(save, outfitId, (t) => {
    const g = (t.weapons[kind as RpgWeapon] ?? 0) + 1
    if (g > GEAR_GRADE_MAX) return 'max'
    if (save.gold < weaponPrice(g)) return 'gold'
    const id = materialId(kind, g)
    if ((save.materials[id] ?? 0) < 1) return 'material'
    return { t: { ...t, weapons: { ...t.weapons, [kind]: g } }, gold: save.gold - weaponPrice(g), materials: spend(save.materials, id, 1) }
  })
}

/** The exchange (SP53): three of one kind for one of another kind at the same grade, free. */
export function exchangeMaterials(save: Save, from: string, to: string, grade: number): SmithChange {
  const kinds = RPG_WEAPONS as readonly string[]
  if (!kinds.includes(from) || !kinds.includes(to)) return { error: 'kind' }
  if (from === to) return { error: 'same-kind' }
  const a = materialId(from, grade), b = materialId(to, grade)
  if ((save.materials[a] ?? 0) < EXCHANGE_RATE) return { error: 'few' }
  if ((save.materials[b] ?? 0) >= MATERIAL_MAX) return { error: 'full' }
  const materials = spend(save.materials, a, EXCHANGE_RATE)
  materials[b] = (materials[b] ?? 0) + 1
  return { save: { ...save, materials } }
}

/** A material held, for the menus. */
export interface MaterialLine { id: string; kind: string; grade: number; count: number }

/** The save's materials by grade, then the band's kind order (the regions'). */
export function materialLines(materials: Readonly<Record<string, number>>): MaterialLine[] {
  const order = (k: string) => { const i = BAND_KINDS.indexOf(k); return i < 0 ? 99 : i }
  return Object.entries(materials).flatMap(([id, count]) => {
    const [kind, g] = id.split('.') as [string, string]
    return count > 0 ? [{ id, kind, grade: Number(g), count }] : []
  }).sort((x, y) => x.grade - y.grade || order(x.kind) - order(y.kind))
}

/** A band's gear for one Uma (SP49's table): three weapons and one suit raised by the band's two grades. */
export function bandGearCost(band: number): number {
  const lo = 2 * band - 1, hi = 2 * band
  return 3 * (weaponPrice(lo) + weaponPrice(hi)) + armorPrice(lo) + armorPrice(hi)
}
