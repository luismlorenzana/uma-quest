// Uma Quest's road, as one extension of the shared shell: its screen, and the fight a story scene opens.
import type { Extension } from './contracts'

export default {
  id: 'rpg',
  screens: [{ path: 'rpg', title: 'The road', load: () => import('./RpgScreen') }],
  battle: { load: () => import('./StoryBattle'), fights: { opening: 'first.aldenmark' } },
} satisfies Extension
