// The design spec's figures (Q17, D26): inline SVG drawn from the spec's own numbers, for pages.mjs. Each figure is a
// function returning one <svg>; colours are the page's CSS variables, so light and dark both work.

const REGIONS = [
  { id: 'warrior', name: 'Warrior', c: 'var(--danger)', w: 'var(--danger-wash)', kinds: ['greatsword', 'axe'] },
  { id: 'spellblade', name: 'Spellblade', c: 'var(--violet)', w: 'var(--violet-wash)', kinds: ['katana', 'lightning'] },
  { id: 'mage', name: 'Mage', c: 'var(--info)', w: 'var(--info-wash)', kinds: ['fire', 'ice'] },
  { id: 'summoner', name: 'Summoner', c: 'var(--accent)', w: 'var(--accent-wash)', kinds: ['bow', 'dark'] },
  { id: 'healer', name: 'Healer', c: 'var(--success)', w: 'var(--success-wash)', kinds: ['lance', 'light'] },
]
const BIOMES = [
  ['forest', 'cavern', 'highlands', 'desert', 'volcano'],
  ['meadow', 'coast', 'ruins', 'snowfield', 'sky'],
  ['ruins', 'forest', 'snowfield', 'cavern', 'ruins'],
  ['marsh', 'meadow', 'cavern', 'highlands', 'desert'],
  ['coast', 'marsh', 'forest', 'meadow', 'snowfield'],
]
/** SP7: region r's easier dungeon in band b (its harder one is five more). */
export const easier = (r, b) => 10 * (b - 1) + (((r - (b - 1)) % 5) + 5) % 5 + 1
const need = (l) => 120 + 16 * l
const cum = (l) => { let s = 0; for (let i = 1; i < l; i++) s += need(i); return s }

const svg = (w, h, body, cls = '') => `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"${cls ? ` class="${cls}"` : ''} role="img">
<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--ink-faint)"/></marker></defs>
${body}</svg>`
const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const t = (x, y, s, o = {}) => `<text x="${x}" y="${y}"${o.a ? ` text-anchor="${o.a}"` : ''}${o.cls ? ` class="${o.cls}"` : ''}${o.fill ? ` style="fill:${o.fill}"` : ''}${o.size ? ` font-size="${o.size}"` : ''}${o.w ? ` font-weight="${o.w}"` : ''}>${esc(s)}</text>`
const box = (x, y, w, h, fill = 'var(--raised)', stroke = 'var(--hairline-strong)', r = 8) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" style="fill:${fill};stroke:${stroke}"/>`
const line = (x1, y1, x2, y2, cls = 'grid', extra = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"${extra}/>`
const arrow = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" style="stroke:var(--ink-faint);stroke-width:1.5;fill:none" marker-end="url(#arr)"/>`
const fmt = (n) => n.toLocaleString('en-US')

function sector(cx, cy, r1, r2, a1, a2) {
  const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)].map((v) => v.toFixed(1)).join(' ')
  return `M${p(r1, a1)}A${r1} ${r1} 0 0 1 ${p(r1, a2)}L${p(r2, a2)}A${r2} ${r2} 0 0 0 ${p(r2, a1)}Z`
}

