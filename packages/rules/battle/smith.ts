// The smith's (docs/rpg/definition.md, "Growing, spending and resting"): the armoury, which is everybody's, and the charms, which
// are each woman's own. Both are bought with a road's gold in its town, and both are kept in the save from road to road.
import { ARMS, ARTS, type Kind } from './kinds'
import type { Charm } from './types'

/** Ten kinds of weapon and one of armour, grades 1 to 10, shared by everybody: raise your axes, and every axe-woman hits harder. */
export const ARMOURY = [...ARMS, ...ARTS, 'armour'] as const satisfies readonly (Kind | 'armour')[]
export type Forge = typeof ARMOURY[number]
export type Armoury = Readonly<Partial<Record<Forge, number>>>
export const GRADES = 10
/** What a grade does: a little more from every hit of that kind, or a little less from every blow, for each grade above the first. */
export const PER_GRADE = { hit: 0.03, armour: 0.025 } as const
export const gradeOf = (armoury: Armoury | undefined, k: Forge): number => Math.min(GRADES, Math.max(1, Math.round(armoury?.[k] ?? 1)))
/** What the next grade costs at the smith: 20 gold for the second, 60 for the tenth. */
export const gradePrice = (next: number): number => 10 + 5 * next
export const hitsHarder = (armoury: Armoury | undefined, k: Kind): number => 1 + PER_GRADE.hit * (gradeOf(armoury, k) - 1)
export const armoured = (armoury: Armoury | undefined): number => 1 - PER_GRADE.armour * (gradeOf(armoury, 'armour') - 1)

/** Small, odd, and they change how she plays. Two each. */
export const CHARMS: Readonly<Record<Charm, { price: number }>> = {
  'wet-towel': { price: 20 }, garter: { price: 24 }, 'lucky-spoon': { price: 22 }, 'odd-socks': { price: 18 }, 'love-letter': { price: 20 }, 'spare-plaster': { price: 26 },
}
export const CHARM_IDS = Object.keys(CHARMS) as Charm[]
export const CHARMS_WORN = 2
/** A crowned castle's home (QR19): its teacher teaches for a quarter less, and its shop has the kingdom's best charms for half. */
export const HOME = { teacher: 0.75, shop: 0.5 } as const
export const teacherPrice = (price: number): number => Math.ceil(price * HOME.teacher)
/** Why these can't be worn, or null when they can: two each at most, and no more of a charm worn than the five have. */
export function charmRefusal(owned: Readonly<Partial<Record<Charm, number>>>, worn: Readonly<Partial<Record<string, readonly Charm[]>>>, her: string, charms: readonly Charm[]): 'too-many' | 'not-owned' | null {
  if (charms.length > CHARMS_WORN || new Set(charms).size !== charms.length) return 'too-many'
  const after = { ...worn, [her]: charms }
  return charms.every((c) => Object.hasOwn(CHARMS, c) && Object.values(after).filter((list) => list?.includes(c)).length <= (owned[c] ?? 0)) ? null : 'not-owned'
}
