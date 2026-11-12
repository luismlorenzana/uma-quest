// Held items (Q9, Q18): each weapon kind in her hand from uma-art's `held/` family (UA8, 2.22.0): full-colour 128 cells
// pointing image-left, each with its grip and scale (format.md §9). A bow shows drawn while she shoots and a tome open
// while she casts. A kind the atlas lacks falls back to Q9's code-drawn placeholder, so a later weapon never breaks a fight.
import { CanvasTexture, NearestFilter, SRGBColorSpace, TextureLoader, type Texture } from 'three'
import atlasUrl from '@luismlorenzana/uma-art/held/atlas.png?url'
import atlas from '@luismlorenzana/uma-art/held/atlas.json'
import type { HeldArt, HeldFrame } from '@luismlorenzana/uma-stage'

const KINDS = ['greatsword', 'axe', 'katana', 'lance', 'bow', 'tome-fire', 'tome-ice', 'tome-lightning', 'tome-light', 'tome-dark'] as const
const TOME: Record<string, string> = { 'tome-fire': '#d9573b', 'tome-ice': '#5aa9e6', 'tome-lightning': '#e8c43a', 'tome-light': '#f2e6b0', 'tome-dark': '#6b4fa8' }

let texture: CanvasTexture | null = null
function page(): CanvasTexture {
  if (texture) return texture
  const c = document.createElement('canvas')
  c.width = 128 * KINDS.length
  c.height = 128
  const g = c.getContext('2d')!
  KINDS.forEach((kind, i) => {
    const x = i * 128
    const r = (col: string, ax: number, ay: number, w: number, h: number) => { g.fillStyle = col; g.fillRect(x + ax, ay, w, h) }
    if (kind === 'greatsword') { r('#c9ced8', 6, 58, 90, 12); r('#9aa0ac', 6, 66, 90, 4); r('#8a6a42', 92, 50, 8, 28); r('#5a3d24', 100, 60, 22, 8) }
    else if (kind === 'axe') { r('#8a6a42', 20, 61, 100, 6); r('#c9ced8', 14, 40, 26, 44); r('#9aa0ac', 14, 76, 26, 8) }
    else if (kind === 'katana') { r('#dfe3ea', 4, 61, 88, 6); r('#e0b85a', 90, 56, 6, 16); r('#3a2614', 96, 60, 28, 8) }
    else if (kind === 'lance') { r('#8a6a42', 20, 61, 106, 6); r('#c9ced8', 0, 56, 24, 16) }
    else if (kind === 'bow') { g.strokeStyle = '#8a6a42'; g.lineWidth = 6; g.beginPath(); g.arc(x + 96, 64, 52, Math.PI * 0.6, Math.PI * 1.4); g.stroke(); r('#e8e2d0', 62, 14, 2, 100) }
    else { r('#3a2614', 34, 34, 60, 60); r(TOME[kind]!, 40, 40, 48, 48); r('#e8e2d0', 60, 48, 8, 32) }
  })
  texture = new CanvasTexture(c)
  texture.magFilter = NearestFilter
  texture.minFilter = NearestFilter
  texture.generateMipmaps = false
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** Q9's placeholder for a weapon kind, or null. */
function placeholder(weapon: string): HeldArt | null {
  const i = KINDS.indexOf(weapon as (typeof KINDS)[number])
  if (i < 0) return null
  const tome = weapon.startsWith('tome-')
  return { texture: page(), x: i * 128, y: 0, w: 128, h: 128, pageWidth: 128 * KINDS.length, pageHeight: 128, grip: tome ? { x: 64, y: 64 } : { x: 104, y: 64 }, scale: tome ? 0.55 : 1 }
}

interface AtlasFrame { x: number; y: number; w: number; h: number; grip: { x: number; y: number }; angle0: string; scale: number }
const FRAMES = atlas.frames as Record<string, AtlasFrame>
const frameOf = (f: AtlasFrame): HeldFrame => ({ x: f.x, y: f.y, w: f.w, h: f.h, grip: { ...f.grip }, scale: f.scale })

/** A weapon's frames in uma-art's atlas: the one she holds, and the ones a sprite action swaps in (`shoot`: the drawn
 * bow; `cast`: the open tome). Null when the atlas has no such kind. Pure. */
export function heldFrames(weapon: string): { frame: HeldFrame; during: Record<string, HeldFrame> } | null {
  const f = FRAMES[`held/${weapon}`]
  if (!f || f.angle0 !== 'image-left') return null
  const during: Record<string, HeldFrame> = {}
  const drawn = FRAMES[`held/${weapon}-drawn`], open = FRAMES[`held/${weapon}-open`]
  if (drawn) during.shoot = frameOf(drawn)
  if (open) during.cast = frameOf(open)
  return { frame: frameOf(f), during }
}

let atlasTexture: Texture | null = null
function atlasPage(): Texture {
  if (atlasTexture) return atlasTexture
  // Full-colour art drawn at one texel a device pixel: nearest, like the sprites.
  const t = new TextureLoader().load(atlasUrl)
  t.magFilter = NearestFilter
  t.minFilter = NearestFilter
  t.generateMipmaps = false
  t.colorSpace = SRGBColorSpace
  atlasTexture = t
  return t
}

/** What she holds for a weapon (her first in a fight): UA8's art, or the placeholder. */
export function heldArt(weapon: string): HeldArt | null {
  const frames = heldFrames(weapon)
  if (!frames) return placeholder(weapon)
  return { texture: atlasPage(), pageWidth: atlas.width, pageHeight: atlas.height, ...frames.frame, during: frames.during }
}
