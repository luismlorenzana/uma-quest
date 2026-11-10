// The adult traveler key pack (Q45, D42): pure helpers for the builder, tested on their own. Nothing here reads art.

/** The pack's twelve poses, in the order the format lists them (D38). */
export const POSES = ['ready', 'weary', 'windup', 'strike', 'follow', 'cast-charge', 'cast-release', 'guard', 'limit', 'hurt', 'down', 'victory']
export const EXPRESSIONS = ['default', 'blink-half', 'blink-closed', 'focus', 'shout', 'hurt', 'weary', 'smile', 'surprise', 'worried']
export const EAR_STATES = ['rest', 'perk', 'flat', 'droop']

/** Ears at rest by personality (archetypes.json, D38 call 8). */
export const ARCHETYPE_EARS = { cheery: 'perk', timid: 'droop', serious: 'rest', proud: 'perk', 'laid-back': 'rest', fiery: 'flat', gentle: 'rest', mischievous: 'perk' }

/** The ear state baked into a locked pose: her ears at rest when standing, drooping when weary, pinned back on guard,
 * perked at victory. */
export function earsFor(pose, archetype) {
  if (pose === 'weary') return 'droop'
  if (pose === 'guard') return 'flat'
  if (pose === 'victory') return 'perk'
  return ARCHETYPE_EARS[archetype] ?? 'perk'
}

/** Master texels to pack texels: the review's shared scale (140 CSS px for the 1289 px standing figure) at three
 * device pixels a CSS pixel, so one pack texel lands on one device pixel (HD4, camera.ts). */
export const DEVICE_RATIO = 3

/** The smallest box around pixels whose alpha is above `min`, or null when there are none. */
export function alphaBounds(data, width, height, min = 0) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1
  for (let y = 0; y < height; y++) {
    const row = y * width * 4
    for (let x = 0; x < width; x++) {
      if (data[row + x * 4 + 3] > min) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}

/** The box where two same-sized RGBA images differ by more than `tolerance` in any channel, or null. */
export function diffBounds(a, b, width, height, tolerance = 10) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      if (Math.abs(a[i] - b[i]) > tolerance || Math.abs(a[i + 1] - b[i + 1]) > tolerance || Math.abs(a[i + 2] - b[i + 2]) > tolerance || Math.abs(a[i + 3] - b[i + 3]) > tolerance) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
      }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}

/** Two boxes' union; either may be null. */
export function union(a, b) {
  if (!a) return b
  if (!b) return a
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y)
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }
}

/** A box grown by `margin` and clipped to the image. */
export function grow(box, margin, width, height) {
  const x = Math.max(0, box.x - margin), y = Math.max(0, box.y - margin)
  return { x, y, w: Math.min(width, box.x + box.w + margin) - x, h: Math.min(height, box.y + box.h + margin) - y }
}

/**
 * Shelf packing onto pages of at most `size` square: tallest first, `pad` texels between cells. Returns each cell's page
 * and place, and each page's used size (rounded up to a multiple of 4).
 */
export function packCells(cells, size = 2048, pad = 4) {
  const order = cells.map((c, i) => ({ ...c, i })).sort((a, b) => b.h - a.h || b.w - a.w)
  const places = new Array(cells.length)
  const pages = []
  let page = -1, x = 0, y = 0, shelf = 0
  const open = () => { pages.push({ width: 0, height: 0 }); page = pages.length - 1; x = pad; y = pad; shelf = 0 }
  open()
  for (const c of order) {
    if (c.w + 2 * pad > size || c.h + 2 * pad > size) throw new Error(`A ${c.w}×${c.h} cell can't fit a ${size} page`)
    if (x + c.w + pad > size) { x = pad; y += shelf + pad; shelf = 0 }
    if (y + c.h + pad > size) open()
    places[c.i] = { page, x, y }
    x += c.w + pad
    shelf = Math.max(shelf, c.h)
    const p = pages[page]
    p.width = Math.max(p.width, x)
    p.height = Math.max(p.height, y + c.h + pad)
  }
  for (const p of pages) { p.width = Math.ceil(p.width / 4) * 4; p.height = Math.ceil(p.height / 4) * 4 }
  return { places, pages }
}

/**
 * One pose's plan from a set manifest, in master texels, the pilot's (Q44) and the batches' (Q46) shapes made one:
 * the files, foot and anchors, the display adjustment, whether its head is locked, and her weapon's grip, angle and hold.
 */
export function posePlan(manifest, id) {
  const p = manifest.poses[id]
  if (!p) throw new Error(`${manifest.outfitId} has no ${id}`)
  const pilotWeapon = p.weapon && typeof p.weapon === 'object' && 'scale' in p.weapon ? p.weapon : null
  const hand = (p.layers ?? []).find((l) => l.id === 'hand')?.file ?? null
  let weapon
  if (pilotWeapon) {
    weapon = pilotWeapon.dropped
      ? { state: 'dropped', grip: pilotWeapon.grip, angle: pilotWeapon.angle ?? 0 }
      : p.grip ? { state: 'shown', grip: { x: p.grip.x, y: p.grip.y }, angle: pilotWeapon.angle ?? pilotWeapon.rotationRadians ?? 0 } : { state: 'hidden' }
  } else if (p.weaponHidden) weapon = { state: 'hidden' }
  else if (p.weaponDropped) weapon = { state: 'dropped', angle: null }
  else if (p.grip) weapon = { state: 'shown', grip: { x: p.grip.x, y: p.grip.y }, angle: p.weaponAngle ?? 0 }
  else weapon = { state: 'hidden' }
  return {
    id,
    file: p.file,
    hand,
    foot: p.anchors.foot,
    hit: p.anchors.hit ?? null,
    cast: p.anchors.cast ?? null,
    adjust: p.displayAdjustment ?? 1,
    locked: p.faceMode === 'locked',
    hold: p.hold === 'behind' ? 'behind' : 'before',
    weapon,
    auditions: p.auditions ?? null,
  }
}

/** Where a dropped weapon lies, as the review lays it (q46-batch2-sets.mjs): beside her foot, flat on the ground. */
export function droppedWeapon(foot, kind) {
  return { grip: { x: foot.x - 390, y: foot.y - 4 / 0.10861132660977502 }, angle: kind === 'tome' ? -0.22 : kind === 'greatsword' ? 0 : -Math.PI / 2 }
}

/** The first 16 hex characters of a SHA-256, for hash-named pack files (as master data names its own). */
export const hash16 = (sha256) => sha256.slice(0, 16)
