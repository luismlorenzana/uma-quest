// The definition page's battle sketch: the smallest version of docs/rpg/definition.md that still asks its questions.
// Pure and seeded: (state, command) → a new state with the events the screen plays. It is a sketch to react to and to
// test numbers with (sim.mjs); the real rules are packages/domain/src/battle, written fresh with replay tests.
// A plain script, so the page works from a file and Node can load it: it leaves `Sketch` on globalThis.
(() => {
  const ARMS = ['sword', 'axe', 'lance', 'bow', 'fist']
  const ARTS = ['fire', 'ice', 'lightning', 'light', 'dark']
  const BOOST = [1, 1.9, 2.8, 3.7]
  const FOCUS_MAX = 5, SPEND_MAX = 3
  const RULES = { weak: 1.3, broken: 2, might: 1.25, soft: 1.25, guard: 0.5 }

  // A skill is a shape. `kind` 'arm' or 'art' takes her own kind, so the same skill Breaks different foes on two women.
  const SKILLS = {
    haymaker: { name: 'Haymaker', way: 'warrior', kind: 'arm', power: 1.9, sp: 8, to: 'foe', text: 'One heavy blow' },
    strip: { name: 'Strip the Plate', way: 'warrior', kind: 'arm', power: 1.2, sp: 9, to: 'foe', soft: 3, text: 'A blow, and she takes more for 3 rounds' },
    comeatme: { name: 'Come At Me', way: 'warrior', sp: 6, to: 'self', taunt: 2, text: 'Foes aim at her for 2 rounds; she braces' },
    twincut: { name: 'Twin Cut', way: 'spellblade', kind: 'both', power: 0.95, sp: 9, to: 'foe', text: 'One hit of each of her kinds' },
    cutin: { name: 'Cut In', way: 'spellblade', kind: 'arm', power: 1.1, sp: 7, to: 'foe', delay: true, text: 'A hit; a foe yet to act goes last' },
    crossing: { name: 'Crossing', way: 'spellblade', kind: 'art', power: 0.8, sp: 12, to: 'foes', text: 'Her art on every foe' },
    bolt: { name: 'Bolt', way: 'mage', kind: 'art', power: 1.9, sp: 8, to: 'foe', text: 'One strong spell' },
    wave: { name: 'Wave', way: 'mage', kind: 'art', power: 1.05, sp: 13, to: 'foes', text: 'Her art on every foe' },
    read: { name: 'Read Her Like a Book', way: 'mage', sp: 4, to: 'foe', read: true, text: 'Shows her weaknesses and strikes out one clause' },
    familiar: { name: 'Familiar', way: 'summoner', kind: 'art', power: 0.62, hits: 3, sp: 11, to: 'foe', text: 'Three small bites' },
    parade: { name: 'Parade', way: 'summoner', sp: 10, to: 'party', might: 3, text: 'Everyone hits harder for 3 rounds' },
    guest: { name: 'Call a Friend', way: 'summoner', sp: 12, to: 'foe', guest: 3, text: 'A guest from town: hits at each round’s end' },
    mend: { name: 'Mend', way: 'healer', sp: 8, to: 'ally', heal: 0.42, text: 'Heals one' },
    drinks: { name: 'Round of Drinks', way: 'healer', sp: 14, to: 'party', heal: 0.24, text: 'Heals everyone' },
    pep: { name: 'Pep Talk', way: 'healer', sp: 6, to: 'ally', pep: 1, text: 'Hands a friend 1 Focus, and 1 more for each you add' },
  }
  const CROWNED = { name: 'Crowned Strike', focus: 3, power: 9, shields: 3 }

  const HERO = {
    warrior: { id: 'warrior', name: 'The Warrior', way: 'Warrior', arm: 'axe', art: 'fire', hp: 460, sp: 46, atk: 96, mag: 60, def: 62, res: 44, spd: 40, skills: ['haymaker', 'strip', 'comeatme'] },
    spellblade: { id: 'spellblade', name: 'The Spellblade', way: 'Spellblade', arm: 'sword', art: 'lightning', hp: 360, sp: 60, atk: 84, mag: 84, def: 44, res: 46, spd: 62, skills: ['twincut', 'cutin', 'crossing'] },
    mage: { id: 'mage', name: 'The Mage', way: 'Mage', arm: 'fist', art: 'ice', hp: 300, sp: 84, atk: 62, mag: 102, def: 34, res: 60, spd: 48, skills: ['bolt', 'wave', 'read'] },
    summoner: { id: 'summoner', name: 'The Summoner', way: 'Summoner', arm: 'bow', art: 'dark', hp: 330, sp: 74, atk: 78, mag: 86, def: 40, res: 52, spd: 54, skills: ['familiar', 'parade', 'guest'] },
    healer: { id: 'healer', name: 'The Healer', way: 'Healer', arm: 'lance', art: 'light', hp: 380, sp: 80, atk: 74, mag: 80, def: 48, res: 58, spd: 45, skills: ['mend', 'drinks', 'pep'] },
  }
  const PARTY = ['warrior', 'spellblade', 'mage', 'summoner', 'healer'].map(k => HERO[k])

  // The kind each Way reaches for first. The first fight's foe is weak to the other one, whoever you start with.
  const LEAD = { warrior: 'arm', spellblade: 'arm', mage: 'art', summoner: 'art', healer: 'art' }

  const FIGHTS = {
    // Sized to the one Heroine in it: `toughness` counts her own weak hits, and her blows take a share of that Heroine's HP.
    first: { name: 'Her Own Street', solo: true, toughness: 13, foes: [
      { id: 'bruiser', name: 'Horde Bruiser', look: 'bruiser', hp: 0, shield: 4, weak: [], atk: 0, mag: 0, def: 40, res: 40, spd: 20, trough: true },
    ] },
    road: { name: 'A road fight', foes: [
      { id: 'a', name: 'Toll Hand', look: 'orc', hp: 330, shield: 2, weak: ['sword', 'ice'], atk: 74, mag: 40, def: 34, res: 26, spd: 44 },
      { id: 'b', name: 'Toll Hand', look: 'orc', hp: 330, shield: 2, weak: ['bow', 'fire'], atk: 74, mag: 40, def: 34, res: 26, spd: 42 },
      { id: 'c', name: 'Junior Clerk', look: 'clerk', hp: 260, shield: 2, weak: ['fist', 'light', 'lance'], atk: 40, mag: 72, def: 24, res: 38, spd: 56 },
    ] },
    eight: { name: 'Eight at once', foes: ['sword', 'axe', 'bow', 'fist', 'ice', 'fire', 'light', 'dark'].map((k, i) => (
      { id: `h${i}`, name: 'Toll Hand', look: 'orc', hp: 210, shield: 1, weak: [k, ['ice', 'fire', 'lightning', 'light'][i % 4]].filter((x, j, a) => a.indexOf(x) === j), atk: 50, mag: 40, def: 28, res: 24, spd: 38 + i * 3 })) },
    boss: { name: 'The Bridge and the Small Print', boss: true, foes: [
      { id: 'champion', name: 'Horde Champion', look: 'champion', hp: 7400, shield: 6, weak: ['sword', 'bow', 'ice', 'dark'], atk: 104, mag: 40, def: 52, res: 34, spd: 46, clauses: 2, dares: true, hammer: true },
      { id: 'clerk', name: 'Covenant Clerk', look: 'clerk', hp: 2900, shield: 4, weak: ['fist', 'lightning', 'light'], atk: 40, mag: 78, def: 30, res: 48, spd: 57, drafts: true },
    ] },
  }

  const next = s => { s.rng = (s.rng + 0x6d2b79f5) | 0; let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const pick = (s, list) => list[Math.floor(next(s) * list.length)]
  const up = u => u.hp > 0
  const unit = (s, id) => s.heroes.find(h => h.id === id) ?? s.foes.find(f => f.id === id)

  function start({ fight = 'boss', seed = 1, trueLove = 'warrior', hero = 'warrior', again = false } = {}) {
    const def = FIGHTS[fight]
    const who = HERO[hero], five = def.solo ? [{ ...who, skills: who.skills.slice(0, 1) }] : PARTY
    const s = {
      fight, rng: seed | 0, round: 0, turn: 0, order: [], nextOrder: null, over: null, offer: null, events: [], guest: null, trueLove: def.solo ? null : trueLove, crownedUsed: false, signed: 0,
      // Focus comes from the Crown. In the first fight you aren't there until round two, unless this is another try.
      crown: !def.solo || again,
      heroes: five.map(h => ({ ...h, side: 'hero', maxHp: h.hp, maxSp: h.sp, focus: def.solo && !again ? 0 : 1, spent: false, guard: false, might: 0, taunt: 0, dared: 0, first: true })),
      foes: def.foes.map(f => ({ ...f, side: 'foe', maxHp: f.hp, maxShield: f.shield, known: [], locked: [], broken: 0, back: false, soft: 0, might: 0, hammerIn: 0, intent: null })),
    }
    if (def.solo) {
      const h = s.heroes[0], f = s.foes[0], other = LEAD[hero] === 'arm' ? 'art' : 'arm'
      f.weak = [h[other]]
      f.hp = f.maxHp = Math.round(def.toughness * (other === 'art' ? h.mag * (100 / (100 + f.res)) : h.atk * (100 / (100 + f.def))))
    }
    const c = s.foes.find(f => f.clauses)
    if (c) c.locked = c.weak.slice(0, c.clauses)
    beginRound(s)
    return advance(s)
  }

  const roll = s => [...s.heroes, ...s.foes].map(u => ({ id: u.id, at: u.spd + next(s) * 14 })).sort((a, b) => b.at - a.at).map(x => x.id)

  function beginRound(s) {
    s.round++
    s.turn = 0
    const rolled = s.nextOrder ?? roll(s)
    const early = rolled.filter(id => { const u = unit(s, id); return u.back || u.guard })
    s.order = [...early, ...rolled.filter(id => !early.includes(id))]
    s.nextOrder = roll(s)
    for (const h of s.heroes) h.guard = false
    for (const f of s.foes) {
      if (f.broken) f.broken--
      if (f.broken === 0 && f.shield === 0) { f.shield = f.maxShield; f.back = true } else f.back = false
      if (up(f) && !f.broken) f.intent = plan(s, f)
      else f.intent = null
    }
    // A recovered foe acts first in the round she comes back.
    const returned = s.foes.filter(f => f.back).map(f => f.id)
    s.order = [...returned, ...s.order.filter(id => !returned.includes(id))]
    s.events.push({ kind: 'round', n: s.round })
    if (!s.crown && s.round === 2) { s.crown = true; for (const h of s.heroes) if (up(h)) { h.focus = 1; h.first = true } s.events.push({ kind: 'arrive' }) }
    const clerk = s.foes.find(f => f.drafts)
    if (clerk && up(clerk) && !clerk.broken && s.round % 3 === 0) s.offer = { from: clerk.id }
  }

  function plan(s, f) {
    const alive = s.heroes.filter(up)
    const loud = alive.find(h => h.taunt)
    const target = (loud ?? pick(s, alive)).id
    if (f.trough) {
      if (f.hammerIn === 1) return { move: 'trough', label: 'The water trough', target, share: 0.9 }
      if (f.hammerIn === 2) return { move: 'pose', label: 'Holding it up. Lands next round' }
      if (s.round % 4 === 2) { f.hammerIn = 3; return { move: 'lift', label: 'Lifting the water trough' } }
      return { move: 'shove', label: 'A shove', target, share: 0.18 }
    }
    if (f.hammer && f.hp < f.maxHp / 2) {
      if (f.hammerIn === 1) return { move: 'hammer', label: 'The Toll Hammer: everyone', all: true }
      if (f.hammerIn === 0 && s.round % 3 === 1) { f.hammerIn = 2; return { move: 'windup', label: 'Lifting the Toll Hammer' } }
    }
    if (f.dares && s.round % 3 === 2 && !s.heroes.some(h => h.dared)) return { move: 'dare', target, label: 'A dare' }
    if (f.drafts) {
      const boss = s.foes.find(x => x.clauses && up(x))
      if (boss && boss.locked.length < boss.clauses) return { move: 'draft', label: 'Drafting a clause' }
      return s.round % 2 ? { move: 'ink', target, label: 'Ink', kind: 'mag', power: 0.95 } : { move: 'fine', label: 'A fine: everyone', all: true, kind: 'mag', power: 0.5 }
    }
    if (f.look === 'clerk') return { move: 'ink', target, label: 'Ink', kind: 'mag', power: 0.9 }
    return { move: 'swing', target, label: 'A swing', kind: 'atk', power: f.dares ? 1.35 : 1 }
  }

  // Runs foes' turns until a Heroine must choose, the fight ends, or an offer waits.
  function advance(s) {
    for (let guard = 0; guard < 400; guard++) {
      if (s.over) return s
      if (s.foes.every(f => !up(f))) { s.over = 'won'; s.events.push({ kind: 'won' }); return s }
      if (s.heroes.every(h => !up(h))) { s.over = 'lost'; s.events.push({ kind: 'lost' }); return s }
      if (s.offer) return s
      if (s.turn >= s.order.length) { endRound(s); if (!s.over) beginRound(s); continue }
      const u = unit(s, s.order[s.turn])
      if (!up(u)) { s.turn++; continue }
      if (u.side === 'hero') {
        if (!u.ready) {
          if (s.crown && !u.first && !u.spent) u.focus = Math.min(FOCUS_MAX, u.focus + 1)
          u.first = false; u.spent = false; u.ready = true
        }
        return s
      }
      if (u.broken) { s.events.push({ kind: 'skip', id: u.id }); s.turn++; continue }
      act(s, u)
      s.turn++
    }
    throw new Error('the sketch never settled')
  }

  function endRound(s) {
    if (s.guest) {
      const target = s.foes.find(f => up(f) && f.broken) ?? s.foes.filter(up).sort((a, b) => a.hp - b.hp)[0]
      if (target) { s.events.push({ kind: 'guest', left: s.guest.left - 1 }); hit(s, { atk: 78, mag: 78, might: 0, id: 'guest' }, target, 'fist', 1, 'atk') }
      if (--s.guest.left === 0) s.guest = null
    }
    for (const u of [...s.heroes, ...s.foes]) for (const k of ['might', 'taunt', 'dared', 'soft']) if (u[k]) u[k]--
    for (const f of s.foes) f.doubled = false
    for (const f of s.foes) if (f.hammerIn) f.hammerIn--
  }

  function act(s, f) {
    const i = f.intent
    if (!i) return
    s.events.push({ kind: 'move', id: f.id, move: i.move, label: i.label, target: i.target })
    if (i.move === 'windup' || i.move === 'lift' || i.move === 'pose') return
    if (i.move === 'draft') { const lock = f && s.foes.find(x => x.clauses); const free = lock.weak.filter(k => !lock.locked.includes(k)); const k = pick(s, free); lock.locked.push(k); s.events.push({ kind: 'clause', id: lock.id, what: k }); return }
    if (i.move === 'dare') {
      const h = unit(s, i.target)
      if (up(h)) { h.dared = 2; h.focus = Math.min(FOCUS_MAX, h.focus + 1); s.events.push({ kind: 'dare', id: h.id }) }
      return
    }
    const targets = i.all ? s.heroes.filter(up) : [up(unit(s, i.target)) ? unit(s, i.target) : pick(s, s.heroes.filter(up))].filter(Boolean)
    const power = i.move === 'hammer' ? 1.7 : i.power
    for (const h of targets) {
      const mag = i.kind === 'mag'
      const raw = i.share ? h.maxHp * i.share : (mag ? f.mag : f.atk) * power * 2.1 * (100 / (100 + (mag ? h.res : h.def)))
      const amount = Math.round(raw * (0.95 + next(s) * 0.1) * (f.might ? RULES.might : 1) * (f.doubled ? 2 : 1) * (h.guard ? RULES.guard : 1) * (h.taunt ? 0.7 : 1))
      h.hp = Math.max(0, h.hp - amount)
      s.events.push({ kind: 'hurt', id: h.id, amount, by: f.id })
      if (h.hp === 0) { h.focus = 0; h.dared = 0; h.taunt = 0; h.ready = false; h.first = false; s.events.push({ kind: 'kneel', id: h.id }) }
    }
  }

  function hit(s, from, foe, kind, power, stat) {
    if (!up(foe)) return
    const weak = kind === 'crown' || (foe.weak.includes(kind) && !foe.locked.includes(kind))
    if (kind !== 'crown' && foe.weak.includes(kind) && !foe.known.includes(kind)) foe.known.push(kind)
    const guard = stat === 'mag' ? foe.res : foe.def
    const amount = Math.round(from[stat] * power * (100 / (100 + guard)) * (0.95 + next(s) * 0.1)
      * (weak ? RULES.weak : 1) * (foe.broken ? RULES.broken : 1) * (from.might ? RULES.might : 1) * (foe.soft ? RULES.soft : 1))
    foe.hp = Math.max(0, foe.hp - amount)
    s.events.push({ kind: 'hit', id: foe.id, by: from.id, amount, weak, with: kind, broken: !!foe.broken })
    if (weak && foe.shield > 0) {
      foe.shield = Math.max(0, foe.shield - (kind === 'crown' ? CROWNED.shields : 1))
      if (foe.shield === 0 && up(foe)) {
        // The rest of this round and all of the next.
        foe.broken = 2; foe.intent = null; foe.hammerIn = 0
        if (foe.drafts) for (const f of s.foes) if (f.clauses && f.locked.length) { f.locked = []; s.events.push({ kind: 'struck', id: f.id }) }
        s.events.push({ kind: 'break', id: foe.id, by: from.id })
      }
    }
    if (foe.hp === 0) {
      s.events.push({ kind: 'beaten', id: foe.id })
      if (foe.drafts) for (const f of s.foes) f.locked = []
    }
  }

  /** The Heroine whose turn it is, or null. */
  const actor = s => (s.over || s.offer ? null : unit(s, s.order[s.turn]))

  /** What she may aim at: a dare keeps her on the one who dared her, while that one stands unbroken. */
  function targets(s, skill) {
    const h = actor(s)
    if (!h) return []
    const to = skill?.to ?? 'foe'
    if (to === 'ally') return s.heroes.filter(up).map(x => x.id)
    if (to !== 'foe') return []
    const darer = h.dared && s.foes.find(f => f.dares && up(f) && !f.broken)
    return (darer ? [darer] : s.foes.filter(up)).map(f => f.id)
  }

  function step(state, command) {
    const s = structuredClone(state)
    s.events = []
    if (s.over) return state
    if (s.offer) {
      if (command.do !== 'sign' && command.do !== 'refuse') return state
      if (command.do === 'sign') {
        s.signed++
        for (const h of s.heroes) if (up(h)) h.focus = Math.min(FOCUS_MAX, h.focus + 2)
        const c = s.foes.find(f => up(f) && f.id !== s.offer.from) ?? s.foes.find(up)
        c.doubled = true
        s.events.push({ kind: 'signed' })
      } else {
        const lover = s.heroes.find(h => h.id === s.trueLove && up(h))
        if (lover) lover.focus = Math.min(FOCUS_MAX, lover.focus + 1)
        s.events.push({ kind: 'refused', id: lover?.id })
      }
      s.offer = null
      return advance(s)
    }
    const h = actor(s)
    if (!h) return state
    const spend = Math.min(command.focus ?? 0, SPEND_MAX, h.focus)
    const foe = command.target ? unit(s, command.target) : null
    s.events.push({ kind: 'act', id: h.id, do: command.do, skill: command.skill, focus: spend })
    if (command.do === 'guard') { h.guard = true }
    else if (command.do === 'attack') {
      if (!foe || !targets(s).includes(foe.id)) return state
      const kind = command.kind === h.art ? h.art : h.arm
      for (let i = 0; i <= spend; i++) hit(s, h, foe, kind, 1, kind === h.art ? 'mag' : 'atk')
    } else if (command.do === 'crowned') {
      if (s.crownedUsed || s.trueLove !== h.id || h.focus < CROWNED.focus || !foe || !up(foe)) return state
      s.crownedUsed = true
      s.events.push({ kind: 'crowned', id: h.id })
      hit(s, { ...h, atk: Math.max(h.atk, h.mag) }, foe, 'crown', CROWNED.power, 'atk')
      h.focus -= CROWNED.focus; h.spent = true
    } else if (command.do === 'skill') {
      const k = SKILLS[command.skill]
      if (!k || !h.skills.includes(command.skill) || h.sp < k.sp) return state
      const b = BOOST[spend]
      const aim = k.to === 'foes' ? s.foes.filter(up) : k.to === 'party' ? s.heroes.filter(up) : k.to === 'self' ? [h] : [foe]
      if (aim.some(x => !x) || (k.to === 'foe' && !targets(s, k).includes(foe.id)) || (k.to === 'ally' && !up(foe))) return state
      h.sp -= k.sp
      if (k.power) for (const x of aim) for (let i = 0; i < (k.hits ?? 1); i++) for (const kind of k.kind === 'both' ? [h.arm, h.art] : [h[k.kind]]) hit(s, h, x, kind, k.power * b, kind === h.art ? 'mag' : 'atk')
      if (k.soft) aim[0].soft = k.soft + spend
      if (k.taunt) h.taunt = k.taunt + spend
      if (k.might) for (const x of aim) x.might = k.might + spend
      if (k.guest) s.guest = { left: k.guest + spend }
      if (k.read) { const f = aim[0]; f.known = [...f.weak]; const locked = f.locked.pop(); s.events.push({ kind: 'read', id: f.id }); if (locked) s.events.push({ kind: 'struck', id: f.id, what: locked }) }
      if (k.pep) for (const x of aim) { x.focus = Math.min(FOCUS_MAX, x.focus + 1 + spend); s.events.push({ kind: 'pep', id: x.id, n: 1 + spend }) }
      if (k.heal) for (const x of aim) { const n = Math.min(x.maxHp - x.hp, Math.round(x.maxHp * k.heal * (1 + 0.35 * spend))); x.hp += n; s.events.push({ kind: 'heal', id: x.id, amount: n }) }
      if (k.delay && up(foe) && s.order.indexOf(foe.id) > s.turn) { s.order = [...s.order.filter(id => id !== foe.id), foe.id]; s.events.push({ kind: 'delay', id: foe.id }) }
    } else return state
    if (spend && command.do !== 'crowned') { h.focus -= spend; h.spent = true }
    h.ready = false
    s.turn++
    return advance(s)
  }

  globalThis.Sketch = { LEAD, ARMS, ARTS, BOOST, SKILLS, CROWNED, HERO, PARTY, FIGHTS, FOCUS_MAX, SPEND_MAX, start, step, actor, targets, unit, up }
})()
