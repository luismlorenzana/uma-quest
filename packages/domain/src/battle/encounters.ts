// Encounters as data: who's there, what may be done, and how it's paid.
import type { BattleOrder } from './contracts'
import { isArm, otherKind } from './kinds'
import { VOW_COST } from './numbers'
import type { Foe, Heroine, Move } from './types'

export interface Encounter {
  /** What this fight teaches: moves not listed aren't on screen, and the rules refuse them (QR33). */
  allows: readonly Move['do'][]
  /** The round the Crown arrives; 1 is from the start. */
  crownAt: number
  weight: keyof typeof VOW_COST
  foes(party: readonly Heroine[]): Foe[]
}

/** The orc with the pub's door. She's sized to the Heroine in front of her, whoever that is: `toughness` counts that
 * Heroine's own weak hits, her blows take a share of that Heroine's HP, and she's weak to the kind her Way doesn't lead with. */
export const DOOR = { planks: 4, toughness: 13, shove: 0.18, trough: 0.9, /** Rounds from the lift to the landing. */ warning: 2 } as const

function bruiser(her: Heroine): Foe {
  const kind = otherKind(her), def = 40, res = 40
  const hit = isArm(kind) ? her.atk * (100 / (100 + def)) : her.mag * (100 / (100 + res))
  const hp = Math.round(DOOR.toughness * hit)
  return { id: 'bruiser', look: 'bruiser', hp, maxHp: hp, sp: 0, atk: 0, mag: 0, def, res, spd: 20, shield: DOOR.planks, maxShield: DOOR.planks, weak: [kind], known: [], broken: 0, back: false, raised: 0, intent: null }
}

const first = (crownAt: number): Encounter => ({ allows: ['attack'], crownAt, weight: 'fight', foes: (party) => [bruiser(party[0]!)] })

/** `first.aldenmark` is her own street in Aldenmark. `.again` is another try, with the Crown there from the start. */
export const ENCOUNTERS: Readonly<Record<string, Encounter>> = {
  'first.aldenmark': first(2),
  'first.aldenmark.again': first(1),
}
export function encounterOf(order: Pick<BattleOrder, 'encounter'>): Encounter {
  const found = Object.hasOwn(ENCOUNTERS, order.encounter) ? ENCOUNTERS[order.encounter] : undefined
  if (!found) throw new RangeError(`No encounter ${order.encounter}`)
  return found
}
