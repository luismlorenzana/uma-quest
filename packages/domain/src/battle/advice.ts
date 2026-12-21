// A sensible move from what the player can see, and nothing more. It's the move that glows after two losses, and what the
// balance tests play as a careful player.
import { actorOf } from './battle'
import { leadKind, otherKind, type Kind } from './kinds'
import { FOCUS } from './numbers'
import type { Fight, Move } from './types'

export function advise(s: Fight): Move | null {
  const her = actorOf(s), standing = s.foes.filter((f) => f.hp > 0)
  if (!her || !standing.length) return null
  const mine: Kind[] = [leadKind(her), otherKind(her)]
  const right = (f: Fight['foes'][number]) => mine.find((k) => f.known.includes(k))
  const foe = standing.find((f) => f.broken) ?? standing.find(right) ?? standing[0]!
  // Until something's found, the kind that hasn't bounced off yet.
  const tried = new Set(s.moves.flatMap((m) => (m.do === 'attack' && m.target === foe.id ? [m.kind] : [])))
  const kind = right(foe) ?? mine.find((k) => !tried.has(k)) ?? mine[0]!
  const hand = Math.min(FOCUS.spend, her.focus)
  if (foe.broken) return { do: 'attack', kind, target: foe.id, focus: hand }
  const need = foe.shield - 1
  return { do: 'attack', kind, target: foe.id, focus: foe.raised === 1 && right(foe) && need <= hand ? need : 0 }
}
