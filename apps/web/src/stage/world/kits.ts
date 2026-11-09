// The kits the world is built from (Q5's format; Q37): ChatGPT's forest kit from uma-art 2.23.0 (Q7, uma-platform P110),
// parsed by the domain's `parseKitAtlas` and loaded once as a texture, nearest filtering, no mipmaps, at one texel a
// device pixel like the sprites. The town kit stays the stand-in until Q15. Loading is lazy: the dungeon and the test
// room ask for it; a fight reads what's already loaded and falls back to the stand-in.
import { kitMissing, parseKitAtlas, type KitAtlas } from '@quest/domain'
import forestAtlas from '@luismlorenzana/uma-art/kit-forest/atlas.json'
import forestUrl from '@luismlorenzana/uma-art/kit-forest/atlas.png?url'
import { CanvasTexture, NearestFilter, SRGBColorSpace, TextureLoader, type Texture } from 'three'
import { drawStandInKit, standInKitAtlas } from './standInKit'

export type KitKind = 'biome' | 'town'
export interface LoadedKit { kit: KitAtlas; page: Texture }

/** The forest kit's atlas, checked: a kit missing any role the builder needs is refused here, never drawn half. */
export const FOREST_KIT: KitAtlas = (() => {
  const kit = parseKitAtlas(forestAtlas)
  const missing = kitMissing(kit)
  if (missing.length) throw new Error(`kit-forest is missing ${missing.join(', ')}`)
  return kit
})()

const pixel = <T extends Texture>(page: T): T => {
  page.magFilter = NearestFilter
  page.minFilter = NearestFilter
  page.generateMipmaps = false
  page.colorSpace = SRGBColorSpace
  return page
}

/** A kind's stand-in, drawn in code (Q5): the town until Q15, and the forest while its art loads or if it can't. */
export function standInKit(kind: KitKind): LoadedKit {
  const kit = standInKitAtlas(kind)
  return { kit, page: pixel(new CanvasTexture(drawStandInKit(kit))) }
}

const loaded = new Map<KitKind, LoadedKit>()
let forest: Promise<LoadedKit> | null = null

/** The forest kit, loaded once; a page that fails to load leaves the stand-in in place. */
export function loadKit(kind: KitKind): Promise<LoadedKit | null> {
  if (kind === 'town') return Promise.resolve(null)
  forest ??= new TextureLoader().loadAsync(forestUrl).then((texture) => {
    const made = { kit: FOREST_KIT, page: pixel(texture) }
    loaded.set('biome', made)
    return made
  })
  return forest.catch(() => null)
}

/** The kit already loaded for a kind, or null (a fight builds its battle set from it, else the stand-in). */
export const loadedKit = (kind: KitKind): LoadedKit | null => loaded.get(kind) ?? null