function worldMap() {
  const cx = 340, cy = 344, hub = 46, ring = 50
  let s = ''
  REGIONS.forEach((reg, r) => {
    const a1 = (-90 - 36 + r * 72) * Math.PI / 180, a2 = a1 + 72 * Math.PI / 180, mid = (a1 + a2) / 2
    for (let b = 1; b <= 5; b++) {
      const r1 = hub + (b - 1) * ring, r2 = r1 + ring
      const hand = b === 5
      s += `<path d="${sector(cx, cy, r1, r2, a1, a2)}" style="fill:${reg.w};stroke:var(--panel);stroke-width:2"/>`
      const rm = (r1 + r2) / 2, x = cx + rm * Math.cos(mid), y = cy + rm * Math.sin(mid)
      const lo = easier(r, b)
      s += t(x, y - 2, BIOMES[r][b - 1], { a: 'middle', size: b === 1 ? 9 : 10, w: 600 })
      s += t(x, y + 10, `${lo} · ${lo + 5}${hand ? '★' : ''}`, { a: 'middle', cls: 'faint' })
    }
    const lx = cx + (hub + 5 * ring + 30) * Math.cos(mid), ly = cy + (hub + 5 * ring + 30) * Math.sin(mid)
    s += t(lx, ly + 4, reg.name, { a: 'middle', fill: reg.c, w: 700, size: 13 })
  })
  s += `<circle cx="${cx}" cy="${cy}" r="${hub}" style="fill:var(--panel);stroke:var(--hairline-strong)"/>`
  s += t(cx, cy - 2, 'The Hub', { a: 'middle', w: 700 }) + t(cx, cy + 12, 'lodge · register', { a: 'middle', cls: 'faint' })
  const lx = 680
  s += t(lx, 60, 'Each ring is a band, inner to outer', { cls: 'title' })
  s += t(lx, 80, 'Band 1 Lv 1–10 next to the Hub; band 5 Lv 41–50 at the rim', { cls: 'soft' })
  s += t(lx, 98, 'In each zone: its biome, its two dungeons’ levels', { cls: 'soft' })
  s += t(lx, 116, '★ the harder one is made by hand (SP9)', { cls: 'soft' })
  s += t(lx, 156, 'Weapon kinds by region (SP8)', { cls: 'title' })
  REGIONS.forEach((reg, i) => {
    const y = 180 + i * 26
    s += box(lx, y - 13, 14, 14, reg.w, reg.c, 3) + t(lx + 22, y, reg.name, { w: 600 }) + t(lx + 110, y, `a: ${reg.kinds[0]} · b: ${reg.kinds[1]}`, { cls: 'soft' })
  })
  s += t(lx, 330, 'Travel (SP3)', { cls: 'title' })
  s += t(lx, 350, 'Hub ↔ every zone-1 town; a town ↔ its two dungeons;', { cls: 'soft' })
  s += t(lx, 366, 'a town ↔ the next town out in its region.', { cls: 'soft' })
  s += t(lx, 382, 'A reached place, or one linked to it, is one tap away.', { cls: 'soft' })
  return svg(1040, 690, s)
}

function dungeonLevels() {
  const x0 = 120, w = 15.2, y0 = 40, rh = 40
  let s = ''
  for (let b = 0; b <= 5; b++) { const x = x0 + b * 10 * w; s += line(x, y0 - 14, x, y0 + 5 * rh, 'grid') }
  for (let b = 1; b <= 5; b++) s += t(x0 + (b - 0.5) * 10 * w, y0 - 20, `Band ${b} · Lv ${10 * b - 9}–${10 * b}`, { a: 'middle', cls: 'soft' })
  REGIONS.forEach((reg, r) => {
    const y = y0 + r * rh + rh / 2
    s += t(x0 - 12, y + 4, reg.name, { a: 'end', fill: reg.c, w: 700 })
    s += line(x0, y, x0 + 50 * w, y, 'grid')
    for (let b = 1; b <= 5; b++) {
      for (const [k, lv] of [[0, easier(r, b)], [1, easier(r, b) + 5]]) {
        const x = x0 + (lv - 0.5) * w, hand = b === 5 && k === 1
        s += `<circle cx="${x}" cy="${y}" r="${hand ? 8 : 6}" style="fill:${k ? reg.c : reg.w};stroke:${reg.c};stroke-width:${hand ? 3 : 1.5}"/>`
        s += t(x, y - 11, lv, { a: 'middle', cls: 'faint' })
      }
    }
  })
  const ly = y0 + 5 * rh + 26
  s += `<circle cx="${x0 + 6}" cy="${ly - 4}" r="6" style="fill:var(--raised);stroke:var(--ink-soft)"/>` + t(x0 + 18, ly, 'the easier dungeon (a): a mini-boss of its kind’s lower grade', { cls: 'soft' })
  s += `<circle cx="${x0 + 420}" cy="${ly - 4}" r="6" style="fill:var(--ink-soft)"/>` + t(x0 + 432, ly, 'the harder (b); ringed: made by hand', { cls: 'soft' })
  return svg(900, ly + 14, s)
}

