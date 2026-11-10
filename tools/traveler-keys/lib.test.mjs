import assert from 'node:assert/strict'
import { test } from 'node:test'
import { alphaBounds, diffBounds, droppedWeapon, earsFor, grow, packCells, posePlan, union } from './lib.mjs'

const rgba = (w, h, fill) => { const d = new Uint8Array(w * h * 4); fill?.(d, w); return d }

test('alpha and diff bounds find the drawn and the changed pixels', () => {
  const a = rgba(8, 8, (d, w) => { d[(2 * w + 3) * 4 + 3] = 255; d[(5 * w + 6) * 4 + 3] = 255 })
  assert.deepEqual(alphaBounds(a, 8, 8), { x: 3, y: 2, w: 4, h: 4 })
  assert.equal(alphaBounds(rgba(4, 4), 4, 4), null)
  const b = Uint8Array.from(a)
  b[(4 * 8 + 4) * 4] = 200
  assert.deepEqual(diffBounds(a, b, 8, 8), { x: 4, y: 4, w: 1, h: 1 })
  assert.deepEqual(grow(union({ x: 1, y: 1, w: 1, h: 1 }, { x: 5, y: 5, w: 1, h: 1 }), 2, 6, 6), { x: 0, y: 0, w: 6, h: 6 })
})

test('cells pack onto pages without overlapping', () => {
  const cells = Array.from({ length: 30 }, (_, i) => ({ w: 100 + (i % 5) * 40, h: 300 + (i % 3) * 60 }))
  const { places, pages } = packCells(cells, 1024, 4)
  assert.ok(pages.length > 1)
  for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
    const a = places[i], b = places[j]
    if (a.page !== b.page) continue
    const apart = a.x + cells[i].w <= b.x || b.x + cells[j].w <= a.x || a.y + cells[i].h <= b.y || b.y + cells[j].h <= a.y
    assert.ok(apart, `cells ${i} and ${j} overlap`)
  }
  for (const [i, p] of places.entries()) assert.ok(p.x + cells[i].w <= pages[p.page].width && p.y + cells[i].h <= pages[p.page].height)
})

test('a pose plan reads the pilot\'s and the batches\' manifests alike', () => {
  const batch = { outfitId: 1, poses: { strike: { file: 'f.png', anchors: { foot: { x: 600, y: 1380 }, hit: { x: 1, y: 2 } }, displayAdjustment: 1.1, faceMode: 'free', hold: 'behind', grip: { x: 10, y: 20 }, weaponAngle: -1.5, layers: [{ id: 'hand', file: 'h.png' }] } } }
  const plan = posePlan(batch, 'strike')
  assert.deepEqual(plan.weapon, { state: 'shown', grip: { x: 10, y: 20 }, angle: -1.5 })
  assert.equal(plan.hold, 'behind')
  assert.equal(plan.adjust, 1.1)
  assert.equal(plan.hand, 'h.png')
  const pilot = { outfitId: 2, poses: { ready: { file: 'r.png', anchors: { foot: { x: 1, y: 1 } }, faceMode: 'locked', hold: 'before', grip: { x: 5, y: 6, angle: 33 }, weapon: { scale: 0.48, rotationRadians: -0.57 } }, down: { file: 'd.png', anchors: { foot: { x: 1, y: 1 } }, grip: null, weapon: { scale: 0.48, grip: { x: 9, y: 9 }, angle: 0, dropped: true } } } }
  assert.deepEqual(posePlan(pilot, 'ready').weapon, { state: 'shown', grip: { x: 5, y: 6 }, angle: -0.57 })
  assert.equal(posePlan(pilot, 'ready').locked, true)
  assert.deepEqual(posePlan(pilot, 'down').weapon, { state: 'dropped', grip: { x: 9, y: 9 }, angle: 0 })
  assert.equal(droppedWeapon({ x: 600, y: 1380 }, 'tome').angle, -0.22)
})

test('ears follow her personality at rest and the moment otherwise', () => {
  assert.equal(earsFor('ready', 'timid'), 'droop')
  assert.equal(earsFor('ready', 'fiery'), 'flat')
  assert.equal(earsFor('weary', 'cheery'), 'droop')
  assert.equal(earsFor('victory', 'serious'), 'perk')
})
