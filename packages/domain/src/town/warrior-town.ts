// The Warrior region's inner town (Q12, R13, CM22, CM23): where every account starts and chapter 1 opens. A raised
// terrace at the back with the inn and three houses, up a flight from the square, which holds the shop, a house, the well
// and the market stall; the south gate leads out to the world map. Built by Q5's builder from the town kit (the stand-in
// until ChatGPT's Q15). Generic: no names, no story.
import type { TownDesign } from '../world/design'

export const WARRIOR_TOWN: TownDesign = {
  id: 'warrior-1', region: 'warrior',
  cells: [
    '##############################',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#.............NN.............#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '##############..##############',
  ],
  heights: [
    '000000000000000000000000000000',
    '011111111111111111111111111110',
    '011111111111111111111111111110',
    '011111111111111111111111111110',
    '011111111111111111111111111110',
    '011111111111111111111111111110',
    '011111111111111111111111111110',
    '011111111111111111111111111110',
    '011111111111111111111111111110',
    '000000000000000000000000000000',
    '000000000000000000000000000000',
    '000000000000000000000000000000',
    '000000000000000000000000000000',
    '000000000000000000000000000000',
    '000000000000000000000000000000',
    '000000000000000000000000000000',
    '000000000000000000000000000000',
    '000000000000000000000000000000',
    '000000000000000000000000000000',
    '000000000000000000000000000000',
    '000000000000000000000000000000',
    '000000000000000000000000000000',
  ],
  buildings: [
    { id: 'inn', kind: 'inn', x: 2, z: 2, w: 6, d: 4, storeys: 2, door: 3 },
    { id: 'house-a', kind: 'house', x: 10, z: 2, w: 4, d: 3, storeys: 1, door: 1 },
    { id: 'house-b', kind: 'house', x: 17, z: 2, w: 4, d: 3, storeys: 2, door: 2 },
    { id: 'house-c', kind: 'house', x: 23, z: 2, w: 5, d: 4, storeys: 1, door: 2 },
    { id: 'shop', kind: 'shop', x: 3, z: 11, w: 5, d: 3, storeys: 1, door: 2 },
    { id: 'house-d', kind: 'house', x: 22, z: 11, w: 5, d: 3, storeys: 2, door: 1 },
  ],
  paths: [
    { id: 'square', points: [{ x: 9, z: 16 }, { x: 19, z: 16 }, { x: 19, z: 18 }, { x: 9, z: 18 }], loop: true },
    { id: 'terrace', points: [{ x: 9, z: 7 }, { x: 22, z: 7 }], loop: true },
  ],
  markers: [
    { kind: 'spawn', x: 14, z: 19 }, { kind: 'world-map', x: 14, z: 21 }, { kind: 'inn', x: 5, z: 7 }, { kind: 'shop', x: 5, z: 15 },
    { kind: 'chapter', x: 15, z: 13 },
  ],
  props: [
    { name: 'well', x: 11, z: 12 }, { name: 'stall-1', x: 9, z: 12 }, { name: 'lantern', x: 12, z: 8 }, { name: 'lantern', x: 17, z: 8 },
    { name: 'lantern', x: 10, z: 19 }, { name: 'lantern', x: 19, z: 19 }, { name: 'barrel', x: 27, z: 10 }, { name: 'barrel', x: 8, z: 14 },
    { name: 'tree-1', x: 1, z: 16 }, { name: 'tree-1', x: 28, z: 16 }, { name: 'tree-1', x: 1, z: 20 }, { name: 'tree-1', x: 28, z: 20 },
    { name: 'flower-box', x: 9, z: 6 }, { name: 'flower-box', x: 22, z: 6 }, { name: 'fence', x: 27, z: 7 }, { name: 'flower-box', x: 16, z: 10 },
  ],
}

/** The town's three townsfolk (UA10): where each stands or walks. */
export const WARRIOR_TOWNSFOLK = [
  { outfitId: 101401, stand: { x: 15, z: 13 } },
  { outfitId: 100103, path: 'square' },
  { outfitId: 109701, path: 'terrace' },
] as const
