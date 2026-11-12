// The kits uma-quest builds its world from (Q5's format; Q37): ChatGPT's forest kit from uma-art 2.23.0 (Q7, uma-platform
// P110), checked and handed to uma-stage, which loads its page once as a pixel texture (uma-platform ST1). The town kit
// stays the stand-in until Q15. Loading is lazy: the dungeon and the test room ask for it; a fight reads what's already
// loaded and falls back to the stand-in.
import forestAtlas from '@luismlorenzana/uma-art/kit-forest/atlas.json'
import forestUrl from '@luismlorenzana/uma-art/kit-forest/atlas.png?url'
import { checkedKit, loadKitPage, parseKitAtlas, type KitAtlas, type KitKind, type LoadedKit } from '@luismlorenzana/uma-stage'

export { loadedKit, standInKit, type KitKind, type LoadedKit } from '@luismlorenzana/uma-stage'

/** The forest kit's atlas, checked: a kit missing any role the builder needs is refused here, never drawn half. */
export const FOREST_KIT: KitAtlas = checkedKit(parseKitAtlas(forestAtlas), 'kit-forest')

/** The forest kit, loaded once; a page that fails to load leaves the stand-in in place. */
export function loadKit(kind: KitKind): Promise<LoadedKit | null> {
  return kind === 'town' ? Promise.resolve(null) : loadKitPage('biome', FOREST_KIT, forestUrl)
}
