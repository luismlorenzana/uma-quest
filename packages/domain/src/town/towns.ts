// Band 1's towns (Q23; the spec's SP5, SP6, SP12, SP76): the Hub and the five zone-1 towns, each a design in the town
// format with its inn, shop, houses, chapter marker, gate and townsfolk, built from its region's town kit (the Hub from the
// Warrior's, SP5). Generic geometry, no names, no story. The Hub's lodge and register board are markers this game keeps
// beside its design (`extras`), since the shared town format (uma-stage) knows five marker kinds.
import type { TownDesign } from '../world/design'
import { WARRIOR_TOWN, WARRIOR_TOWNSFOLK } from './warrior-town'

type Tile = { x: number; z: number }
type Rect = { x: number; z: number; w: number; d: number }

/** A townsperson (CM12, SP76): who, and where she stands or which path she walks. */
export type TownFolk = { outfitId: number; stand: Tile } | { outfitId: number; path: string }

/** A marker kept beside a design: the Hub's lodge (SP6) and register board (SP39). */
export interface TownExtra { kind: 'lodge' | 'register'; x: number; z: number }

export interface TownEntry {
  design: TownDesign
  /** The region whose town kit it's built from. */
  kit: 'warrior' | 'spellblade' | 'mage' | 'summoner' | 'healer'
  folk: readonly TownFolk[]
  extras: readonly TownExtra[]
  /** What a townsperson says when no scene is due (N11): one line each, short and generic. */
  lines: readonly string[]
}

interface Spec extends Omit<TownDesign, 'cells' | 'heights'> {
  w: number
  d: number
  /** Raised ground, later rects over earlier ones. */
  levels?: (Rect & { level: 1 | 2 })[]
  /** Stairs tiles, each climbing north (onto the tile north of it, one level up). */
  stairs?: Tile[]
  /** Inner walls: hedges, colonnades, low walls. */
  walls?: Rect[]
}

/** A town design from its features: a walled grid with a two-tile gate in the middle of its south side. */
function town(s: Spec): TownDesign {
  const { w, d } = s
  const gate = Math.floor(w / 2) - 1
  const cells: string[][] = Array.from({ length: d }, (_, z) => Array.from({ length: w }, (_, x) =>
    (x === 0 || z === 0 || x === w - 1 || z === d - 1) && !(z === d - 1 && (x === gate || x === gate + 1)) ? '#' : '.'))
  const heights = Array.from({ length: d }, () => Array.from({ length: w }, () => '0'))
  for (const r of s.levels ?? []) for (let z = r.z; z < r.z + r.d; z++) for (let x = r.x; x < r.x + r.w; x++) heights[z]![x] = String(r.level)
  for (const r of s.walls ?? []) for (let z = r.z; z < r.z + r.d; z++) for (let x = r.x; x < r.x + r.w; x++) cells[z]![x] = '#'
  for (const t of s.stairs ?? []) cells[t.z]![t.x] = 'N'
  return {
    id: s.id, region: s.region, cells: cells.map((r) => r.join('')),
    ...(s.levels?.length ? { heights: heights.map((r) => r.join('')) } : {}),
    buildings: s.buildings, paths: s.paths, markers: s.markers, ...(s.props ? { props: s.props } : {}),
  }
}

/** The Hub (SP6): where the regions meet; an inn, a shop, the lodge and the register board round a fountain square. */
export const HUB: TownDesign = town({
  id: 'hub', region: 'warrior', w: 36, d: 26,
  levels: [{ x: 1, z: 1, w: 34, d: 8, level: 1 }],
  stairs: [{ x: 17, z: 9 }, { x: 18, z: 9 }],
  buildings: [
    { id: 'inn', kind: 'inn', x: 2, z: 2, w: 6, d: 4, storeys: 2, door: 3 },
    { id: 'house-a', kind: 'house', x: 11, z: 2, w: 4, d: 3, storeys: 1, door: 1 },
    { id: 'house-b', kind: 'house', x: 20, z: 2, w: 4, d: 3, storeys: 2, door: 2 },
    { id: 'lodge', kind: 'house', x: 26, z: 2, w: 7, d: 4, storeys: 2, door: 3 },
    { id: 'shop', kind: 'shop', x: 3, z: 13, w: 5, d: 3, storeys: 1, door: 2 },
    { id: 'house-c', kind: 'house', x: 28, z: 13, w: 5, d: 3, storeys: 2, door: 1 },
  ],
  paths: [
    { id: 'square', points: [{ x: 11, z: 18 }, { x: 24, z: 18 }, { x: 24, z: 21 }, { x: 11, z: 21 }], loop: true },
    { id: 'terrace', points: [{ x: 10, z: 7 }, { x: 25, z: 7 }], loop: true },
  ],
  markers: [{ kind: 'spawn', x: 17, z: 23 }, { kind: 'world-map', x: 17, z: 25 }, { kind: 'inn', x: 5, z: 7 }, { kind: 'shop', x: 5, z: 17 }],
  props: [
    { name: 'well', x: 17, z: 16 }, { name: 'noticeboard', x: 21, z: 12 }, { name: 'bench', x: 14, z: 16 }, { name: 'bench', x: 20, z: 16 },
    { name: 'banner', x: 12, z: 10 }, { name: 'banner', x: 23, z: 10 }, { name: 'banner', x: 12, z: 23 }, { name: 'banner', x: 23, z: 23 },
    { name: 'lantern', x: 15, z: 8 }, { name: 'lantern', x: 20, z: 8 }, { name: 'lantern', x: 14, z: 23 }, { name: 'lantern', x: 21, z: 23 },
    { name: 'tree-1', x: 1, z: 19 }, { name: 'tree-1', x: 34, z: 19 }, { name: 'tree-1', x: 1, z: 24 }, { name: 'tree-1', x: 34, z: 24 },
    { name: 'stall-1', x: 9, z: 12 }, { name: 'stall-2', x: 26, z: 11 }, { name: 'flower-box', x: 9, z: 6 }, { name: 'barrel', x: 8, z: 14 },
  ],
})

