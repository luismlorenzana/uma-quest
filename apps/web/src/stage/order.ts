// The party's field order (Q12): who leads, chosen at the inn, then the rest in the slice's own order (SL3). Fights keep
// the slice's order, since each Uma's place there is her class's (Q9).
import { SLICE_PARTY } from '@quest/domain'

export function fieldOrder(leader: number | null): number[] {
  const ids = SLICE_PARTY.map((p) => p.outfitId as number)
  return leader && ids.includes(leader) ? [leader, ...ids.filter((id) => id !== leader)] : ids
}
