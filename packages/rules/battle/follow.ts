// The screen's own copy of a fight, moved on one event at a time while the last move plays out. It works nothing out: every number
// comes from the event, or from the fight as the rules left it. Once everything's played, the screen shows the rules' own state.
import { BREAK_ROUNDS } from './numbers'
import { foeIn, heroineIn, unitIn } from './run'
import { SKILLS } from './skills'
import type { BattleEvent, Fight, Foe, Intent, Trouble, UnitId } from './types'

const copyOf = <T>(value: T): T => structuredClone(value)
/** Whose turn it is, from where the round's got to. */
function turnOf(f: Fight, id: UnitId): void {
  const at = f.turns.indexOf(id, f.turn)
  if (at >= 0) f.turn = at
}
/** What she's holding up, once she's made her move. */
function raises(foe: Foe, now: Intent): void {
  switch (now.move) {
    case 'lift': foe.raised = now.rounds; return
    case 'hold': foe.raised--; return
    case 'fish': case 'raise': foe.raised = 1; return
    case 'heave': case 'claim': Object.assign(foe, { raised: 1, aim: now.target }); return
    case 'propose': Object.assign(foe, { raised: 3, aim: now.target }); return
    case 'trough': case 'barrel': case 'eel': case 'hammer': case 'carry': case 'wed': Object.assign(foe, { raised: 0, aim: null })
  }
}

/** Broken or beaten, she's let go of whatever she had hold of. */
function lets(f: Fight, id: UnitId): void {
  for (const h of f.heroines) { if (h.offer === id) h.offer = null; if (h.dared?.by === id) h.dared = null }
}

