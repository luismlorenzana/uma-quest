// docs/road.md. The places a road walks through, in uma-stage's place format: three screens of road, the town by the bridge, the
// brewery's three floors under it, and the castle's gate. A tile is a metre. Who stands on each spot is the trip's to say
// (`cast.ts`); these only say where. Whoever's in the way stands by the way on, and the rules keep it shut until she's settled:
// the format never lets a person wall off a door.
import type { PlaceDesign, PlaceProp, PlaceSpot } from '@luismlorenzana/uma-stage/place'
import type { Kingdom } from '@quest/rules/battle'

/** One string a row, from the back to the front. */
const field = (w: number, d: number, at: (x: number, z: number) => string): string[] => Array.from({ length: d }, (_, z) => Array.from({ length: w }, (_, x) => at(x, z)).join(''))
const outdoors = {
  g: { floor: 'grass' }, r: { floor: 'road' }, p: { floor: 'path' }, t: { floor: 'tiles' },
  /** A hedge, a bank or a wall of trees: grass nobody can walk on. */
  h: { floor: 'grass', blocks: true }, w: { floor: 'water', blocks: true },
} as const
const indoors = {
  f: { floor: 'floor' }, t: { floor: 'tiles' },
  /** Beer, an inch deep. */
  s: { floor: 'water' },
} as const
/** Bushes along every hedge tile, and a tree now and then at the back, so a hedge looks like one and nothing tall stands between
 * the camera and the road. */
function hedges(cells: readonly string[], every = 5): PlaceProp[] {
  const front = cells.length - 4
  return cells.flatMap((row, z) => [...row].flatMap((c, x): PlaceProp[] => (c !== 'h' ? [] : z < front && (x * 7 + z * 3) % every === 0 ? [{ piece: 'tree', x: x + 0.5, z: z + 0.5, solid: false }] : (x + z) % 2 ? [{ piece: 'bush', x: x + 0.5, z: z + 0.5, solid: false }] : [])))
}

export const HOME_DOOR = 'the-road'
export const ROAD_IN = 'road-1'

/** Out of town: a house with a pie on the sill, and the toll gate at the far end, with somebody asleep on it. */
function road1(hub: string): PlaceDesign {
  const cells = field(30, 12, (x, z) => (z < 2 || z > 9 ? 'h' : z >= 4 && z <= 7 ? 'r' : 'g'))
  return {
    id: 'road-1', kit: 'kingdom', around: 'grass', ground: outdoors, cells,
    buildings: [{ id: 'cottage', x: 4, z: 0, w: 6, d: 2, storeys: 1 }],
    props: [...hedges(cells), { piece: 'sign', x: 2.5, z: 3.5 }, { piece: 'rail', x: 27.5, z: 2.5 }, { piece: 'rail', x: 27.5, z: 8.5 }, { piece: 'flowers', x: 11.5, z: 8.5, solid: false }],
    doors: [
      { id: 'home', x: 0, z: 5, wide: 2, side: 'w', to: { place: hub, door: HOME_DOOR } },
      { id: 'on', x: 29, z: 5, wide: 2, side: 'e', to: { place: 'road-2', door: 'back' } },
    ],
    spots: [
      { id: 'pie', x: 6, z: 2, faces: 'front' },
      { id: 'toll', x: 27, z: 4, faces: 'left' },
    ],
    start: { x: 1, z: 6, faces: 'right' },
  }
}
/** The hedges: a stream with a footbridge, the talker by the way on, a card game on the verge, and a chest in a nook behind
 * the hedge that nobody could have put there. */
