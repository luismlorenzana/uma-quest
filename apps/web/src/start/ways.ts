// Each Way's colour, for cards, bars and silhouettes (the design's palette).
import type { Way } from '@quest/domain'

export const WAY_COLOR: Readonly<Record<Way, string>> = {
  warrior: '#c9873a', spellblade: '#4f9bd9', mage: '#9a6ad6', summoner: '#4fae7a', healer: '#d9617a',
}
