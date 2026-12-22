// A sensible move from what the player can see, and nothing more. It's the move that glows after two losses, and what the
// balance tests play as a careful player.
import { actorOf, counts, refusal } from './battle'
import { encounterOf } from './encounters'
import { handsOf } from './kinds'
import { FOCUS } from './numbers'
import { up } from './run'
import { SKILLS } from './skills'
import type { Fight, Foe, Move } from './types'

export function advise(s: Fight): Move | null {
  const her = actorOf(s), standing = s.foes.filter(up)
  if (!her || !standing.length) return null
  const { allows } = encounterOf(s.order), hand = Math.min(FOCUS.spend, her.focus), mine = handsOf(her)
  const can = (move: Move) => (refusal(s, move) ? null : move)

  // What she's tried on whom: a kind that bounced isn't worth trying again.
  const tried = new Set(s.moves.flatMap((m) => (m.do === 'attack' ? [`${m.target}:${m.kind}`] : [])))
  const right = (f: Foe) => mine.find((k) => counts(f, k))
  const guess = (f: Foe) => (f.known.length < f.weak.length ? mine.find((k) => !tried.has(`${f.id}:${k}`)) : undefined)

  if (allows.includes('skill')) {
    const hurt = s.heroines.filter((h) => up(h) && h.hp < h.maxHp * 0.62), worst = [...hurt].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
    if (her.way === 'healer') {
      if (hurt.length >= 3) { const m = can({ do: 'skill', skill: 'round-of-drinks', focus: Math.min(1, hand) }); if (m) return m }
      if (worst && worst.hp < worst.maxHp * 0.5) { const m = can({ do: 'skill', skill: 'mend', target: worst.id, focus: 0 }); if (m) return m }
    }
    const all = her.skills.find((id) => SKILLS[id].to === 'foes'), shielded = standing.filter((f) => !f.broken)
    const reaches = shielded.filter((f) => counts(f, her.art) || (f.known.length < f.weak.length && s.round === 1))
    if (all && reaches.length >= 2) { const m = can({ do: 'skill', skill: all, focus: 0 }); if (m) return m }
  }
  // Lightning on anyone Soaked jumps to everybody else who is.
  const wet = standing.filter((f) => f.soaked && !f.broken)
  if (mine.includes('lightning') && wet.length >= 2) { const on = [...wet].sort((a, b) => a.shield - b.shield || a.hp - b.hp)[0]!; return { do: 'attack', kind: 'lightning', target: on.id, focus: 0 } }
  // The eel's coming for everybody: brace if she's wet, unless somebody can stop it first.
  const eel = standing.find((f) => f.look === 'brewer' && f.raised)
  if (eel && her.soaked && allows.includes('guard') && !(right(eel) && eel.shield - 1 <= hand)) return { do: 'guard' }
  // A barrel with her name on it: brace, unless she can stop it.
  const coming = standing.find((f) => f.raised && f.aim === her.id)
  if (coming && allows.includes('guard') && !(right(coming) && coming.shield - 1 <= hand)) return { do: 'guard' }

  // Whoever's about to have her turn and can be Broken now: that's a blow nobody takes.
  const waiting = (f: Foe) => !f.broken && !f.eating && s.turns.indexOf(f.id) > s.turn
  // The orc with the door only matters when her trough is about to land: until then, Focus is worth more saved.
  const pressing = (f: Foe) => (f.look === 'bruiser' ? f.raised === 1 : waiting(f) || f.raised > 0)
  const kindFor = (f: Foe) => right(f) ?? guess(f)
  const stop = standing.filter((f) => pressing(f) && kindFor(f) && f.shield - 1 <= hand && (right(f) || f.look !== 'bruiser'))
    .sort((a, b) => b.raised - a.raised || Number(!right(a)) - Number(!right(b)) || a.shield - b.shield || a.hp - b.hp)[0]
  if (stop) return { do: 'attack', kind: kindFor(stop)!, target: stop.id, focus: stop.shield - 1 }

  const down = standing.filter((f) => f.broken).sort((a, b) => a.hp - b.hp)[0]
  if (down) {
    const big = allows.includes('skill') ? her.skills.find((id) => SKILLS[id].to === 'foe' && SKILLS[id].power) : undefined
    const m = big && hand && can({ do: 'skill', skill: big, target: down.id, focus: hand })
    return m || { do: 'attack', kind: right(down) ?? mine[0]!, target: down.id, focus: hand }
  }
  // Nobody to stop and nobody down: take a point off whoever's closest to Breaking, and save.
  const next = [...standing].sort((a, b) => Number(!kindFor(a)) - Number(!kindFor(b)) || a.shield - b.shield || a.hp - b.hp)[0]!
  return { do: 'attack', kind: kindFor(next) ?? mine[0]!, target: next.id, focus: 0 }
}
