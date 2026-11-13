// The kits uma-quest builds its world from (Q5's format; Q37, Q38): from uma-art 2.28.0, each checked and handed to
// uma-stage, which loads its page once as a pixel texture (uma-platform ST1). The forest is ChatGPT's (Q7, P110), the
// Warrior town too (Q15, P111). Loading is lazy: a screen asks for its kit; a fight reads what's already loaded and falls
// back to the stand-in.
import forestAtlas from '@luismlorenzana/uma-art/kit-forest/atlas.json'
import forestUrl from '@luismlorenzana/uma-art/kit-forest/atlas.png?url'
import warriorTownAtlas from '@luismlorenzana/uma-art/kit-town-warrior/atlas.json'
import warriorTownUrl from '@luismlorenzana/uma-art/kit-town-warrior/atlas.png?url'
import { checkedKit, loadKitPage, parseKitAtlas, type KitAtlas, type KitKind, type LoadedKit } from '@luismlorenzana/uma-stage'

export { loadedKit, standInKit, type KitKind, type LoadedKit } from '@luismlorenzana/uma-stage'

/** The forest kit's atlas, checked: a kit missing any role the builder needs is refused here, never drawn half. */
export const FOREST_KIT: KitAtlas = checkedKit(parseKitAtlas(forestAtlas), 'kit-forest')
/** The Warrior region's town kit (Q15, Q38), checked the same way; the Hub uses it too (SP5). */
export const WARRIOR_TOWN_KIT: KitAtlas = checkedKit(parseKitAtlas(warriorTownAtlas), 'kit-town-warrior')

/** A kind's kit, loaded once; a page that fails to load leaves the stand-in in place. */
export function loadKit(kind: KitKind): Promise<LoadedKit | null> {
  if (kind === 'town') return loadKitPage('town', WARRIOR_TOWN_KIT, warriorTownUrl)
  if (kind === 'biome') return loadKitPage('biome', FOREST_KIT, forestUrl)
  return Promise.resolve(null)
}

/** A kit within `ms`, or null: a screen that must build once waits this long for its page, then builds on the stand-in. */
export function kitWithin(kind: KitKind, ms: number): Promise<LoadedKit | null> {
  return Promise.race([loadKit(kind).catch(() => null), new Promise<null>((done) => setTimeout(() => done(null), ms))])
}