/** Spellblade town (meadow): an open green below a low terrace on its east side, a hedge row across the middle. */
export const SPELLBLADE_TOWN: TownDesign = town({
  id: 'spellblade-1', region: 'spellblade', w: 30, d: 24,
  levels: [{ x: 15, z: 1, w: 14, d: 7, level: 1 }],
  stairs: [{ x: 21, z: 8 }, { x: 22, z: 8 }],
  walls: [{ x: 9, z: 11, w: 5, d: 1 }],
  buildings: [
    { id: 'inn', kind: 'inn', x: 17, z: 2, w: 6, d: 4, storeys: 2, door: 3 },
    { id: 'house-a', kind: 'house', x: 24, z: 2, w: 4, d: 3, storeys: 1, door: 1 },
    { id: 'shop', kind: 'shop', x: 3, z: 3, w: 5, d: 3, storeys: 1, door: 2 },
    { id: 'house-b', kind: 'house', x: 3, z: 13, w: 5, d: 3, storeys: 2, door: 2 },
    { id: 'house-c', kind: 'house', x: 22, z: 13, w: 5, d: 3, storeys: 1, door: 2 },
  ],
  paths: [
    { id: 'green', points: [{ x: 9, z: 17 }, { x: 20, z: 17 }, { x: 20, z: 19 }, { x: 9, z: 19 }], loop: true },
    { id: 'terrace', points: [{ x: 16, z: 7 }, { x: 27, z: 7 }], loop: true },
  ],
  markers: [{ kind: 'spawn', x: 14, z: 21 }, { kind: 'world-map', x: 14, z: 23 }, { kind: 'inn', x: 20, z: 7 }, { kind: 'shop', x: 5, z: 7 },
    { kind: 'chapter', x: 14, z: 14 }],
  props: [
    { name: 'tree-1', x: 1, z: 1 }, { name: 'tree-1', x: 10, z: 2 }, { name: 'tree-1', x: 1, z: 22 }, { name: 'tree-1', x: 28, z: 22 },
    { name: 'fence', x: 15, z: 9 }, { name: 'fence', x: 28, z: 9 }, { name: 'flower-box', x: 9, z: 7 }, { name: 'flower-box', x: 18, z: 11 },
    { name: 'bench', x: 11, z: 14 }, { name: 'bench', x: 17, z: 14 }, { name: 'lantern', x: 12, z: 21 }, { name: 'lantern', x: 17, z: 21 },
    { name: 'well', x: 8, z: 9 }, { name: 'stall-1', x: 2, z: 9 }, { name: 'banner', x: 26, z: 6 },
  ],
})

