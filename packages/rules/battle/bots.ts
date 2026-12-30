// People who've never read the rules, as rules: what the balance tests play with. Not part of the game.
import { advise } from './advice'
import { prepare, step } from './battle'
import { leadKind, STAND_INS } from './kinds'
import { actorOf, counts, purseOf, refusal } from './moves'
import { up } from './run'
import { SKILLS, type SkillId } from './skills'
import type { Fight, Heroine, Move, QuestOrder } from './types'

export type Bot = (s: Fight, her: Heroine) => Move
const mends = (s: Fight, her: Heroine): Move | null => {
  if (her.way !== 'healer') return null
  const hurt = s.heroines.filter((h) => up(h) && h.hp < h.maxHp * 0.6), worst = [...hurt].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
  const move: Move | null = hurt.length >= 3 ? { do: 'skill', skill: 'round-of-drinks', focus: 0 } : worst && worst.hp < worst.maxHp * 0.5 ? { do: 'skill', skill: 'mend', target: worst.id, focus: 0 } : null
  return move && !refusal(s, move) ? move : null
}
export const BOTS = {
  /** Attacks, every turn, at whoever's first. */
  masher: (s, her) => ({ do: 'attack', kind: leadKind(her), target: s.foes.find((f) => up(f) && f.id === her.dared?.by)?.id ?? s.foes.find(up)!.id, focus: 0 }),
  /** Heals, uses her big skill, and spends every Focus as it comes. */
  spender: (s, her) => {
    const foes = s.foes.filter(up), foe = foes.find((f) => f.broken) ?? foes.find((f) => counts(f, her.arm) || counts(f, her.art)) ?? foes[0]!, focus = purseOf(her)
    const big = ({ warrior: 'haymaker', spellblade: 'twin-cut', mage: 'bolt', summoner: 'familiar', healer: null } as const satisfies Record<string, SkillId | null>)[her.way]
    const move: Move | null = big && SKILLS[big] ? { do: 'skill', skill: big, target: foe.id, focus } : null
    return mends(s, her) ?? (move && !refusal(s, move) ? move : { do: 'attack', kind: counts(foe, her.arm) ? her.arm : counts(foe, her.art) ? her.art : leadKind(her), target: foe.id, focus })
  },
  /** Saves for the Break, and gives the Crown's light. It's Auto. */
  saver: (s) => advise(s)!,
  /** The same, with the big moves too. */
  player: (s) => advise(s, { big: true })!,
} satisfies Record<string, Bot>

export function play(order: QuestOrder, bot: Bot): Fight {
  let s = prepare(order)
  for (let n = 0; !s.over; n++) {
    if (n > 600) throw new Error(`This fight never ends: ${order.encounter}, ${order.seed}`)
    const move = bot(s, actorOf(s)!), next = step(s, move)
    if (next === s) throw new Error(`The rules refused a bot: ${JSON.stringify(move)}, ${refusal(s, move)}`)
    s = next
  }
  return s
}
const FIVE = STAND_INS.map((h) => h.id)
/** How often a bot wins, and how many rounds a win takes it. */
export function rate(encounter: string, bot: Bot, fights: number, more: Partial<QuestOrder> = {}) {
  const all = Array.from({ length: fights }, (_, i) => play({ party: FIVE, bonds: [], encounter, seed: i * 31 + 1, ...more }, bot)), won = all.filter((s) => s.over === 'won')
  return { won: won.length / fights, rounds: won.reduce((n, s) => n + s.round, 0) / (won.length || 1) }
}
