// Uma Quest's RPG in /next: one extension, opened at /next/rpg. The shell finds this file; nothing here edits it.
import type { Extension } from './contracts'

export default {
  id: 'rpg',
  screens: [{ path: 'rpg', title: 'The road', load: () => import('./RpgScreen') }],
  battle: { load: () => import('./StoryBattle'), fights: { opening: 'first.aldenmark' } },
} satisfies Extension
