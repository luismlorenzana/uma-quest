// docs/world.md. Life supplies the ids and the day's company. The kit measures a tile in metres.
import { MAPS, type Area } from '@luismlorenzana/uma-life'
// Quest's own areas are on Life's map before the streets are drawn from it.
import './capitals'
import type { PlaceDesign, PlaceProp } from '@luismlorenzana/uma-stage/place'

const ground = {
  p: { floor: 'path' }, r: { floor: 'road' }, g: { floor: 'grass' }, w: { floor: 'water', blocks: true },
  f: { floor: 'floor' }, c: { floor: 'rug' }, t: { floor: 'tiles' },
} as const

function room(id: string, street: string, seat: boolean): PlaceDesign {
  return {
    id, kit: 'kingdom', ground,
    cells: [
      '##############',
      '#ffffffffffff#',
      '#ffffccccffff#',
      '#ffffccccffff#',
      '#ffffccccffff#',
      '#ffffccccffff#',
      '#ffffccccffff#',
      '#ffffffffffff#',
      '######ff######',
    ],
    start: { x: 6, z: 6, faces: 'back' },
    buildings: [],
    props: [
      { piece: seat ? 'desk' : 'counter', x: 3, z: 3.5, solid: { w: 2, d: 1 } },
      { piece: 'shelf', x: 3, z: 1.5, solid: { w: 2, d: 1 } },
      { piece: 'table', x: 10, z: 4.5, solid: { w: 2, d: 1 } },
      { piece: 'lantern', x: 10, z: 4.5, y: .8, solid: false },
      { piece: 'plant', x: 12.5, z: 1.5 }, { piece: seat ? 'banner' : 'bed', x: 11.5, z: 2 },
      { piece: 'chair', x: 8.5, z: 4.5, turn: 90 },
    ],
    doors: [{ id: 'exit', x: 6, z: 8, wide: 2, side: 's', to: { place: street, door: id } }],
    spots: [{ id, x: 3, z: 2, faces: 'front' }, { id: 'guest', x: 10, z: 5, faces: 'back' }],
  }
}

function square(area: Area, index: number): PlaceDesign[] {
  const hub = index === 0, water = hub || index === 2
  const inside = area.spots.filter(s => s.indoors)
  const rooms = inside.map(s => room(s.id, area.id, false))
  if (hub) rooms.push(room('seat', area.id, true))
  const cells = Array.from({ length: hub ? 25 : 19 }, (_, z) => {
    if (z < 7) return 'pppppppppppppppppppppppppppp'
    if (hub && z === 10) return 'ggggNNppppttttttttppppppgggg'
    if (z < 12) return 'ggggppppppttttttttppppppgggg'
    if (z < 14) return 'rrrrrrrrrrrrrrrrrrrrrrrrrrrr'
    if (!water) return 'ggggggggggggppppgggggggggggg'
    if (z < 16) return 'pppppppppppppppppppppppppppp'
    if (z < 19) return 'wwwwwwwwwwwwppppwwwwwwwwwwww'
    if (z >= 21 && z < 24) return 'wwwwwwggggggggggwwwwwwwwwwww'
    return 'w'.repeat(28)
  })
  const props: PlaceProp[] = [
    { piece: 'lamp', x: 9.5, z: 7.5 }, { piece: 'lamp', x: 18.5, z: 7.5 },
    { piece: 'bench', x: 8, z: 11.5, solid: { w: 2, d: 1 } },
    { piece: 'tree', x: 2.5, z: 9.5 }, { piece: 'flowers', x: 3.5, z: 10.5, solid: false },
    { piece: 'banner', x: 12.5, z: 6.4 }, { piece: 'banner', x: 17.5, z: 6.4 },
    { piece: 'stall', x: 20.5, z: 9, solid: { w: 3, d: 2 } },
    { piece: 'crate', x: 22.5, z: 10.5 }, { piece: 'barrel', x: 23.5, z: 10.5 },
  ]
  if (hub) {
    for (const x of [6, 10, 18, 22]) props.push({ piece: 'stall', x, z: 15, solid: { w: 2, d: 2 } })
    props.push({ piece: 'rail', x: 11, z: 16 }, { piece: 'rail', x: 17, z: 16 })
  } else if (index === 1) {
    props.push({ piece: 'fountain', x: 14.5, z: 9.5, solid: { w: 3, d: 3 } })
    for (const x of [6, 8, 10]) props.push({ piece: 'crate', x, z: 15.5 })
  } else if (water) {
    for (const x of [4, 8, 18, 22]) props.push({ piece: 'barrel', x, z: 15.5 })
  } else {
    for (const x of [3, 7, 20, 24]) props.push({ piece: 'tree', x, z: 16 })
  }
  const street: PlaceDesign = {
    id: area.id, kit: 'kingdom', around: water ? 'water' : 'grass', ground, cells, props,
    ...(hub && { heights: cells.map((_, z) => z < 10 ? '1111111111000000000000000000' : '0'.repeat(28)) }),
    buildings: [
      ...rooms.map(({ id }, i) => ({ id, x: 2 + i * 10, z: 0, w: 8, d: 6, storeys: 2, door: 1, style: id === 'seat' ? 'hall' : 'shop' })),
      // Three rooms take the tower's place.
      ...(rooms.length < 3 ? [{ id: 'tower', x: 22, z: 0, w: 6, d: 6, storeys: index === 3 ? 4 : 2 }] : []),
      ...(water ? [{ id: 'sheds', x: -6, z: 7, w: 6, d: 6, storeys: 1 }] : []),
      ...(hub ? [{ id: 'islet', x: 7, z: 21, w: 6, d: 2, storeys: 2, style: 'hall' }] : []),
    ],
    doors: rooms.map(({ id }, i) => ({ id, x: 4 + i * 10, z: 6, wide: 2, side: 'n', to: { place: id, door: 'exit' } })),
    // Keep the nearest sign clear of the date ribbon, even with a long destination name.
    start: { x: 5, z: 8, faces: 'back' },
    spots: area.spots.filter(s => !s.indoors).map(({ id }, i) => ({ id, x: [14, 20, 11][i]!, z: [16, 10, 8][i]!, faces: 'front' })),
  }
  return [street, ...rooms]
}

export const stops = MAPS.quest.areas.map(square)
