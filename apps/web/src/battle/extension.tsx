// Uma Quest's battles, as the shell finds them: the rules and their slice of the save, loaded as the game opens, and the fight a
// story scene opens. `settings.ts` picks this file up by itself.
import type { Extension } from '@luismlorenzana/uma-engine/react'

export default {
  id: 'rpg',
  module: () => import('@quest/rules/battle').then((m) => m.rpg),
  screens: [{ path: 'rpg', title: 'The road', menu: false, load: () => import('./RpgScreen') }],
  // A five's road, once its party chat is played (docs/road.md). The hub's square has a way out to it too.
  menu: [{ at: 'map', title: 'Road', path: 'rpg/road' }],
  // How she fights, on her page (uma-platform's pillars call U1, as the Farm has it).
  heroineTabs: [{ id: 'battle', title: 'Battle', load: () => import('./HerBattle') }],
  // The story's word is passed on as it is: which street her opening's on depends on who she is (`encounterFor`).
  battle: { load: () => import('./StoryBattle') },
} satisfies Extension
