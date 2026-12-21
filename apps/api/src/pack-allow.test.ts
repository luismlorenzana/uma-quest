import { describe, expect, it } from 'vitest'
import { PACK_ALLOW } from './app.module'

const allowed = (path: string) => PACK_ALLOW.some((rule) => (typeof rule === 'string' ? rule === path : new RegExp(`^${rule.source}$`).test(path)))
const h = 'a1b2c3d4e5f6a7b8'

describe('the private content allowlist', () => {
  it('serves the key pack and the story pack, and the independent Elarion namespace', () => {
    for (const ok of ['traveler-keys/index.json', `traveler-keys/sets/106801.${h}.json`, 'story/index.json', `story/cast.${h}.json`, `story/opening.${h}.json`,
      `story/world.${h}.json`, `story/chapters/1068-1.${h}.json`]) expect(allowed(ok), ok).toBe(true)
    const digest = h.repeat(4)
    for (const ok of ['wardrobe/index.json', 'concord-art/index.json', `concord-art/files/${digest}.webp`, 'elarion/index.json', 'elarion/canon/index.json', `elarion/releases/orchard-v1.${digest}.json`, `elarion/files/campaign.${digest}.json`, `elarion/files/presentation.${digest}.json`,
      `elarion/art/field-set.${digest}.json`, `elarion/art/field-page.${digest}.webp`]) {
      expect(allowed(ok), ok).toBe(true)
    }
    for (const no of ['concord-art/private/index.json', `concord-art/files/${h}.png`, 'art/universes/high-fantasy/index.json', 'elarion/campaign.json', `elarion/art/field-page.${h}.webp`, `elarion/art/field-page.${digest}.svg`, `elarion/releases/orchard-v1.${h}.json`, `elarion/files/notes.${digest}.json`,'story/cast.json', `story/notes.${h}.json`, `story/chapters/../x.${h}.json`, 'stories/tags.json', `bibles/1068.${h}.json`, 'story/']) {
      expect(allowed(no), no).toBe(false)
    }
    expect(allowed('wardrobe/owner-private/index.json')).toBe(false)
  })
})
