import type { Campaign } from './campaign'
import type { CampaignInput } from './input'

export const PRISM_SIDES = ['quest-heart', 'quest-deed', 'farm-heart', 'farm-deed', 'cyberpunk-heart', 'cyberpunk-deed'] as const
export type PrismSide = typeof PRISM_SIDES[number]
export const QUEEN_OUTCOMES = ['won-over', 'sent-home'] as const

export type KingdomRoute = { act: 1 | 2 | 3 | 4; location?: string; after?: readonly string[] }
export type RestorationLedger = Readonly<Record<string, {
  crownedStones: readonly number[]
  strongholdStones: readonly number[]
  formerQueens: readonly string[]
}>>

export type Kingdom = {
  id: string
  routes: Readonly<Record<string, KingdomRoute>>
  crowns?: Readonly<Record<string, { chapter: string; stone: number }>>
  strongholds?: Readonly<Record<string, { name: string; chapter: string; choice: string; stone: number }>>
  rescues?: Readonly<Record<string, { chapter: string; encounter: string; keys: readonly string[] }>>
  approach?: string
  finale?: {
    rite: string
    ending: string
    ledger: RestorationLedger
  }
}

export type KingdomProgress = {
  kingdom: string
  approach: boolean
  crownedStones: readonly number[]
  strongholdStones: readonly number[]
  restoredKeys: readonly string[]
}
export type WorldEvidence = {
  kingdoms: readonly KingdomProgress[]
  litSides?: readonly PrismSide[]
  finaleElsewhere?: boolean
}

export function kingdomOf(input: CampaignInput): Kingdom | undefined {
  return input.schema === 2 ? input.kingdom : undefined
}

export function chapterNeeds(input: CampaignInput, chapter: string): readonly string[] {
  const requires = input.chapters[chapter]!.requires
  const after = kingdomOf(input)?.routes[chapter]?.after
  return after ? [...new Set([...requires, ...after])] : requires
}

export function completedKingdom(input: CampaignInput, campaign: Campaign) {
  const kingdom = kingdomOf(input)
  if (!kingdom) return undefined
  const reached = new Set([...campaign.read, ...campaign.completed])
  const strongholds = Object.entries(kingdom.strongholds ?? {}).flatMap(([id, stone]) => {
    const choice = campaign.choices[stone.choice]
    const outcome = QUEEN_OUTCOMES.find(option => option === choice)
    return reached.has(stone.chapter) && outcome ? [{ id, name: stone.name, outcome, stone: stone.stone }] : []
  })
  const crownedStones = Object.values(kingdom.crowns ?? {}).filter(row => campaign.read.includes(row.chapter)).map(row => row.stone)
  const strongholdStones = strongholds.map(row => row.stone)
  const restoredKeys = Object.values(kingdom.rescues ?? {})
    .filter(row => campaign.read.includes(row.chapter) && campaign.completed.includes(row.encounter)).flatMap(row => row.keys)
  return {
    kingdom: kingdom.id, approach: !!kingdom.approach && campaign.read.includes(kingdom.approach),
    crownedStones, strongholdStones, restoredKeys, strongholds,
    crownedFives: crownedStones.length, strongholdCrowns: strongholdStones.length, restoredQueens: restoredKeys.length,
  }
}

export function finaleProgress(input: CampaignInput, campaign: Campaign, evidence?: WorldEvidence) {
  const finale = kingdomOf(input)?.finale
  if (!finale) return undefined
  const local = completedKingdom(input, campaign)
  const accounts = [...(evidence?.kingdoms ?? []), ...(local ? [local] : [])]
  const count = <T>(expected: readonly T[], credited: readonly T[]): number => {
    const keys = new Set(credited)
    return expected.filter(key => keys.has(key)).length
  }
  let approaches = 0, crownedFives = 0, strongholdCrowns = 0, restoredQueens = 0
  const required = { approaches: 0, crownedFives: 0, strongholdCrowns: 0, restoredQueens: 0 }
  for (const [id, row] of Object.entries(finale.ledger)) {
    const evidence = accounts.filter(checkpoint => checkpoint.kingdom === id)
    required.approaches++
    required.crownedFives += row.crownedStones.length
    required.strongholdCrowns += row.strongholdStones.length
    required.restoredQueens += row.formerQueens.length
    if (evidence.some(checkpoint => checkpoint.approach)) approaches++
    crownedFives += count(row.crownedStones, evidence.flatMap(checkpoint => checkpoint.crownedStones))
    strongholdCrowns += count(row.strongholdStones, evidence.flatMap(checkpoint => checkpoint.strongholdStones))
    restoredQueens += count(row.formerQueens, evidence.flatMap(checkpoint => checkpoint.restoredKeys))
  }
  const lit = PRISM_SIDES.filter(side => evidence?.litSides?.includes(side)).length
  return {
    approaches, crownedFives, strongholdCrowns, restoredQueens, lit, required,
    riteReady: approaches === required.approaches && crownedFives === required.crownedFives
      && strongholdCrowns === required.strongholdCrowns && restoredQueens === required.restoredQueens,
    endingReady: lit === PRISM_SIDES.length,
  }
}

export function chapterGateOpen(input: CampaignInput, campaign: Campaign, chapter: string, evidence?: WorldEvidence) {
  const finale = kingdomOf(input)?.finale
  if (!finale || (chapter !== finale.rite && chapter !== finale.ending)) return true
  if (evidence?.finaleElsewhere) return false
  const progress = finaleProgress(input, campaign, evidence)!
  return chapter === finale.rite ? progress.riteReady : progress.endingReady
}
