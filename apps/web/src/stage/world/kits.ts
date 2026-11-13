// The kits uma-quest builds its world from (Q5's format; Q37, Q38): from uma-art 2.28.0, each checked and handed to
// uma-stage, which loads its page once as a pixel texture (uma-platform ST1). The forest is ChatGPT's (Q7, P110), the
// Warrior town too (Q15, P111). Loading is lazy: a screen asks for its kit; a fight reads what's already loaded and falls
// back to the stand-in.
import forestAtlas from '@luismlorenzana/uma-art/kit-forest/atlas.json'
import forestUrl from '@luismlorenzana/uma-art/kit-forest/atlas.png?url'
import warriorTownAtlas from '@luismlorenzana/uma-art/kit-town-warrior/atlas.json'
import warriorTownUrl from '@luismlorenzana/uma-art/kit-town-warrior/atlas.png?url'
import meadowAtlas from '@luismlorenzana/uma-art/kit-meadow/atlas.json'
import meadowUrl from '@luismlorenzana/uma-art/kit-meadow/atlas.png?url'
import ruinsAtlas from '@luismlorenzana/uma-art/kit-ruins/atlas.json'
import ruinsUrl from '@luismlorenzana/uma-art/kit-ruins/atlas.png?url'
import marshAtlas from '@luismlorenzana/uma-art/kit-marsh/atlas.json'
import marshUrl from '@luismlorenzana/uma-art/kit-marsh/atlas.png?url'
import coastAtlas from '@luismlorenzana/uma-art/kit-coast/atlas.json'
import coastUrl from '@luismlorenzana/uma-art/kit-coast/atlas.png?url'
import spellbladeTownAtlas from '@luismlorenzana/uma-art/kit-town-spellblade/atlas.json'
import spellbladeTownUrl from '@luismlorenzana/uma-art/kit-town-spellblade/atlas.png?url'
import mageTownAtlas from '@luismlorenzana/uma-art/kit-town-mage/atlas.json'
import mageTownUrl from '@luismlorenzana/uma-art/kit-town-mage/atlas.png?url'
import summonerTownAtlas from '@luismlorenzana/uma-art/kit-town-summoner/atlas.json'
import summonerTownUrl from '@luismlorenzana/uma-art/kit-town-summoner/atlas.png?url'
import healerTownAtlas from '@luismlorenzana/uma-art/kit-town-healer/atlas.json'
import healerTownUrl from '@luismlorenzana/uma-art/kit-town-healer/atlas.png?url'
import type { DungeonBiome } from '@quest/domain'
import { checkedKit, loadKitPage, parseKitAtlas, type KitAtlas, type KitKind, type LoadedKit } from '@luismlorenzana/uma-stage'

export { loadedKit, standInKit, type KitKind, type LoadedKit } from '@luismlorenzana/uma-stage'

/** The forest kit's atlas, checked: a kit missing any role the builder needs is refused here, never drawn half. */
export const FOREST_KIT: KitAtlas = checkedKit(parseKitAtlas(forestAtlas), 'kit-forest')
/** The Warrior region's town kit (Q15, Q38), checked the same way; the Hub uses it too (SP5). */
export const WARRIOR_TOWN_KIT: KitAtlas = checkedKit(parseKitAtlas(warriorTownAtlas), 'kit-town-warrior')

/** Band 1's biome kits (Q33, drawn in code; Q24): each dungeon builds on its biome's, checked like the forest's. */
export const BIOME_KITS: Readonly<Record<DungeonBiome, { kit: KitAtlas; url: string }>> = {
  forest: { kit: FOREST_KIT, url: forestUrl },
  meadow: { kit: checkedKit(parseKitAtlas(meadowAtlas), 'kit-meadow'), url: meadowUrl },
  ruins: { kit: checkedKit(parseKitAtlas(ruinsAtlas), 'kit-ruins'), url: ruinsUrl },
  marsh: { kit: checkedKit(parseKitAtlas(marshAtlas), 'kit-marsh'), url: marshUrl },
  coast: { kit: checkedKit(parseKitAtlas(coastAtlas), 'kit-coast'), url: coastUrl },
}

/** A dungeon's biome kit, loaded as the stage's biome kit (its floors and its fights' battle set). */
export function loadBiomeKit(biome: DungeonBiome): Promise<LoadedKit | null> {
  const b = BIOME_KITS[biome]
  return loadKitPage('biome', b.kit, b.url)
}

/** Each region's town kit (Q15's Warrior kit, painted; Q32's four, drawn in code; Q23): the Hub uses the Warrior's (SP5). */
export const TOWN_KITS: Readonly<Record<'warrior' | 'spellblade' | 'mage' | 'summoner' | 'healer', { kit: KitAtlas; url: string }>> = {
  warrior: { kit: WARRIOR_TOWN_KIT, url: warriorTownUrl },
  spellblade: { kit: checkedKit(parseKitAtlas(spellbladeTownAtlas), 'kit-town-spellblade'), url: spellbladeTownUrl },
  mage: { kit: checkedKit(parseKitAtlas(mageTownAtlas), 'kit-town-mage'), url: mageTownUrl },
  summoner: { kit: checkedKit(parseKitAtlas(summonerTownAtlas), 'kit-town-summoner'), url: summonerTownUrl },
  healer: { kit: checkedKit(parseKitAtlas(healerTownAtlas), 'kit-town-healer'), url: healerTownUrl },
}

/** A town's region kit within `ms`, or null: the town waits this long, then builds once (on the stand-in if it's late). */
export function townKitWithin(region: keyof typeof TOWN_KITS, ms: number): Promise<LoadedKit | null> {
  const t = TOWN_KITS[region]
  return Promise.race([loadKitPage('town', t.kit, t.url).catch(() => null), new Promise<null>((done) => setTimeout(() => done(null), ms))])
}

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
