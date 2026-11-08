// Stand-in foes (Q9): the forest's five bodies drawn in code to Q16's contract, shaped as sprite sets so the fight stage
// plays them like the real ones: cells by rank (256, 384, 512), facing right, and every action with its events (idle,
// attack with impact, cast with hold and release, guard, hurt, break, down held, and phase). Simple shapes, no art.
import type { SpriteAction, SpriteFrame, SpriteSet } from '@luismlorenzana/uma-data'

const CELL: Record<string, number> = { regular: 256, 'sub-boss': 384, boss: 512 }

function frame(cell: number, rect: { x: number; w: number }, ms: number, dx = 0, dy = 0): SpriteFrame {
  return { page: 0, x: rect.x, y: 0, w: rect.w, h: cell, dx, dy, ms, headLocked: false, hold: 'none', air: false,
    hit: { x: cell / 2, y: cell * 0.55 }, bounds: { left: cell * 0.2, right: cell * 0.8, top: cell * 0.2, bottom: cell - 16, width: cell * 0.6, height: cell * 0.8 } }
}

function draw(g: CanvasRenderingContext2D, body: string, cell: number, down: boolean): void {
  const s = cell / 256, foot = cell - 16
  const ell = (c: string, x: number, y: number, rx: number, ry: number) => { g.fillStyle = c; g.beginPath(); g.ellipse(x * s, y * s, rx * s, ry * s, 0, 0, Math.PI * 2); g.fill() }
  const rect = (c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x * s, y * s, w * s, h * s) }
  g.save()
  if (down) { g.translate(0, foot * 0.55); g.scale(1, 0.45) }
  if (body === 'forest-beetle') { for (const x of [92, 128, 160]) rect('#1d2a1d', x, 196, 8, 44); ell('#2f5a36', 128, 168, 70, 44); ell('#447a4a', 116, 156, 40, 22); rect('#22331f', 186, 150, 34, 10); ell('#f2d14b', 182, 170, 5, 5) }
  else if (body === 'forest-wolf') { for (const x of [86, 106, 150, 170]) rect('#4a4e58', x, 196, 10, 44); ell('#7d808a', 128, 178, 66, 30); ell('#8a8d98', 196, 150, 28, 24); rect('#6a6d78', 186, 112, 10, 22); rect('#6a6d78', 204, 112, 10, 22); ell('#1b1406', 208, 148, 4, 4); rect('#7d808a', 44, 160, 30, 10) }
  else if (body === 'forest-sprout') { rect('#c9a46a', 112, 150, 32, 90); ell('#c94f4f', 128, 140, 64, 40); for (const [x, y] of [[100, 128], [140, 120], [160, 140], [120, 150]] as const) ell('#f2e6d0', x, y, 8, 6); ell('#1b1406', 136, 186, 4, 5); ell('#1b1406', 150, 186, 4, 5) }
  else if (body === 'forest-boar') { for (const x of [70, 100, 160, 186]) rect('#3a2614', x, 196, 14, 44); ell('#6b4a2e', 128, 166, 84, 46); ell('#7a5a3a', 206, 156, 34, 30); rect('#f2e6d0', 226, 168, 18, 6); rect('#4a3018', 80, 120, 90, 10); ell('#c94f4f', 214, 150, 4, 4) }
  else { rect('#5a3d24', 96, 90, 64, 150); ell('#2f6b3a', 128, 70, 74, 48); ell('#3f8048', 104, 56, 40, 26); rect('#5a3d24', 60, 120, 40, 14); rect('#5a3d24', 156, 120, 40, 14); ell('#7ff0e0', 116, 130, 6, 6); ell('#7ff0e0', 142, 130, 6, 6) }
  g.restore()
}

export function standInFoe(body: string, rank: string): { set: SpriteSet; pages: HTMLCanvasElement[] } {
  const cell = CELL[rank] ?? 256
  const page = document.createElement('canvas')
  page.width = cell * 2
  page.height = cell
  const g = page.getContext('2d')!
  draw(g, body, cell, false)
  g.translate(cell, 0)
  draw(g, body, cell, true)
  const stand = { x: 0, w: cell }, lying = { x: cell, w: cell }
  const a = (frames: SpriteFrame[], loop: boolean, events: SpriteAction['events'] = {}): SpriteAction => ({ loop, events, frames })
  const f = (ms: number, dx = 0, dy = 0) => frame(cell, stand, ms, dx, dy)
  return {
    pages: [page],
    set: {
      outfitId: 0, revision: 0, profile: 'foe-stand-in', cell, logicalCell: cell / 4, foot: { x: cell / 2, y: cell - 16 },
      headBox: { x: 0, y: 0, w: 1, h: 1 }, faceBox: { x: 0, y: 0, w: 1, h: 1 }, hit: { x: cell / 2, y: cell * 0.55 },
      pages: [{ path: `${body}.png`, width: cell * 2, height: cell }], faces: {},
      actions: {
        idle: a([f(240), f(200, 0, -2), f(240), f(200, 0, -2)], true),
        attack: a([f(160, -6), f(90, 6), f(80, 20), f(140, 32), f(160, 10)], false, { impact: 3 }),
        cast: a([f(140, 0, -2), f(140, 0, -6), f(160, 0, -8), f(160, 0, -8), f(90, 4, -4), f(180)], false, { hold: [2, 3], release: 4 }),
        guard: a([f(120, -4), f(400, -8), f(140)], false, { hold: [1, 1] }),
        hurt: a([f(90, -14), f(200, -6)], false),
        break: a([f(160, -10, 4), f(160, -6, 2)], true),
        down: a([f(120, -10), frame(cell, lying, 140, -10), frame(cell, lying, 600, -10)], false, { hold: [2, 2] }),
        phase: a([f(160, 0, -6), f(160, 0, -10), f(300)], false),
      },
    },
  }
}