/** Mage town (ruins): an old school's courtyard, a dais up stairs at the back with the school on it, broken colonnades. */
export const MAGE_TOWN: TownDesign = town({
  id: 'mage-1', region: 'mage', w: 30, d: 24,
  levels: [{ x: 10, z: 1, w: 10, d: 6, level: 1 }],
  stairs: [{ x: 14, z: 7 }, { x: 15, z: 7 }],
  walls: [{ x: 4, z: 10, w: 1, d: 1 }, { x: 7, z: 10, w: 1, d: 1 }, { x: 22, z: 10, w: 1, d: 1 }, { x: 25, z: 10, w: 1, d: 1 }],
  buildings: [
    { id: 'inn', kind: 'inn', x: 2, z: 2, w: 6, d: 4, storeys: 2, door: 3 },
    { id: 'house-a', kind: 'house', x: 12, z: 2, w: 6, d: 3, storeys: 2, door: 3 },
    { id: 'house-b', kind: 'house', x: 22, z: 2, w: 5, d: 4, storeys: 1, door: 2 },
    { id: 'shop', kind: 'shop', x: 22, z: 13, w: 5, d: 3, storeys: 1, door: 2 },
  ],
  paths: [
    { id: 'court', points: [{ x: 8, z: 17 }, { x: 20, z: 17 }, { x: 20, z: 20 }, { x: 8, z: 20 }], loop: true },
    { id: 'colonnade', points: [{ x: 3, z: 9 }, { x: 26, z: 9 }], loop: true },
  ],
  markers: [{ kind: 'spawn', x: 14, z: 21 }, { kind: 'world-map', x: 14, z: 23 }, { kind: 'inn', x: 5, z: 7 }, { kind: 'shop', x: 24, z: 17 },
    { kind: 'chapter', x: 15, z: 13 }],
  props: [
    { name: 'lantern', x: 11, z: 7 }, { name: 'lantern', x: 18, z: 7 }, { name: 'bench', x: 9, z: 13 }, { name: 'bench', x: 20, z: 13 },
    { name: 'crate', x: 27, z: 7 }, { name: 'barrel', x: 2, z: 13 }, { name: 'noticeboard', x: 12, z: 11 }, { name: 'tree-1', x: 1, z: 21 },
    { name: 'tree-1', x: 28, z: 21 }, { name: 'flower-box', x: 9, z: 6 }, { name: 'banner', x: 21, z: 6 }, { name: 'well', x: 5, z: 16 },
  ],
})

/** Summoner town (marsh): stilted houses on a raised boardwalk on its west side, the inn and shop on the low street. */
export const SUMMONER_TOWN: TownDesign = town({
  id: 'summoner-1', region: 'summoner', w: 30, d: 24,
  levels: [{ x: 1, z: 1, w: 14, d: 8, level: 1 }],
  stairs: [{ x: 7, z: 9 }, { x: 8, z: 9 }],
  buildings: [
    { id: 'house-a', kind: 'house', x: 2, z: 2, w: 4, d: 3, storeys: 2, door: 1 },
    { id: 'house-b', kind: 'house', x: 8, z: 2, w: 5, d: 4, storeys: 1, door: 2 },
    { id: 'inn', kind: 'inn', x: 18, z: 2, w: 6, d: 4, storeys: 2, door: 3 },
    { id: 'shop', kind: 'shop', x: 18, z: 13, w: 5, d: 3, storeys: 1, door: 2 },
    { id: 'house-c', kind: 'house', x: 3, z: 14, w: 4, d: 3, storeys: 1, door: 1 },
  ],
  paths: [
    { id: 'boardwalk', points: [{ x: 2, z: 7 }, { x: 13, z: 7 }], loop: true },
    { id: 'street', points: [{ x: 9, z: 17 }, { x: 15, z: 17 }, { x: 15, z: 20 }, { x: 9, z: 20 }], loop: true },
  ],
  markers: [{ kind: 'spawn', x: 14, z: 21 }, { kind: 'world-map', x: 14, z: 23 }, { kind: 'inn', x: 21, z: 7 }, { kind: 'shop', x: 20, z: 17 },
    { kind: 'chapter', x: 11, z: 13 }],
  props: [
    { name: 'crate', x: 14, z: 2 }, { name: 'crate', x: 25, z: 7 }, { name: 'barrel', x: 16, z: 7 }, { name: 'barrel', x: 25, z: 16 },
    { name: 'fence', x: 1, z: 9 }, { name: 'fence', x: 13, z: 9 }, { name: 'lantern', x: 6, z: 7 }, { name: 'lantern', x: 12, z: 21 },
    { name: 'lantern', x: 17, z: 21 }, { name: 'bench', x: 27, z: 12 }, { name: 'tree-1', x: 28, z: 1 }, { name: 'tree-1', x: 1, z: 22 },
    { name: 'stall-2', x: 26, z: 20 },
  ],
})