function expCurve() {
  const x0 = 70, y0 = 300, w = 15, h = 250, maxNeed = 1000, maxCum = 26000
  let s = ''
  for (let v = 0; v <= maxNeed; v += 200) { const y = y0 - v / maxNeed * h; s += line(x0, y, x0 + 50 * w, y) + t(x0 - 8, y + 4, v, { a: 'end', cls: 'faint' }) }
  for (let v = 0; v <= maxCum; v += 5000) { const y = y0 - v / maxCum * h; s += t(x0 + 50 * w + 8, y + 4, fmt(v), { cls: 'faint' }) }
  for (let b = 0; b < 5; b++) s += `<rect x="${x0 + b * 10 * w}" y="${y0 - h}" width="${10 * w}" height="${h}" style="fill:${b % 2 ? 'var(--sunken)' : 'transparent'};opacity:.5"/>` + t(x0 + (b + 0.5) * 10 * w, y0 + 34, `band ${b + 1}`, { a: 'middle', cls: 'soft' })
  for (let l = 1; l <= 49; l++) { const v = need(l), bh = v / maxNeed * h; s += `<rect x="${x0 + (l - 1) * w + 2}" y="${y0 - bh}" width="${w - 4}" height="${bh}" rx="2" style="fill:var(--info);opacity:.75"/>` }
  let d = ''
  for (let l = 1; l <= 50; l++) d += `${l === 1 ? 'M' : 'L'}${(x0 + (l - 0.5) * w).toFixed(1)} ${(y0 - cum(l) / maxCum * h).toFixed(1)}`
  s += `<path d="${d}" style="fill:none;stroke:var(--accent);stroke-width:3"/>`
  for (const l of [1, 10, 20, 30, 40, 50]) s += t(x0 + (l - 0.5) * w, y0 + 16, l, { a: 'middle', cls: 'faint' })
  s += t(x0, 24, 'EXP to the next level (bars, left) and EXP from Lv 1 (line, right)', { cls: 'title' })
  s += t(x0, 42, '120 + 16L a level; 1,800 to Lv 10, 10,440 to Lv 30, 25,480 to Lv 50. A random fight pays a tenth of its level’s bar.', { cls: 'soft' })
  return svg(900, 350, s)
}

function classLadder() {
  const x0 = 70, y0 = 300, w = 15, h = 240, max = 40000
  let s = ''
  for (let v = 0; v <= max; v += 10000) { const y = y0 - v / max * h; s += line(x0, y, x0 + 50 * w, y) + t(x0 - 8, y + 4, fmt(v), { a: 'end', cls: 'faint' }) }
  const ranks = [[20, 3520, 12, 16], [30, 8640, 21, 22], [40, 15360, 30, 29], [50, 23680, 39, 36]]
  for (const [r, jp] of ranks) { const y = y0 - jp / max * h; s += line(x0, y, x0 + 50 * w, y, 'axis', ' stroke-dasharray="4 4"') + t(x0 + 50 * w + 8, y + 4, `Rank ${r}`, { w: 700, size: 11 }) }
  let d = ''
  for (let l = 1; l <= 50; l++) d += `${l === 1 ? 'M' : 'L'}${(x0 + (l - 0.5) * w).toFixed(1)} ${(y0 - 1.5 * cum(l) / max * h).toFixed(1)}`
  s += `<path d="${d}" style="fill:none;stroke:var(--success);stroke-width:3"/>`
  for (const [, jp, lq, lr] of ranks) {
    const y = y0 - jp / max * h
    s += `<circle cx="${x0 + (lq - 0.5) * w}" cy="${y}" r="6" style="fill:var(--success)"/>` + t(x0 + (lq - 0.5) * w, y - 10, `Lv ${lq}`, { a: 'middle', size: 11, w: 700 })
    s += `<circle cx="${x0 + (lr - 0.5) * w}" cy="${y}" r="6" style="fill:var(--panel);stroke:var(--ink-soft);stroke-width:2"/>`
  }
  for (const l of [1, 10, 20, 30, 40, 50]) s += t(x0 + (l - 0.5) * w, y0 + 16, `Lv ${l}`, { a: 'middle', cls: 'faint' })
  s += t(x0, 24, 'Job Points earned (1.5× EXP) against the JP each Class Rank needs, all into her first class', { cls: 'title' })
  s += `<circle cx="${x0 + 6}" cy="${38}" r="5" style="fill:var(--success)"/>` + t(x0 + 16, 42, 'uma-quest reaches it', { cls: 'soft' })
  s += `<circle cx="${x0 + 170}" cy="${38}" r="5" style="fill:var(--panel);stroke:var(--ink-soft);stroke-width:2"/>` + t(x0 + 180, 42, 'uma-rpg’s Classes v3 on curve (the foes’ yardstick)', { cls: 'soft' })
  s += t(x0 + 50 * w - 4, y0 - 1.5 * cum(50) / max * h - 10, '38,220 JP by Lv 50', { a: 'end', cls: 'soft' })
  return svg(900, 330, s)
}