/** Plays one event onto `f`. `after` is the fight as the move left it. */
export function follow(f: Fight, e: BattleEvent, after: Fight): void {
  const id = 'id' in e && typeof e.id === 'string' ? e.id : '', her = heroineIn(f, id) ?? f.bench.find((b) => b.id === id), foe = foeIn(f, id), unit = her ?? foe
  const now = f.round === after.round
  switch (e.kind) {
    case 'round':
      f.round = e.round
      for (const u of [...f.heroines, ...f.foes]) {
        for (const k of ['might', 'ward', 'haste'] as const) u[k] -= Math.sign(u[k])
        for (const k of Object.keys(u.is) as Trouble[]) if (k !== 'flustered' && --u.is[k]! <= 0) delete u.is[k]
      }
      for (const h of f.heroines) { h.dares = Math.max(0, h.dares - 1); if (h.dared && --h.dared.rounds <= 0) h.dared = null }
      f.tagged = []
      if (e.round !== after.round) return
      Object.assign(f, { turns: [...after.turns], upcoming: [...after.upcoming], turn: 0, quarry: copyOf(after.quarry) })
      for (const x of f.foes) { const is = foeIn(after, x.id)!; Object.assign(x, { intent: copyOf(is.intent), then: copyOf(is.then), planned: copyOf(is.planned) }) }
      return
    case 'crown': f.crown = true; for (const h of f.heroines) h.focus = 0; return
    case 'light': f.light = e.light; return
    case 'gives': heroineIn(f, e.to)!.focus = e.focus; f.light = 0; return
    case 'knocked': f.light = 0; return
    case 'turn': turnOf(f, id); Object.assign(her!, { focus: e.focus, guard: false, covers: false, dodges: false, riposte: false, ready: true }); if (f.gate?.guard === id) f.gate.guard = null; return
    case 'act':
      her!.focus -= e.focus
      her!.sp -= e.sp ?? 0
      // She's had her chance to sign, and she's over it.
      if (e.do !== 'flourish' && !(e.skill && SKILLS[e.skill].free)) { her!.offer = null; delete her!.is.flustered }
      if (e.do === 'guard') her!.guard = true
      if (e.do === 'strike') her!.had.strike = true
      if (e.do === 'party-crown') f.partyCrown = false
      if (e.do === 'flourish') { her!.ring = 0; if (her!.gift === 'bad-idea') her!.hp = Math.max(1, Math.round(her!.hp / 2)) }
      return
    case 'hit': {
      const by = heroineIn(f, e.by), found = foe!.weak.includes(e.with) ? e.with : by?.edge?.kind
      Object.assign(foe!, { hp: e.hp, shield: e.shield, ...(e.soaked && { soaked: false }) })
      delete foe!.is.dozing
      if (e.weak && found && foe!.weak.includes(found) && !foe!.known.includes(found) && foeIn(after, id)!.known.includes(found)) foe!.known.push(found)
      return
    }
    case 'shares': case 'spill': case 'tended': foe!.hp = e.hp; return
    case 'towel': foe!.hp = e.hp; f.guest = e.left; return
    case 'ally': Object.assign(foe!, { hp: e.hp, shield: e.shield }); return
    case 'chip': foe!.shield = e.shield; return
    case 'zapped': Object.assign(foe!, { shield: e.shield, soaked: false }); return
    case 'break': lets(f, id); Object.assign(foe!, { broken: BREAK_ROUNDS, shield: 0, raised: 0, aim: null, eating: 0, intent: null, then: null, planned: null, hidden: false, hoard: 0 }); return
    case 'back': Object.assign(foe!, { broken: 0, shield: foe!.bare ? 1 : foe!.maxShield }); return
    case 'beaten': lets(f, id); Object.assign(foe!, { hp: 0, intent: null, then: null, raised: 0 }); return
    case 'gone': Object.assign(foe!, { hp: 0, guise: null }); return
    case 'unmasked': for (const x of f.foes) if (x.guise) { x.guise = null; if (x !== foe) x.hp = 0 } return
    case 'faces': f.foes = after.foes.map((x) => ({ ...copyOf(foeIn(f, x.id)!), guise: copyOf(x.guise), fake: x.fake, hp: x.fake && e.ids.includes(x.id) ? x.maxHp : foeIn(f, x.id)!.hp })); return
    case 'move':
      turnOf(f, id)
      raises(foe!, e.intent)
      // The eel finds everybody who's standing in it.
      if (e.intent.move === 'eel') for (const h of f.heroines) if (h.hp > 0) h.soaked = false
      if (foe!.then) { foe!.intent = foe!.then; foe!.then = null }
      return
    case 'skip': turnOf(f, id); if (e.why === 'eating') foe!.eating--; return
    case 'hurt': Object.assign(her!, { hp: e.hp, cushion: Math.max(0, her!.cushion - (e.soft ?? 0)) }); delete her!.is.dozing; return
    case 'still-up': her!.hp = 1; return
    case 'tag': {
      const i = f.heroines.findIndex((h) => h.id === e.id), j = f.bench.findIndex((b) => b.id === e.partner), partner = f.bench[j]!
      f.bench[j] = { ...f.heroines[i]!, ready: false, guard: false }
      f.heroines[i] = { ...partner, ready: false }
      f.tagged.push(e.id, e.partner)
      for (const x of f.foes) { const is = foeIn(after, x.id)!; Object.assign(x, { intent: copyOf(is.intent), then: copyOf(is.then), aim: is.aim }) }
      if (now) Object.assign(f, { turns: [...after.turns], upcoming: [...after.upcoming] })
      return
    }
    case 'rests': { const b = f.bench.find((x) => x.id === e.id); if (b) Object.assign(b, { hp: e.hp, sp: e.sp }); return }
    case 'rammed': if (f.gate) f.gate.hp = e.hp; return
    case 'guards-gate': if (f.gate) f.gate.guard = e.id; return
    case 'kneel': Object.assign(her!, { hp: 0, focus: 0, guard: false, might: 0, ward: 0, haste: 0, dares: 0, is: {}, dared: null, offer: null, signed: null, cushion: 0, extra: 0 }); return
    case 'stand': case 'heal': her!.hp = e.hp; return
    case 'shift': unit![e.stat] = e.rounds; return
    case 'trouble': unit!.is[e.is] = e.rounds; return
    case 'cleared': { const is = heroineIn(after, id)!; Object.assign(her!, { is: copyOf(is.is), soaked: is.soaked, might: Math.max(her!.might, is.might), ward: Math.max(her!.ward, is.ward), haste: Math.max(her!.haste, is.haste) }); return }
    case 'cushioned': her!.cushion = e.cushion; return
    case 'delayed': Object.assign(foe!, { raised: e.rounds, intent: { move: 'hold', rounds: e.rounds - 1 }, planned: null }); return
    case 'ring': her!.ring = 100; return
    case 'focus': her!.focus = e.focus; return
    case 'again': her!.extra = e.left; return
    case 'moves': case 'sends': if (now) Object.assign(f, { turns: [...after.turns], upcoming: [...after.upcoming] }); return
    case 'dared': her!.dared = { by: e.by, rounds: e.rounds }; return
    case 'answered': her!.dared = null; return
    case 'offered': her!.offer = e.by; return
    case 'signed': Object.assign(her!, { offer: null, signed: e.by }); return
    case 'collects': her!.signed = null; return
    case 'clause': foe!.locked.push({ kind: e.weak, by: e.by }); return
    case 'struck': foe!.locked = foe!.locked.filter((c) => !e.weak.includes(c.kind)); return
    case 'taken': Object.assign(her!, { away: { by: e.by, why: e.why }, guard: false, dared: null, offer: null }); return
    case 'freed': her!.away = null; return
    case 'objected': Object.assign(foe!, { raised: 0, aim: null, intent: null }); return
    case 'lunch': f.lunch--; for (const x of f.foes) if (e.foes.includes(x.id)) x.eating = 1; return
    case 'traded': case 'untraded': for (const who of e.ids) {
      const is = heroineIn(after, who) ?? after.bench.find((b) => b.id === who)!, mine = heroineIn(f, who) ?? f.bench.find((b) => b.id === who)!
      Object.assign(mine, { skills: [...is.skills], own: copyOf(is.own) })
      if (is.swappedBy) mine.swappedBy = is.swappedBy; else delete mine.swappedBy
    } return
    case 'song': f.song = e.song && { id: e.song, by: e.by, rounds: 2 }; if (now) f.upcoming = [...after.upcoming]; return
    case 'hides': foe!.hidden = true; return
    case 'spotted': foe!.hidden = false; return
    case 'changes': if (foe!.boss) foe!.boss = { ...foe!.boss, phase: 2 }; return
    case 'shown': for (const k of e.weak) { if (!foe!.weak.includes(k)) foe!.weak.push(k); if (!foe!.known.includes(k)) foe!.known.push(k) } return
    case 'dares':
      her!.dares = e.rounds
      for (const x of f.foes) if (e.foes.includes(x.id)) { const is = foeIn(after, x.id)!; Object.assign(x, { intent: copyOf(is.intent), then: copyOf(is.then), aim: is.aim }) }
      return
    case 'chase': f.quarry = { who: e.id, hits: 0 }; return
    case 'soaked': for (const u of e.ids) { const x = unitIn(f, u); if (x) x.soaked = true } return
    case 'guest': f.guest = e.rounds; return
    case 'over': f.over = e.won ? 'won' : 'lost'; return
    // Nothing on the screen's copy changes: these are only for telling.
    case 'covers': case 'kept': case 'miss': case 'decoyed': case 'follows': case 'shrugs': case 'found':
  }
}
