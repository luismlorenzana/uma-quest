// Who's standing on the road, drawn: the five and the townsfolk from Stand-in Art's sprite sets, the foes as the fight draws them,
// and the things you can touch as a plain card with a picture on it. A published set comes through the same door.
import { cardFigure, setFigure, type PlaceFigure } from '@luismlorenzana/uma-stage/place'
import { foeRequest } from '../battle/stage/fighters'
import type { Thing, Who } from './cast'

const COLOURS: Readonly<Record<Thing, readonly [string, string]>> = {
  pie: ['#c8843a', '#f4d27a'], chest: ['#6b4423', '#e0ab4f'], fire: ['#d9541e', '#ffd36b'], inn: ['#7a3b2e', '#f2e2c4'], well: ['#5b6670', '#9fd3e8'],
  hatch: ['#4a3520', '#a8814f'], ladder: ['#8a6a3c', '#d8b27a'], tap: ['#8c8f93', '#e3c25a'], plug: ['#4b4f55', '#b9a06a'], kettle: ['#b26a2e', '#f1b35a'], gate: ['#4d4a5e', '#d7c08a'],
  law: ['#6b2a33', '#f4e6c8'],
}
/** A small square picture: two colours and a shape, enough to tell a pie from a ladder. */
function picture(thing: Thing): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = c.height = 64
  if (!g) return c
  const [dark, light] = COLOURS[thing]
  g.fillStyle = dark; g.fillRect(8, 20, 48, 36)
  g.fillStyle = light
  if (thing === 'ladder' || thing === 'gate') for (let y = 24; y < 56; y += 8) g.fillRect(12, y, 40, 3)
  else if (thing === 'fire' || thing === 'kettle') { g.beginPath(); g.arc(32, 30, 14, 0, Math.PI * 2); g.fill() }
  else g.fillRect(14, 26, 36, 10)
  return c
}
type Sprites = typeof import('@luismlorenzana/uma-stand-in-art/sprites')
let sprites: Promise<Sprites> | null = null
const load = () => (sprites ??= import('@luismlorenzana/uma-stand-in-art/sprites'))

/** Somebody on the road, by who she is. `colour` is a Heroine's own, from the pack. */
export async function figureOf(who: Who | { kind: 'heroine'; id: string; colour?: string | undefined }): Promise<PlaceFigure> {
  if (who.kind === 'thing') return cardFigure(picture(who.thing))
  const { loadStandInSet } = await load()
  if (who.kind === 'heroine') return setFigure(loadStandInSet('cast', { game: 'quest', subject: who.id, actions: 'townsfolk', ...(who.colour && { theme: { main: who.colour.replace('#', '') } }) }))
  if (who.kind === 'person') return setFigure(loadStandInSet('cast', { game: 'quest', subject: `townsfolk-${who.person}`, actions: 'townsfolk', people: 'uma' }))
  return setFigure(loadStandInSet('foe', { ...foeRequest({ id: who.fight, look: who.look, power: who.power, slot: null }), actions: 'townsfolk' }))
}