function rankLadder() {
  const x0 = 40, w = 820, y = 70
  const steps = [[10, 'Opens', 'depths 1–2'], [20, 'Depth 3 + the branch', 'focus +15%, its set, skill 1'], [30, 'Depth 4', 'branch skill 2'], [40, 'Depth 5', 'branch skill 3'], [50, 'Capstone + mastery', 'Tier 3’s']]
  let s = `<rect x="${x0}" y="${y - 6}" width="${w}" height="12" rx="6" style="fill:var(--sunken)"/>`
  s += `<rect x="${x0}" y="${y - 6}" width="${w}" height="12" rx="6" style="fill:url(#lg)"/>`
  s = `<defs><linearGradient id="lg"><stop offset="0" style="stop-color:var(--info)"/><stop offset="1" style="stop-color:var(--violet)"/></linearGradient></defs>` + s
  steps.forEach(([r, a, b], i) => {
    const x = x0 + (r - 10) / 40 * w
    s += `<circle cx="${x}" cy="${y}" r="13" style="fill:var(--panel);stroke:var(--ink);stroke-width:2"/>` + t(x, y + 4, r, { a: 'middle', w: 700, size: 11 })
    const ax = i === 0 ? 'start' : i === steps.length - 1 ? 'end' : 'middle'
    s += t(x, y + 36, a, { a: ax, w: 700 }) + t(x, y + 52, b, { a: ax, cls: 'soft' })
  })
  s += t(x0, 30, 'Class Rank, 10 to 50: each rank costs 120 + 16 × rank JP (23,680 in all); Skill Ranks rise every two Class Ranks', { cls: 'soft' })
  return svg(900, 140, s)
}

function runFloors() {
  const floors = [['1', 'Spring', 'L − 1', 2], ['2', '', 'L − 1', 2], ['3', 'Spring · mini-boss (L)', 'L', 3], ['4', '', 'L', 3], ['5', 'boss (L + 1)', 'L + 1', 1]]
  let s = ''
  floors.forEach(([n, what, lv, ch], i) => {
    const x = 20 + i * 176
    s += box(x, 40, 150, 120, i === 4 ? 'var(--danger-wash)' : i === 2 ? 'var(--accent-wash)' : 'var(--raised)')
    s += t(x + 12, 64, `Floor ${n}`, { cls: 'title' }) + t(x + 12, 86, 'waystone by the entrance', { cls: 'soft' })
    if (what) s += t(x + 12, 104, what, { w: 600, size: 11 })
    s += t(x + 12, 128, `foes at ${lv}`, { cls: 'soft' }) + t(x + 12, 146, `${ch} chest${ch > 1 ? 's' : ''}`, { cls: 'soft' })
    if (i < 4) s += arrow(x + 152, 100, x + 174, 100)
  })
  s += t(20, 24, 'A run in a dungeon at level L (SP31–SP34): about 16 random fights, 11 chests, two Springs', { cls: 'title' })
  return svg(900, 175, s)
}

function economyFlow() {
  let s = ''
  const src = [['Random fights', '8 + 2 × foe level'], ['Mini-boss · boss', '×5 · ×10'], ['Chests (once a party)', '2.5 fights’ gold'], ['First clear', '+10 fights’ gold']]
  src.forEach(([a, b], i) => { const y = 40 + i * 62; s += box(20, y, 200, 48, 'var(--success-wash)') + t(32, y + 21, a, { w: 700 }) + t(32, y + 38, b, { cls: 'soft' }) + arrow(222, y + 24, 348, 150) })
  s += box(350, 115, 150, 70, 'var(--accent-wash)', 'var(--accent)') + t(425, 145, 'The purse', { a: 'middle', cls: 'title' }) + t(425, 164, 'save.gold, one for all', { a: 'middle', cls: 'soft' })
  const sink = [['Armor', '150 × grade, a grade at a time'], ['The smith', '100 × grade + a material'], ['Field items', 'tonic 30 · meal 80 · revive 120']]
  sink.forEach(([a, b], i) => { const y = 55 + i * 70; s += arrow(502, 150, 628, y + 24) + box(630, y, 240, 48, 'var(--info-wash)') + t(642, y + 21, a, { w: 700 }) + t(642, y + 38, b, { cls: 'soft' }) })
  s += box(350, 250, 150, 56, 'var(--violet-wash)', 'var(--violet)') + t(425, 274, 'Materials', { a: 'middle', cls: 'title' }) + t(425, 292, '<kind>.<grade>, counted', { a: 'middle', cls: 'soft' })
  s += arrow(222, 126, 348, 266) + arrow(222, 186, 348, 280) + arrow(502, 278, 628, 160)
  s += t(20, 24, 'Gold and materials (SP46–SP53): the bosses and chests also drop the materials the smith needs', { cls: 'title' })
  return svg(900, 320, s)
}