function road2(): PlaceDesign {
  const cells = field(30, 12, (x, z) => {
    if (z < 1 || z > 10) return 'h'
    // The nook, and its way in from the far side.
    if (z < 4) return x >= 22 && x <= 26 && z === 2 ? 'g' : x === 27 && z >= 1 ? 'g' : 'h'
    if (x === 16) return z === 5 || z === 6 ? 'r' : 'w'
    return z >= 4 && z <= 7 ? 'r' : 'g'
  })
  return {
    id: 'road-2', kit: 'kingdom', around: 'grass', ground: outdoors, cells, buildings: [],
    props: [...hedges(cells), { piece: 'table', x: 9, z: 9.5, solid: { w: 2, d: 1 } }, { piece: 'stool', x: 10.5, z: 9.5, solid: false }, { piece: 'barrel', x: 21.5, z: 9.5 }],
    doors: [
      { id: 'back', x: 0, z: 5, wide: 2, side: 'w', to: { place: 'road-1', door: 'on' } },
      { id: 'on', x: 29, z: 5, wide: 2, side: 'e', to: { place: 'road-3', door: 'back' } },
    ],
    spots: [
      { id: 'talker', x: 27, z: 7, faces: 'left' },
      { id: 'talker-aside', x: 27, z: 9, faces: 'left' },
      { id: 'cards', x: 8, z: 8, faces: 'front' },
      { id: 'chest', x: 23, z: 2, faces: 'front' },
    ],
    start: { x: 1, z: 6, faces: 'right' },
  }
}
/** A campfire under the trees, and the bridge into town. */
function road3(): PlaceDesign {
  const cells = field(30, 12, (x, z) => (z < 2 || z > 9 ? 'h' : x >= 24 && (z < 4 || z > 7) ? 'w' : z >= 4 && z <= 7 ? 'r' : 'g'))
  return {
    id: 'road-3', kit: 'kingdom', around: 'grass', ground: outdoors, cells, buildings: [],
    props: [...hedges(cells), { piece: 'lantern', x: 9.5, z: 2.6, solid: false }, { piece: 'bench', x: 12, z: 2.5, solid: { w: 2, d: 1 } }, { piece: 'rail', x: 24.5, z: 3.6, solid: false }, { piece: 'rail', x: 24.5, z: 8.4, solid: false }],
    doors: [
      { id: 'back', x: 0, z: 5, wide: 2, side: 'w', to: { place: 'road-2', door: 'on' } },
      { id: 'town', x: 29, z: 5, wide: 2, side: 'e', to: { place: 'town', door: 'road' } },
    ],
    spots: [{ id: 'fire', x: 9, z: 3, faces: 'front' }],
    start: { x: 1, z: 6, faces: 'right' },
  }
}
/** The town by the bridge: the inn, the smithy and the houses along one street, a well in the middle, and the porter by the
 * cellar's hatch. */
