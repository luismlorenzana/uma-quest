// Test-only (excluded from the build): inputs frozen from uma-rpg's world, balance party and Rift at 35b4477 (Q8, D13).
// uma-rpg's engine tests build a few fights from those modules, which hold thousands of lines of uma-rpg's economy that
// uma-quest doesn't copy. Each input here is exactly what those calls returned, generated once from uma-rpg's own source
// by a one-off script, so the copied tests keep their bodies and check the same fights. Invented ids only, no names.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BattleAlly, BattleEnemy, BattleInput } from './types'

interface FrozenStage { level: number; enemies: BattleEnemy[]; waves?: BattleEnemy[][] }
interface FrozenWorld {
  source: string
  /** engine.test: `balanceStage(stage, 9000 + order, balanceParty(stage.level, on curve, v14), 14)`, orders 1–5. */
  v14Stages: BattleInput[]
  /** engine-v16-trees: `balanceParty(40, on curve, v16)` and `balanceParty(40, { engine: 15 })`. */
  v16BalanceParty40: BattleAlly[]
  v15BalanceParty40: BattleAlly[]
  /** engine-v21: `balanceMember(c, i, level, on curve, v21)` for its party (Brawler, Mage, Spell Blade, Summoner, Cleric). */
  v21Party: Record<'40' | '50', BattleAlly[]>
  /** hands-v15 and healers-v15: the boss stage of region 1 on continents 2 and 3 (`regionChapter(...).nodes.at(-1)`). */
  v15Stage2: FrozenStage
  v15Stage3: FrozenStage
}

const WORLD = JSON.parse(readFileSync(join(__dirname, 'frozen-world.fixture.json'), 'utf8')) as FrozenWorld
const copy = <T>(value: T): T => structuredClone(value)

export function frozenV14Stage(order: number): BattleInput {
  const input = WORLD.v14Stages[order - 1]
  if (!input) throw new RangeError(`no frozen v14 stage for continent ${order}`)
  return copy(input)
}
export const frozenBalanceParty40 = (engine: 15 | 16): BattleAlly[] => copy(engine === 16 ? WORLD.v16BalanceParty40 : WORLD.v15BalanceParty40)
export function frozenV21Party(level: number, healer = 'cleric'): BattleAlly[] {
  const party = WORLD.v21Party[String(level) as '40' | '50']
  if (!party || healer !== 'cleric') throw new RangeError(`no frozen v21 party at Lv ${level} with a ${healer}`)
  return copy(party)
}
export const frozenStage = (order: 2 | 3): FrozenStage => copy(order === 2 ? WORLD.v15Stage2 : WORLD.v15Stage3)
