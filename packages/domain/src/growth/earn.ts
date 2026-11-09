// Growth after a fight (Q20; the spec's SP18–SP20): each Uma standing at a win earns `fightExp` and 1.5× it as Job Points
// into her traveler entry, the catch-up doubling it while she is below her party's average level. A level gained raises
// her current HP and MP by the gain in their maximums, mid-run (SP19): no free heal, no loss. The downed earn nothing, and a
// lost or fled fight pays nothing. On the fight subpath: the HP gain reads her build.
import type { PartyRun } from '../save/party'
import type { Traveler } from '../save/save'
import { partyBuilder, type OutfitStats } from './build'
import { fightExp, gainExp, partyAverage, type GrowthFight } from './exp'
import { fightJp } from './jp'

/** The most Job Points a pool keeps (the save's bound); the spec sets no cap, and 38,220 is a whole climb's. */
export const JP_POOL_MAX = 99_999_999

/** What one Uma took from a win. */
export interface FightGain { outfitId: number; exp: number; jp: number; level: number; levels: number }

/** A won fight's growth: the travelers after it, the run with each level-up's HP and MP, and each Uma's gain. */
export function earnFight(input: {
  travelers: Readonly<Record<string, Traveler>>
  run: PartyRun
  foeLevel: number
  kind: GrowthFight
  outfits: (outfitId: number) => OutfitStats | undefined
}): { travelers: Record<string, Traveler>; run: PartyRun; gains: FightGain[] } {
  const { run } = input
  const travelers: Record<string, Traveler> = { ...input.travelers }
  const of = (id: number): Traveler => {
    const t = travelers[String(id)]
    if (!t) throw new RangeError(`no traveler ${id}`)
    return t
  }
  const average = partyAverage(run.party.map((u) => of(u.outfitId).level))
  const before = partyBuilder(input.travelers, input.outfits)
  const gains: FightGain[] = []
  for (const u of run.party) {
    if (u.down) continue
    const t = of(u.outfitId)
    const exp = fightExp({ foeLevel: input.foeLevel, kind: input.kind, level: t.level, partyAverage: average })
    if (exp <= 0) continue
    const jp = fightJp(exp)
    const grown = gainExp(t, exp)
    travelers[String(u.outfitId)] = { ...t, level: grown.level, exp: grown.exp, jp: Math.min(JP_POOL_MAX, t.jp + jp) }
    gains.push({ outfitId: u.outfitId, exp, jp, level: grown.level, levels: grown.gained })
  }
  if (!gains.some((g) => g.levels > 0)) return { travelers, run, gains }
  const after = partyBuilder(travelers, input.outfits)
  const party = run.party.map((u) => {
    if (!gains.some((g) => g.outfitId === u.outfitId && g.levels > 0)) return u
    const was = before(u.outfitId).stats, now = after(u.outfitId).stats
    return { ...u, hp: u.hp + Math.max(0, now.hp - was.hp), mp: u.mp + Math.max(0, now.mp - was.mp) }
  })
  return { travelers, run: { ...run, party }, gains }
}
