// Uma Quest's own words, and the parts it's made of. Both are docs/look.md's.
import type { Extension, GameWords } from '@luismlorenzana/uma-engine/react'
import { lifeWith } from '@luismlorenzana/uma-life/react'
import title from './title/extension'

export const GAME = 'quest'

export const WORDS: GameWords = {
  title: 'Uma Quest',
  tagline: 'Five kingdoms, one crown, no plan',
  // What other people call the player, to their face as well: no "the".
  office: 'Crownbearer',
  askName: 'What name goes in the song?',
  askHeroine: 'Who do you go and find?',
  begin: 'New game',
  // Under her name, once a scene earns it. Never the bar's name: that's Life's to show.
  tiers: { met: 'You’ve met, loudly', friend: 'Friends', trusted: 'She trusts you', dating: 'Courting, and not quietly', 'true-love': 'Sworn to each other' },
}

// The battle adds itself with `battle/extension.tsx`. Nothing here changes for it.
const battle = import.meta.glob<{ default: Extension }>('./battle/extension.tsx', { eager: true })

/** Pictures drawn by code for whatever has no approved art yet, loaded once the game is open. */
const standIns: Extension = {
  id: 'stand-ins',
  layers: async (about) => {
    const [{ createStandIns }, { sketchLayer }] = await Promise.all([import('@luismlorenzana/uma-stand-in-art'), import('@luismlorenzana/uma-engine/sample')])
    // Whoever the library restricts is drawn as a friend and never more.
    const known = (id: string) => { const main = about.person(id)?.colour; return { ...(main && { theme: { main } }), courtshipRestricted: about.restrictsCourtship(id) } }
    return { art: [createStandIns({ game: GAME, known, backdrop: false }), sketchLayer(GAME)] }
  },
}

/** In order: the first that has a picture or a screen gives it. */
const world: Extension = {
  id: 'world',
  menu: [{ at: 'map', title: 'Map', path: 'world' }],
  screens: [{ path: 'world', title: 'Map', menu: false, load: () => import('./world/Map') }],
}
export const EXTENSIONS: readonly Extension[] = [title, lifeWith({ place: () => import('./world/Walk') }), world, ...Object.values(battle).map((file) => file.default), standIns]
