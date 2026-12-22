import { describe, expect, test } from 'vitest'
import { STAND_INS, startRoad, TOLL_ROAD, type Point, type Road } from '@quest/domain/battle'
import { Walk, type Happens } from './walk'

const five = STAND_INS.map((s) => s.id)
const road = (more: Partial<Road> = {}): Road => ({ ...startRoad('stand-in-warrior', 1), ...more })
/** Walks to each place in turn, in 60ths of a second. */
function go(w: Walk, places: readonly Point[], o: { dash?: boolean; until?: (w: Walk) => boolean } = {}): Happens[] {
  const all: Happens[] = []
  for (const to of places) for (let i = 0; i < 60 * 40; i++) {
    const dx = to.x - w.her.x, dz = to.z - w.her.z, far = Math.hypot(dx, dz)
    if (far < 0.15) break
    const k = Math.min(1, far * 3) / far
    all.push(...w.tick(1 / 60, { x: dx * k, z: dz * k }, !!o.dash))
    if (all.some((h) => h.kind === 'met') || o.until?.(w)) return all
  }
  return all
}
const wait = (w: Walk, seconds: number) => { for (let i = 0; i < seconds * 60; i++) w.tick(1 / 60, { x: 0, z: 0 }, false) }

describe('walking the road', () => {
  test('walking straight at them gets you seen, and it starts face to face', () => {
    const w = new Walk(road()), all = go(w, [{ x: 40, z: 0.3 }])
    expect(all).toEqual([{ kind: 'noticed', fight: 'hands' }, { kind: 'met', fight: 'hands', opening: 'face' }])
  })
  test('waiting until they look the other way gets you behind them', () => {
    const w = new Walk(road(), { x: 22.5, z: 0.3 })
    // Just out of sight while they look her way, then a dash while they don't.
    wait(w, 3.45)
    expect(go(w, [{ x: 32, z: 0.3 }], { dash: true })).toEqual([{ kind: 'met', fight: 'hands', opening: 'behind' }])
  })
  test('running away from them gets you caught', () => {
    const w = new Walk(road(), { x: 25, z: 0.3 })
    w.tick(1 / 60, { x: 0, z: 0 }, false)
    expect(go(w, [{ x: 5, z: 0.3 }]).at(-1)).toEqual({ kind: 'met', fight: 'hands', opening: 'caught' })
  })
  test('the way round comes out behind the gate, unseen', () => {
    const w = new Walk(road({ won: ['hands'], party: five }), { x: 58, z: -1.5 })
    const all = go(w, [{ x: 61.6, z: -2 }, { x: 61.6, z: -5.6 }, { x: 77.6, z: -5.6 }, { x: 77.6, z: -1 }, { x: 74, z: -0.5 }, { x: 70.5, z: 0.1 }])
    expect(all).toEqual([{ kind: 'met', fight: 'gate', opening: 'behind' }])
  })
  test('she can do what she is next to, once', () => {
    const at = (r: Road, p: Point) => new Walk(r, p).near(), { spots } = TOLL_ROAD
    expect([at(road(), spots.pie), at(road({ pie: 'left' }), spots.pie)]).toEqual(['pie', null])
    expect([at(road(), spots.fire), at(road({ won: ['hands'] }), spots.fire), at(road({ won: ['hands'], party: five }), spots.fire)]).toEqual([null, 'fire', null])
    expect([at(road(), spots.chest), at(road({ opened: ['chest'] }), spots.chest)]).toEqual(['chest', null])
  })
  test('whoever follows walks where she walked', () => {
    const w = new Walk(road(), { x: 5, z: 2 })
    go(w, [{ x: 9, z: 2 }, { x: 12, z: -1 }])
    const [first, second] = [w.follower(1), w.follower(2)]
    expect(Math.hypot(w.her.x - first.x, w.her.z - first.z)).toBeCloseTo(0.95, 0)
    expect(second.x).toBeLessThan(first.x)
  })
})
