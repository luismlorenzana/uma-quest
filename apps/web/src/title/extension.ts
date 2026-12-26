// The title's picture, and the one behind a new game: scripts/title-picture.mjs draws it (docs/look.md).
import type { Extension } from '@luismlorenzana/uma-engine/react'
import market from './market.webp'

export default {
  id: 'title',
  art: [{
    source: 'authored',
    // The crown stays in sight however a screen crops it.
    find: (_key, slot) => (slot.kind === 'splash' && slot.subject === 'title' ? { url: market, width: 1672, height: 941, focus: [0.72, 0.6] } : undefined),
  }],
} satisfies Extension
