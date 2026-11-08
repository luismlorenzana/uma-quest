// The stand-in Uma (Q4): drawn in code to the sprite format's cell and foot point (format.md §2: 256 × 256, feet on row
// 240), so the camera and the pixel snap are checked before any real set loads (Q6). Simple shapes, no Uma art.
import { SPRITE_CELL, SPRITE_FOOT } from './camera'

export function standInCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = SPRITE_CELL
  canvas.height = SPRITE_CELL
  const g = canvas.getContext('2d')!
  const cx = SPRITE_FOOT.x, foot = SPRITE_FOOT.y + 1 // fill through row 240
  // Legs and shoes.
  g.fillStyle = '#2b2f3a'
  g.fillRect(cx - 22, foot - 48, 16, 48)
  g.fillRect(cx + 6, foot - 48, 16, 48)
  // Body: a coat in the kit's gold, lit from the top front-left (format.md §10).
  const coat = g.createLinearGradient(cx - 40, 120, cx + 40, 200)
  coat.addColorStop(0, '#e7b54a')
  coat.addColorStop(1, '#a87416')
  g.fillStyle = coat
  g.beginPath()
  g.roundRect(cx - 40, 118, 80, foot - 48 - 118 + 8, 18)
  g.fill()
  // Head and two ears.
  g.fillStyle = '#7a4a2a'
  g.beginPath(); g.moveTo(cx - 34, 70); g.lineTo(cx - 22, 28); g.lineTo(cx - 10, 62); g.fill()
  g.beginPath(); g.moveTo(cx + 34, 70); g.lineTo(cx + 22, 28); g.lineTo(cx + 10, 62); g.fill()
  g.fillStyle = '#f3dcc0'
  g.beginPath(); g.arc(cx, 88, 38, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#7a4a2a'
  g.beginPath(); g.arc(cx, 76, 39, Math.PI, Math.PI * 2); g.fill()
  // Eyes, looking toward the camera.
  g.fillStyle = '#1b1406'
  g.fillRect(cx - 16, 92, 7, 10)
  g.fillRect(cx + 9, 92, 7, 10)
  return canvas
}