function bandBudget() {
  const rows = [1, 2, 3, 4, 5].map((b) => { const g = 8 + 2 * (10 * b - 5); return { b, inc: 7 * Math.round(68.5 * g), spend: 5 * 450 * (4 * b - 1) + 1050 } })
  const x0 = 80, y0 = 270, h = 220, max = 50000, bw = 46
  let s = ''
  for (let v = 0; v <= max; v += 10000) { const y = y0 - v / max * h; s += line(x0, y, 860, y) + t(x0 - 8, y + 4, fmt(v), { a: 'end', cls: 'faint' }) }
  rows.forEach(({ b, inc, spend }, i) => {
    const x = x0 + 30 + i * 155
    const hi = inc / max * h, hs = spend / max * h
    s += `<rect x="${x}" y="${y0 - hi}" width="${bw}" height="${hi}" rx="3" style="fill:var(--success)"/>` + t(x + bw / 2, y0 - hi - 6, fmt(inc), { a: 'middle', cls: 'faint' })
    s += `<rect x="${x + bw + 6}" y="${y0 - hs}" width="${bw}" height="${hs}" rx="3" style="fill:var(--info)"/>` + t(x + bw * 1.5 + 6, y0 - hs - 6, `${Math.round(spend / inc * 100)}%`, { a: 'middle', cls: 'faint' })
    s += t(x + bw + 3, y0 + 18, `Band ${b}`, { a: 'middle', cls: 'soft' })
  })
  s += `<rect x="${x0}" y="14" width="12" height="12" rx="2" style="fill:var(--success)"/>` + t(x0 + 18, 25, 'seven first runs pay', { cls: 'soft' })
  s += `<rect x="${x0 + 170}" y="14" width="12" height="12" rx="2" style="fill:var(--info)"/>` + t(x0 + 188, 25, 'gear for five plus items (share of the pay)', { cls: 'soft' })
  return svg(900, 295, s)
}

function weaponGrades() {
  const might = [0, 1, 4, 8, 12, 19, 26, 35, 45, 57, 68]
  let s = ''
  for (let b = 1; b <= 5; b++) {
    const x = 20 + (b - 1) * 176
    s += box(x, 40, 160, 150)
    s += t(x + 12, 62, `Band ${b} · Lv ${10 * b - 9}–${10 * b}`, { cls: 'title' })
    const lo = 2 * b - 1, hi = 2 * b
    s += box(x + 10, 74, 140, 48, 'var(--accent-wash)') + t(x + 20, 94, `G${lo} · might ${might[lo]}`, { w: 700 }) + t(x + 20, 112, 'the mini-boss’s material', { cls: 'soft' })
    s += box(x + 10, 130, 140, 48, 'var(--danger-wash)') + t(x + 20, 150, `G${hi} · might ${might[hi]}`, { w: 700 }) + t(x + 20, 168, 'the boss’s material', { cls: 'soft' })
  }
  s += t(20, 24, 'Weapon grades by band (SP51): a raise to grade g needs one grade-g material of that kind, which only band ⌈g ÷ 2⌉ drops', { cls: 'title' })
  return svg(900, 205, s)
}

function parcelPath() {
  const steps = [['uma-farm', 'its Forge makes tonics, meals, revives', 'var(--success-wash)'], ['A parcel', 'a day’s items within the caps', 'var(--accent-wash)'],
    ['quest-api', 'fetches its parcels; never writes a save', 'var(--info-wash)'], ['The app', 'checkParcel, then into the bag; claims', 'var(--violet-wash)']]
  let s = ''
  steps.forEach(([a, b, f], i) => { const x = 20 + i * 220; s += box(x, 40, 190, 64, f) + t(x + 12, 66, a, { cls: 'title' }) + t(x + 12, 86, b, { cls: 'soft', size: 10 }); if (i < 3) s += arrow(x + 192, 72, x + 218, 72) })
  s += t(20, 24, 'One-way parcels (P89): farm to game only; the farm sends at most one a day; uma-quest takes tonic 10 · party meal 5 · revive 3', { cls: 'title' })
  s += t(20, 128, 'Parked: uma-farm moved parcels to later (its D22); the list is final and waits on its handoff.', { cls: 'soft' })
  return svg(900, 140, s)
}

