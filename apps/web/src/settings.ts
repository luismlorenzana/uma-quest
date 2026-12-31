// Uma Quest's own words, and the parts it's made of. Both are docs/look.md's.
// Quest's own Vow pace, passed to Life before the first day (docs/life.md).
import './world/vow'
import './world/capitals'
import { useGame, type Extension, type GameWords } from '@luismlorenzana/uma-engine/react'
import { lifeWith } from '@luismlorenzana/uma-life/react'
import { createElement } from 'react'
import title from './title/extension'

export const GAME = 'quest'

export const WORDS: GameWords = {
  title: 'Uma Quest',
  tagline: 'Five kingdoms, one crown, no plan',
  // What other people call the player, to their face as well: no "the".
  office: 'Crownbearer',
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
    const known = (id: string) => {
      const main = about.person(id)?.colour
      return main ? { theme: { main } } : {}
    }
    return { art: [createStandIns({ game: GAME, known, backdrop: false }), sketchLayer(GAME)] }
  },
}

const life = lifeWith({ place: () => import('./world/Walk') })
const chapters: Extension = {
  id: 'chapters',
  menu: [{ at: 'record', title: 'Chapters', path: 'chapters' }],
  screens: [{ path: 'chapters', title: 'Chapters', menu: false, load: () => import('./chapters/Chapters') }],
  heroineTabs: [
    { id: 'chapter', title: 'Chapter', load: () => import('./chapters/Chapters').then(m => ({ default: m.HerChapter })) },
    { id: 'date', title: 'Date', load: () => import('./world/DateVisit') },
  ],
}

const world: Extension = {
  id: 'world',
  module: () => import('./world/year').then(m => m.clock),
  menu: [{ at: 'map', title: 'Map', path: 'world' }, { at: 'more', title: 'Week', path: 'week' }],
  screens: [
    { path: 'world', title: 'Map', menu: false, load: () => import('./world/Map') },
    { path: 'week', title: 'Week', menu: false, load: () => import('./world/Week') },
    { path: 'realm', title: 'The Crown’s table', menu: false, load: () => import('./world/Realm') },
  ],
}
const days: Extension = {
  ...life,
  screens: life.screens!.map(screen => screen.home ? {
    ...screen,
    load: async () => {
      const [{ default: Day }, { Together }, { PlanYear }, { FirstVisit }] = await Promise.all([
        screen.load(), import('./chapters/Chapters'), import('./world/PlanYear'), import('./world/DateVisit'),
      ])
      return { default: function QuestDay() {
        const { path } = useGame()
        return createElement(Together, { children: createElement(PlanYear, null,
          createElement(FirstVisit, { key: path.startsWith('life/visit/') ? path : 'day', children: createElement(Day) })) })
      } }
    },
  } : screen),
}

/** In order: the first that has a picture or a screen gives it. */
/** The kingdom's stores: Life's shared stores engine with Quest's numbers (docs/upkeep.md). */
const kingdom: Extension = { id: 'stores', module: () => import('@quest/rules/battle').then(m => m.kingdom) }
export const EXTENSIONS: readonly Extension[] = [title, days, chapters, world, kingdom, ...Object.values(battle).map((file) => file.default), standIns]
