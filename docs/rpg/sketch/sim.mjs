// How the sketch's numbers are checked: four ways of playing the same fights, over many seeds.
//   node docs/rpg/sketch/sim.mjs
import './rules.js'
const { start, step, actor, targets, unit, up, SKILLS, LEAD } = globalThis.Sketch

const openWeak = f => f.weak.filter(k => !f.locked.includes(k))
const lowest = s => s.heroes.filter(up).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]

/** Heals when someone's low: every player who reads the screen does this much. */
function healer(s, h) {
  const low = lowest(s), hurt = s.heroes.filter(x => up(x) && x.hp < x.maxHp * 0.6).length
  if (hurt >= 3 && h.sp >= 14) return { do: 'skill', skill: 'drinks', focus: Math.min(h.focus, 1) }
  if (low.hp < low.maxHp * 0.5 && h.sp >= 8) return { do: 'skill', skill: 'mend', target: low.id, focus: 0 }
  return null
}
const aimAt = (s, h) => { const ids = targets(s); const foes = ids.map(id => unit(s, id)); return foes.find(f => f.broken) ?? foes.find(f => openWeak(f).includes(h.arm) || openWeak(f).includes(h.art)) ?? foes.sort((a, b) => a.hp - b.hp)[0] }
const kindFor = (f, h) => (openWeak(f).includes(h.arm) ? h.arm : openWeak(f).includes(h.art) ? h.art : h.arm)
const big = { warrior: 'haymaker', spellblade: 'twincut', mage: 'bolt', summoner: 'familiar', healer: null }

const PLAYS = {
  // Attack, every turn, at whoever is first.
  masher: (s, h) => ({ do: 'attack', target: targets(s)[0], focus: 0 }),
  // Heals, uses skills, spends every Focus as it comes.
  spender: (s, h) => (h.id === 'healer' && healer(s, h)) || use(s, h, aimAt(s, h), Math.min(3, h.focus)),
  // Breaks with weak hits, holds Focus, and empties it into the Broken.
  saver: (s, h) => {
    if (h.id === 'healer') { const c = healer(s, h); if (c) return c }
    const f = aimAt(s, h)
    if (f.broken) {
      if (s.trueLove === h.id && !s.crownedUsed && h.focus >= 3 && f.hp > 900) return { do: 'crowned', target: f.id }
      if (h.id === 'healer' && h.sp >= 6) { const w = s.heroes.find(x => x.id === 'mage' && up(x) && x.focus < 4); if (w) return { do: 'skill', skill: 'pep', target: w.id, focus: Math.min(2, h.focus) } }
      return use(s, h, f, Math.min(3, h.focus))
    }
    const kind = kindFor(f, h)
    const canBreak = openWeak(f).includes(kind) && f.shield <= 1 + Math.min(3, h.focus)
    return { do: 'attack', target: f.id, kind, focus: canBreak ? Math.max(0, f.shield - 1) : 0 }
  },
}
// The first fight, played by people who've never seen the game.
const lead = h => h[LEAD[h.id]], other = h => (lead(h) === h.arm ? h.art : h.arm)
const hitWith = (s, kind, focus = 0) => ({ do: 'attack', target: s.foes[0].id, kind, focus })
const found = s => s.foes[0].known[0]
const noise = (s, seed) => ((s.round * 7919 + seed * 104729 + s.heroes[0].hp) % 997) / 997
const FIRST = {
  'one button': (s, h) => hitWith(s, lead(h)),
  'finds it, never spends': (s, h) => hitWith(s, found(s) ?? (s.round === 1 ? lead(h) : other(h))),
  'finds it, spends at once': (s, h) => hitWith(s, found(s) ?? (s.round === 1 ? lead(h) : other(h)), Math.min(3, h.focus)),
  'saves for the Break': (s, h) => {
    const f = s.foes[0], kind = found(s) ?? (s.round === 1 ? lead(h) : other(h))
    if (f.broken) return hitWith(s, kind, Math.min(3, h.focus))
    const need = f.shield - 1, now = f.intent?.move === 'trough'
    return hitWith(s, kind, now && need <= Math.min(3, h.focus) ? need : 0)
  },
  'taps anything': (s, h, seed) => { const n = noise(s, seed), f = Math.floor(n * 10 % 4); return hitWith(s, n < 0.5 ? h.arm : h.art, Math.min(f, h.focus)) },
}

/** Her big skill, or a hit when she can't pay for it. */
function use(s, h, f, focus) {
  const id = big[h.id], k = id && SKILLS[id]
  if (k && h.sp >= k.sp) return { do: 'skill', skill: id, target: f.id, focus }
  return { do: 'attack', target: f.id, kind: kindFor(f, h), focus }
}

function play(fight, name, seed, { sign = false, trueLove = 'warrior', hero, again } = {}) {
  let s = start({ fight, seed, trueLove, hero, again }), turns = 0
  while (!s.over && turns < 400) {
    const c = s.offer ? { do: sign === true || (sign === 'well' && s.foes.some(f => f.clauses && f.broken)) ? 'sign' : 'refuse' } : (FIRST[name] ?? PLAYS[name])(s, actor(s), seed)
    const n = step(s, c)
    if (n === s) throw new Error(`refused: ${JSON.stringify(c)}`)
    s = n; turns++
  }
  return { won: s.over === 'won', rounds: s.round, turns, standing: s.heroes.filter(up).length, hp: s.heroes.reduce((n, h) => n + h.hp / h.maxHp, 0) / s.heroes.length }
}
const mean = (list, f) => (list.reduce((n, x) => n + f(x), 0) / list.length)
const row = (label, runs) => { const w = runs.filter(r => r.won); console.log(label.padEnd(34), `won ${Math.round(100 * w.length / runs.length)}%`.padEnd(10), w.length ? `rounds ${mean(w, r => r.rounds).toFixed(1)}  her turns ${mean(w, r => r.turns).toFixed(0)}  standing ${mean(w, r => r.standing).toFixed(1)}  HP left ${Math.round(100 * mean(w, r => r.hp))}%` : '') }
const N = 500, seeds = Array.from({ length: N }, (_, i) => i + 1)
for (const fight of ['road', 'eight', 'boss']) for (const name of Object.keys(PLAYS)) row(`${fight} · ${name}`, seeds.map(x => play(fight, name, x)))
row('boss · saver, always signs', seeds.map(x => play('boss', 'saver', x, { sign: true })))
row('boss · saver, signs when safe', seeds.map(x => play('boss', 'saver', x, { sign: 'well' })))
row('boss · spender, always signs', seeds.map(x => play('boss', 'spender', x, { sign: true })))
row('boss · saver, no Crowned Strike', seeds.map(x => play('boss', 'saver', x, { trueLove: null })))
console.log('\nThe first fight, each Heroine')
for (const name of Object.keys(FIRST)) row(name, seeds.flatMap((x, i) => play('first', name, x, { hero: Object.keys(LEAD)[i % 5] })))
for (const hero of Object.keys(LEAD)) row(`saves · ${hero}`, seeds.slice(0, 100).map(x => play('first', 'saves for the Break', x, { hero })))
row('second try, spends at once', seeds.map((x, i) => play('first', 'finds it, spends at once', x, { hero: Object.keys(LEAD)[i % 5], again: true })))
const a = play('boss', 'saver', 7), b = play('boss', 'saver', 7)
console.log('same seed, same fight:', JSON.stringify(a) === JSON.stringify(b))