function saveV4() {
  let s = box(20, 40, 150, 50, 'var(--accent-wash)', 'var(--accent)') + t(95, 63, 'Save v4', { a: 'middle', cls: 'title' }) + t(95, 80, 'one document', { a: 'middle', cls: 'soft' })
  const kids = [
    ['account · gold · bag', 'as v3; updatedAt never moved', 'var(--raised)'],
    ['materials', '<kind>.<grade> → count', 'var(--violet-wash)'],
    ['travelers', 'level, exp, jp, classes, weapons, armor, story, path', 'var(--success-wash)'],
    ['parties (≤ 20) · active', 'members, leader, at, run, springs, chests, cleared', 'var(--info-wash)'],
    ['story', 'flags per lead, places', 'var(--raised)'],
    ['dungeons', 'claimedBy, register, roomsSeen', 'var(--danger-wash)'],
  ]
  kids.forEach(([a, b, f], i) => { const y = 20 + i * 46; s += arrow(172, 65, 258, y + 18) + box(260, y, 330, 38, f) + t(272, y + 16, a, { w: 700 }) + t(272, y + 31, b, { cls: 'soft', size: 10 }) })
  s += box(640, 60, 240, 150, 'var(--panel)') + t(652, 82, 'Migration v3 → v4 (SP67)', { cls: 'title' })
  const m = ['batch 1’s five → travelers, Lv 1', 'one party p1 in the slice’s order', 'an open run moves as it is', 'warrior-town → warrior-1', 'forest → warrior-1a', 'server backs up v3 first']
  m.forEach((x, i) => { s += t(652, 104 + i * 17, `· ${x}`, { cls: 'soft' }) })
  return svg(900, 300, s)
}

function screens() {
  const phone = (x, y, title, inner) => box(x, y, 280, 140, 'var(--sunken)', 'var(--hairline-strong)', 18) + t(x + 140, y + 158, title, { a: 'middle', w: 700 }) + inner
  let s = ''
  // the party menu
  let a = box(16, 36, 70, 110, 'var(--panel)', 'var(--hairline)', 6)
  for (let i = 0; i < 5; i++) a += box(22, 42 + i * 20, 58, 16, i === 0 ? 'var(--accent-wash)' : 'var(--raised)', 'var(--hairline)', 4) + t(28, 54 + i * 20, `Party ${i + 1}`, { size: 9 })
  for (let i = 0; i < 5; i++) a += box(94 + i * 38, 42, 34, 44, REGIONS[i].w, REGIONS[i].c, 5) + t(111 + i * 38, 68, REGIONS[i].name[0], { a: 'middle', w: 700, fill: REGIONS[i].c })
  a += box(94, 92, 186, 54, 'var(--panel)', 'var(--hairline)', 6)
  REGIONS.forEach((r, i) => { a += t(100 + i * 37, 104, r.name.slice(0, 5), { size: 8, fill: r.c, w: 700 }) })
  for (let i = 0; i < 8; i++) a += `<circle cx="${104 + i * 22}" cy="${126}" r="8" style="fill:var(--raised);stroke:var(--hairline-strong)"/>`
  s += phone(10, 30, 'The party menu (SP70)', a)
  // the traveler sheet
  let b = box(316, 36, 64, 110, 'var(--panel)', 'var(--hairline)', 6) + `<circle cx="348" cy="66" r="18" style="fill:var(--raised);stroke:var(--hairline-strong)"/>` + t(348, 102, 'Lv 12', { a: 'middle', size: 10, w: 700 }) + t(348, 118, 'JP 840', { a: 'middle', size: 9 })
  const tabs = ['Stats', 'Class', 'Skills', 'Gear', 'Path']
  tabs.forEach((x, i) => { b += box(386 + i * 38, 40, 35, 16, i === 1 ? 'var(--accent-wash)' : 'var(--raised)', 'var(--hairline)', 4) + t(403 + i * 38, 51, x, { a: 'middle', size: 8 }) })
  for (let i = 0; i < 3; i++) b += box(386, 62 + i * 27, 186, 22, 'var(--panel)', 'var(--hairline)', 5) + t(394, 77 + i * 27, ['Brawler · Rank 24', 'Arms Spellblade · open 3,600 JP', 'Arms Summoner · open 3,600 JP'][i], { size: 9 })
  s += phone(310, 30, 'The traveler sheet (SP72)', b)
  // the quest log
  let c = ''
  for (let i = 0; i < 5; i++) c += box(616, 38 + i * 21, 268, 18, 'var(--panel)', 'var(--hairline)', 5) + `<rect x="616" y="${38 + i * 21}" width="5" height="18" style="fill:${REGIONS[i].c}"/>` +
    t(628, 51 + i * 21, ['Chapter 1 · warrior-1 · Lv 1 · open', 'Chapter 1 · healer-1 · Lv 5 · she must lead', 'Chapter 1 · mage-1 · Lv 3 · she must lead', 'Chapter 1 · summoner-1 · Lv 4 · she must lead', 'Chapter 1 · spellblade-1 · Lv 2 · she must lead'][i], { size: 9 })
  s += phone(610, 30, 'The quest log (SP73)', c)
  s += t(10, 18, 'Band 1’s new screens on uma-kit’s KitStage, inside the turned stage (wireframes)', { cls: 'title' })
  return svg(900, 205, s)
}