function town(): PlaceDesign {
  const cells = field(40, 12, (x, z) => (z < 5 || z > 10 ? 'h' : z >= 7 && z <= 8 ? 't' : 'p'))
  return {
    id: 'town', kit: 'kingdom', around: 'grass', ground: outdoors, cells,
    buildings: [
      { id: 'inn', x: 2, z: 0, w: 8, d: 4, storeys: 2, door: 1, style: 'hall' },
      { id: 'smithy', x: 12, z: 0, w: 6, d: 4, storeys: 1, door: 1, style: 'shop' },
      { id: 'houses', x: 20, z: 0, w: 8, d: 4, storeys: 2 },
      { id: 'laundry', x: 30, z: 0, w: 8, d: 4, storeys: 1, style: 'shop' },
    ],
    props: [
      ...hedges(cells, 9), { piece: 'fountain', x: 20.5, z: 9.5, solid: { w: 1, d: 1 } }, { piece: 'lamp', x: 9.5, z: 5.5 }, { piece: 'lamp', x: 28.5, z: 5.5 },
      { piece: 'stall', x: 15.5, z: 10, solid: { w: 2, d: 1 } }, { piece: 'barrel', x: 1.5, z: 5.5 }, { piece: 'crate', x: 37.5, z: 5.5 }, { piece: 'board', x: 26.5, z: 5.5 },
    ],
    doors: [{ id: 'road', x: 0, z: 7, wide: 2, side: 'w', to: { place: 'road-3', door: 'town' } }],
    spots: [
      { id: 'hatch', x: 4, z: 10, faces: 'front' }, { id: 'porter', x: 5, z: 9, faces: 'left' },
      { id: 'inn', x: 6, z: 5, faces: 'front' }, { id: 'barkeep', x: 8, z: 5, faces: 'front' },
      { id: 'clerk', x: 11, z: 6, faces: 'front' }, { id: 'smith', x: 14, z: 5, faces: 'front' },
      { id: 'well', x: 19, z: 9, faces: 'front' }, { id: 'mum', x: 23, z: 5, faces: 'front' }, { id: 'law', x: 17, z: 6, faces: 'front' },
      { id: 'artist', x: 27, z: 6, faces: 'front' }, { id: 'washerwoman', x: 32, z: 5, faces: 'front' },
      { id: 'guard', x: 37, z: 8, faces: 'left' },
    ],
    start: { x: 1, z: 8, faces: 'right' },
  }
}
/** A cellar room: walls round it, and whoever's in the way standing by the way on. */
function cellar(id: string, floor: 1 | 2 | 3, wet: (x: number, z: number) => boolean): PlaceDesign {
  const by = { x: 20, z: 2 }
  const cells = field(24, 9, (x, z) => (z === 0 || z === 8 || x === 0 || x === 23 ? '#' : wet(x, z) ? 's' : 'f'))
  const up = { x: 1, z: 3, wide: 2, side: 'w' as const }, down = { x: 22, z: 3, wide: 2, side: 'e' as const }
  return {
    id, kit: 'kingdom', ground: indoors, cells, buildings: [],
    props: [
      { piece: 'barrel', x: 3.5, z: 6.5 }, { piece: 'barrel', x: 4.5, z: 6.5 }, { piece: 'shelf', x: 9, z: 1.5, solid: { w: 2, d: 1 } },
      { piece: 'lantern', x: 15.5, z: 1.5, solid: false }, { piece: 'crate', x: 20.5, z: 6.5 },
      ...(floor === 3 ? [{ piece: 'table', x: 6, z: 6.5, solid: { w: 2, d: 1 } } as PlaceProp] : []),
    ],
    doors: [
      floor === 1 ? { id: 'down', ...down, to: { place: 'cellar-2', door: 'up' } } : { id: 'up', ...up, to: { place: `cellar-${floor - 1}`, door: 'down' } },
      ...(floor === 2 ? [{ id: 'down', ...down, to: { place: 'cellar-3', door: 'up' } }] : []),
      ...(floor === 3 ? [{ id: 'out', ...down, to: { place: 'gate', door: 'below' } }] : []),
    ],
    spots: ({
      1: [{ id: 'ladder', x: 2, z: 2, faces: 'front' }, { id: 'tap', x: 7, z: 1, faces: 'front' }, { id: 'shift', ...by, faces: 'left' }, { id: 'nap', x: 12, z: 6, faces: 'front' }, { id: 'chest', x: 13, z: 6, faces: 'front' }],
      2: [{ id: 'ladder', x: 4, z: 1, faces: 'front' }, { id: 'plug', x: 6, z: 1, faces: 'front' }, { id: 'wade', ...by, faces: 'left' }],
      3: [{ id: 'kettle', x: 5, z: 5, faces: 'front' }, { id: 'eel', ...by, faces: 'left' }],
    } satisfies Record<1 | 2 | 3, PlaceSpot[]>)[floor],
    start: { x: 2, z: 4, faces: 'right' },
  }
}
/** The castle, its walls and its gate, from the lane the dungeon comes out in. */
function gate(): PlaceDesign {
  const cells = field(30, 12, (x, z) => (z < 6 || z > 10 ? 'h' : z >= 7 && z <= 9 ? 'r' : 'g'))
  return {
    id: 'gate', kit: 'kingdom', around: 'grass', ground: outdoors, cells,
    buildings: [
      { id: 'wall-west', x: 2, z: 0, w: 8, d: 4, storeys: 3, style: 'hall' },
      { id: 'keep', x: 10, z: 0, w: 8, d: 6, storeys: 4, door: 2, style: 'hall' },
      { id: 'wall-east', x: 18, z: 0, w: 8, d: 4, storeys: 3, style: 'hall' },
    ],
    props: [...hedges(cells, 11), { piece: 'banner', x: 11.5, z: 6.4, solid: false }, { piece: 'banner', x: 16.5, z: 6.4, solid: false }, { piece: 'arch', x: 14.5, z: 6.5, solid: false }],
    doors: [{ id: 'below', x: 0, z: 7, wide: 2, side: 'w', to: { place: 'cellar-3', door: 'out' } }],
    spots: [{ id: 'gate', x: 14, z: 7, faces: 'front' }, { id: 'bridge', x: 11, z: 8, faces: 'left' }],
    start: { x: 1, z: 8, faces: 'right' },
  }
}

/** What grows along each kingdom's roads: pines in the north, planters in the desert, and trees everywhere else. */
const GROWS: Readonly<Record<Kingdom, PlaceProp['piece']>> = { aldenmark: 'tree', corvenna: 'tree', sunreach: 'planter', northmarch: 'pine', sylvane: 'tree' }
/** Every place on a kingdom's road, given the hub street its first screen leaves from. Every road has the same places; each
 * kingdom's grows its own trees. */
export function roadPlaces(hub: string, kingdom: Kingdom = 'aldenmark'): PlaceDesign[] {
  const all = [road1(hub), road2(), road3(), town(), cellar('cellar-1', 1, (x) => x > 14 && x < 21), cellar('cellar-2', 2, () => true), cellar('cellar-3', 3, (x) => x > 8), gate()]
  return all.map((p) => ({ ...p, props: p.props.map((prop) => (prop.piece === 'tree' ? { ...prop, piece: GROWS[kingdom] } : prop)) }))
}
/** Which floor of the brewery a place is, if it's one. */
export const floorOf = (place: string): 1 | 2 | 3 | null => { const m = /^cellar-([123])$/.exec(place); return m ? (Number(m[1]) as 1 | 2 | 3) : null }
