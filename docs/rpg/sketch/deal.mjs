// Can 200 Heroines differ without 200 hand-made kits? Deals the sheet of docs/rpg/definition.md ("Two hundred women") to 40
// invented parties of five and counts what repeats. The real sheet starts from who she is; this only proves there's room.
//   node docs/rpg/sketch/deal.mjs
const WAYS = 5, KINDS = 5, GIFTS = 25, MANNERS = 6
let seed = 41
const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor((seed / 0x7fffffff) * n) % n }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1);[a[i], a[j]] = [a[j], a[i]] } return a }
const range = n => Array.from({ length: n }, (_, i) => i)
const women = [], used = new Map()
for (let party = 0; party < 40; party++) {
  let best = null
  for (let attempt = 0; attempt < 400; attempt++) {
    const arms = shuffle(range(5)), arts = shuffle(range(5)), family = shuffle(range(5))
    // Who she is decides her Way, so parties are uneven on purpose: some double up, and some lack a Way.
    const ways = range(5).map(() => rnd(WAYS))
    const five = range(5).map(i => ({ party, way: ways[i], arm: arms[i], art: arts[i], gift: family[i] * 5 + rnd(5), manner: rnd(MANNERS) }))
    const cost = five.reduce((n, w) => n + 10 * (used.get(`k${w.way}${w.arm}${w.art}`) ?? 0) ** 2 + 6 * (used.get(`g${w.way}-${w.gift}`) ?? 0) ** 2 + (used.get(`G${w.gift}`) ?? 0) + 500 * (used.get(`x${w.way}${w.arm}${w.art}-${w.gift}`) ?? 0), 0)
    if (!best || cost < best.cost) best = { cost, five }
  }
  for (const w of best.five) { women.push(w); for (const k of [`k${w.way}${w.arm}${w.art}`, `g${w.way}-${w.gift}`, `G${w.gift}`, `x${w.way}${w.arm}${w.art}-${w.gift}`]) used.set(k, (used.get(k) ?? 0) + 1) }
}
const most = f => { const m = new Map(); for (const w of women) m.set(f(w), (m.get(f(w)) ?? 0) + 1); return Math.max(...m.values()) }
const parties = range(40).map(p => women.filter(w => w.party === p))
const lack = parties.filter(five => new Set(five.map(w => w.way)).size < 5).length
console.log('Heroines', women.length, '· parties', parties.length)
console.log('share a Way and both kinds, at most', most(w => `${w.way}${w.arm}${w.art}`))
console.log('share a Way and a Gift, at most', most(w => `${w.way}-${w.gift}`))
console.log('share Way, kinds and Gift, at most', most(w => `${w.way}${w.arm}${w.art}-${w.gift}`))
console.log('a Gift is held by at most', most(w => w.gift), 'and used by', new Set(women.map(w => w.gift)).size, 'of', GIFTS)
console.log('parties missing a Way', lack, 'of 40')
// Five sashes, one a woman, none her own Way: which parties can still wear all five, and reach every Way?
const perms = (a => { const out = []; const go = (l, r) => { if (!r.length) out.push(l); r.forEach((x, i) => go([...l, x], r.filter((_, j) => j !== i))) }; go([], a); return out })(range(5))
const deals = parties.map(five => perms.filter(p => p.every((s, i) => s !== five[i].way)).length)
console.log('ways to deal the five sashes: one of each Way', perms.filter(p => p.every((s, i) => s !== i)).length, '· these parties', Math.min(...deals), 'to', Math.max(...deals))