function queue() {
  const cols = [
    ['B1', ['Q19 Growth', 'Q21 KitStage', 'Q20 Save v4']],
    ['B2', ['Q22 World map', 'Q24 Dungeons', 'Q23 Towns', 'Q25 Bestiary', 'Q26 Pay · Sweeps']],
    ['B3', ['Q27 Party menu', 'Q28 Traveler sheet', 'Q29 Shop · smith']],
    ['B4', ['Q30 Private chapters', 'Q31 Quest log', 'Q35 Chapter 1s', 'Q36 Measured']],
    ['Art', ['Q32 Town kits', 'Q33 Biome kits', 'Q34 Bestiary art']],
  ]
  const pos = {}
  let s = ''
  cols.forEach(([m, items], ci) => {
    const x = 20 + ci * 176
    s += t(x, 30, m === 'Art' ? 'Art (ChatGPT)' : `Milestone ${m}`, { cls: 'title' })
    items.forEach((it, i) => { const y = 44 + i * 50; pos[it.split(' ')[0]] = [x, y]; s += box(x, y, 150, 36, m === 'Art' ? 'var(--violet-wash)' : m === 'B1' ? 'var(--accent-wash)' : 'var(--raised)') + t(x + 10, y + 22, it, { w: 600, size: 11 }) })
  })
  const deps = [['Q19', 'Q20'], ['Q20', 'Q22'], ['Q19', 'Q24'], ['Q22', 'Q23'], ['Q24', 'Q25'], ['Q25', 'Q26'], ['Q21', 'Q27'], ['Q21', 'Q28'], ['Q26', 'Q29'], ['Q20', 'Q30'], ['Q30', 'Q31'], ['Q30', 'Q35'], ['Q35', 'Q36']]
  for (const [a, b] of deps) {
    const [x1, y1] = pos[a], [x2, y2] = pos[b]
    if (x1 === x2) s += arrow(x1 + 75, y1 + 36, x2 + 75, y2 - 2)
    else s += `<path d="M${x1 + 150} ${y1 + 18}C${x1 + 168} ${y1 + 18} ${x2 - 18} ${y2 + 18} ${x2 - 2} ${y2 + 18}" style="stroke:var(--ink-faint);stroke-width:1.2;fill:none;opacity:.7" marker-end="url(#arr)"/>`
  }
  s += t(20, 320, 'Arrows are the main needs; Q35 also needs Q23–Q25 and your read of the bibles, Q36 everything and your play.', { cls: 'soft' })
  return svg(900, 335, s)
}

export const FIGURES = {
  'world-map': worldMap, 'dungeon-levels': dungeonLevels, 'exp-curve': expCurve, 'class-ladder': classLadder,
  'rank-ladder': rankLadder, 'run-floors': runFloors, 'economy-flow': economyFlow, 'band-budget': bandBudget,
  'weapon-grades': weaponGrades, 'parcel-path': parcelPath, 'save-v4': saveV4, screens, queue,
}