/** Healer town (coast): a beach street, a terrace above it, and a small shrine square on top, each up a flight of stairs. */
export const HEALER_TOWN: TownDesign = town({
  id: 'healer-1', region: 'healer', w: 30, d: 24,
  levels: [{ x: 1, z: 1, w: 28, d: 9, level: 1 }, { x: 11, z: 1, w: 8, d: 4, level: 2 }],
  stairs: [{ x: 14, z: 5 }, { x: 15, z: 5 }, { x: 14, z: 10 }, { x: 15, z: 10 }],
  buildings: [
    { id: 'inn', kind: 'inn', x: 2, z: 2, w: 6, d: 4, storeys: 2, door: 3 },
    { id: 'house-a', kind: 'house', x: 22, z: 2, w: 5, d: 4, storeys: 1, door: 2 },
    { id: 'shop', kind: 'shop', x: 4, z: 14, w: 5, d: 3, storeys: 1, door: 2 },
    { id: 'house-b', kind: 'house', x: 21, z: 14, w: 5, d: 3, storeys: 2, door: 2 },
  ],
  paths: [
    { id: 'beach', points: [{ x: 10, z: 18 }, { x: 19, z: 18 }, { x: 19, z: 20 }, { x: 10, z: 20 }], loop: true },
    { id: 'terrace', points: [{ x: 9, z: 8 }, { x: 20, z: 8 }], loop: true },
  ],
  markers: [{ kind: 'spawn', x: 14, z: 21 }, { kind: 'world-map', x: 14, z: 23 }, { kind: 'inn', x: 5, z: 7 }, { kind: 'shop', x: 6, z: 18 },
    { kind: 'chapter', x: 15, z: 3 }],
  props: [
    { name: 'banner', x: 12, z: 2 }, { name: 'banner', x: 17, z: 2 }, { name: 'bench', x: 12, z: 4 }, { name: 'bench', x: 17, z: 4 },
    { name: 'lantern', x: 11, z: 9 }, { name: 'lantern', x: 18, z: 9 }, { name: 'flower-box', x: 9, z: 6 }, { name: 'flower-box', x: 21, z: 6 },
    { name: 'barrel', x: 27, z: 16 }, { name: 'crate', x: 2, z: 16 }, { name: 'tree-1', x: 1, z: 22 }, { name: 'tree-1', x: 28, z: 22 },
    { name: 'stall-1', x: 23, z: 11 },
  ],
})

/** Every built town by id (Q12, Q23): its design, kit, townsfolk (four a town from uma-platform's T2 and T3, UA13 and UA14,
 * from the Ranker's Uma NPCs board in TA2's order, P153; stand-ins until each set is published), its extra markers and its
 * townsfolk's lines. */
export const TOWNS: Readonly<Record<string, TownEntry>> = {
  'warrior-1': { design: WARRIOR_TOWN, kit: 'warrior', folk: WARRIOR_TOWNSFOLK, extras: [],
    lines: ['The forest is past the south gate.', 'Lovely day for a walk around the square.', 'You can see the whole square from up here.'] },
  hub: { design: HUB, kit: 'warrior', extras: [{ kind: 'lodge', x: 29, z: 7 }, { kind: 'register', x: 21, z: 13 }],
    folk: [{ outfitId: 113501, stand: { x: 16, z: 12 } }, { outfitId: 106301, stand: { x: 9, z: 20 } }, { outfitId: 106001, path: 'square' }, { outfitId: 104701, path: 'terrace' }],
    lines: ['Every road starts here.', 'Travelers rest at the lodge when they’re not out.', 'The board lists who has claimed what.', 'Five roads, five towns.'] },
  'spellblade-1': { design: SPELLBLADE_TOWN, kit: 'spellblade',
    folk: [{ outfitId: 102301, stand: { x: 14, z: 14 } }, { outfitId: 103301, stand: { x: 6, z: 10 } }, { outfitId: 108001, path: 'green' }, { outfitId: 110201, path: 'terrace' }],
    extras: [], lines: ['The meadow is past the gate.', 'The hedges keep the wind off.', 'Good grass for running, out here.', 'The terrace has the best view.'] },
  'mage-1': { design: MAGE_TOWN, kit: 'mage',
    folk: [{ outfitId: 107201, stand: { x: 15, z: 13 } }, { outfitId: 102401, stand: { x: 9, z: 15 } }, { outfitId: 110701, path: 'court' }, { outfitId: 104401, path: 'colonnade' }],
    extras: [], lines: ['The old school is quieter than it looks.', 'Mind the broken columns.', 'They still teach up on the dais.', 'Half these stones are older than the town.'] },
  'summoner-1': { design: SUMMONER_TOWN, kit: 'summoner',
    folk: [{ outfitId: 103401, stand: { x: 11, z: 13 } }, { outfitId: 101201, stand: { x: 24, z: 10 } }, { outfitId: 103901, path: 'boardwalk' }, { outfitId: 113201, path: 'street' }],
    extras: [], lines: ['The bog starts where the boards end.', 'Keep to the boardwalk after dark.', 'The houses stand on stilts for a reason.', 'You hear the frogs before you see the water.'] },
  'healer-1': { design: HEALER_TOWN, kit: 'healer',
    folk: [{ outfitId: 105501, stand: { x: 15, z: 3 } }, { outfitId: 105601, stand: { x: 24, z: 12 } }, { outfitId: 106201, path: 'beach' }, { outfitId: 105801, path: 'terrace' }],
    extras: [], lines: ['The shrine is at the top of the steps.', 'The tide shore is past the gate.', 'Sea air does you good.', 'Mind the steps when they’re wet.'] },
}
