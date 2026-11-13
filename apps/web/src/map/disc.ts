// The world map's disc (Q22, SP1): the Hub in the middle, the five regions as wedges clockwise from the top (Warrior,
// Spellblade, Mage, Summoner, Healer), zone b the b-th ring out. Band 1's ring is the widest, so its zones and the Hub are
// tap targets of at least 44 px on their narrow side; bands 2–5 are closed in Phase 5 and share the rest of the radius.
// Pure geometry in CSS px, so the layout and the taps are tested without a screen.
import { REGIONS, type Region } from '@quest/domain'

export interface Disc {
  cx: number
  cy: number
  /** The radius of the Hub, then each band's outer radius: `radii[0]` is the Hub's, `radii[b]` band b's. */
  radii: readonly number[]
}

/** The smallest a tap target's narrow side may be (Apple's 44 pt). */
export const MIN_TAP = 44
const HUB = 40
const BAND_1 = 48

/** The disc for a stage of `width × height`, against its left edge (`left` px in), as large as its height allows. */
export function discLayout(width: number, height: number, left = 12): Disc {
  const r = Math.max(HUB + BAND_1 + 4 * 16, Math.floor(height / 2) - 6)
  const outer = (r - HUB - BAND_1) / 4
  const radii = [HUB, HUB + BAND_1, ...[1, 2, 3, 4].map((i) => HUB + BAND_1 + outer * i)]
  return { cx: Math.min(width / 2, left + r), cy: height / 2, radii }
}

const DEG = Math.PI / 180
/** A region's wedge: its centre angle and half width, in radians, screen-clockwise from the right (y down). */
export function wedge(region: Region): { mid: number; half: number } {
  const i = REGIONS.indexOf(region)
  return { mid: (-90 + 72 * i) * DEG, half: 36 * DEG }
}

const at = (d: Disc, angle: number, r: number) => ({ x: d.cx + r * Math.cos(angle), y: d.cy + r * Math.sin(angle) })
const f = (n: number) => +n.toFixed(2)

/** A zone's sector as an SVG path. */
export function sectorPath(d: Disc, region: Region, band: number): string {
  const { mid, half } = wedge(region)
  const r0 = d.radii[band - 1]!, r1 = d.radii[band]!
  const a0 = mid - half, a1 = mid + half
  const p = [at(d, a0, r0), at(d, a0, r1), at(d, a1, r1), at(d, a1, r0)]
  return `M${f(p[0]!.x)},${f(p[0]!.y)} L${f(p[1]!.x)},${f(p[1]!.y)} A${f(r1)},${f(r1)} 0 0 1 ${f(p[2]!.x)},${f(p[2]!.y)} L${f(p[3]!.x)},${f(p[3]!.y)} A${f(r0)},${f(r0)} 0 0 0 ${f(p[0]!.x)},${f(p[0]!.y)} Z`
}

/** A zone's middle, where its town marker sits. */
export function sectorMiddle(d: Disc, region: Region, band: number): { x: number; y: number } {
  return at(d, wedge(region).mid, (d.radii[band - 1]! + d.radii[band]!) / 2)
}

/** A zone's two dungeon pips, either side of its town along the ring. */
export function sectorPips(d: Disc, region: Region, band: number): [{ x: number; y: number }, { x: number; y: number }] {
  const { mid, half } = wedge(region), r = (d.radii[band - 1]! + d.radii[band]!) / 2
  return [at(d, mid - half * 0.55, r), at(d, mid + half * 0.55, r)]
}

/** A sector's size: its radial depth and its inner arc's length, in px; the narrow side is the smaller. */
export function sectorSize(d: Disc, band: number): { depth: number; arc: number; narrow: number } {
  const depth = d.radii[band]! - d.radii[band - 1]!, arc = (2 * Math.PI * d.radii[band - 1]!) / 5
  return { depth, arc, narrow: Math.min(depth, arc) }
}

export type DiscHit = { kind: 'hub' } | { kind: 'zone'; region: Region; band: number } | null

/** What a tap at (x, y) lands on: the Hub, a zone, or nothing (outside the disc). */
export function zoneAt(d: Disc, x: number, y: number): DiscHit {
  const dx = x - d.cx, dy = y - d.cy, r = Math.hypot(dx, dy)
  if (r <= d.radii[0]!) return { kind: 'hub' }
  const band = d.radii.findIndex((outer, i) => i > 0 && r <= outer)
  if (band < 1) return null
  // Turn so the Warrior wedge's left edge is 0, then count wedges clockwise.
  const turned = (((Math.atan2(dy, dx) / DEG + 90 + 36) % 360) + 360) % 360
  return { kind: 'zone', region: REGIONS[Math.floor(turned / 72) % 5]!, band }
}
