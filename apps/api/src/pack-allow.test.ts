import { describe, expect, it } from 'vitest'
import { PACK_ALLOW } from './app.module'

const allowed = (path: string) => PACK_ALLOW.some((rule) => (typeof rule === 'string' ? rule === path : new RegExp(`^${rule.source}$`).test(path)))
const h = 'a1b2c3d4e5f6a7b8'

describe('the private content allowlist', () => {
  it('serves the key pack and the story pack, hash-named, and nothing else', () => {
    for (const ok of ['traveler-keys/index.json', `traveler-keys/sets/106801.${h}.json`, 'story/index.json', `story/cast.${h}.json`, `story/opening.${h}.json`,
      `story/world.${h}.json`, `story/chapters/1068-1.${h}.json`]) expect(allowed(ok), ok).toBe(true)
    for (const no of ['story/cast.json', `story/notes.${h}.json`, `story/chapters/../x.${h}.json`, 'stories/tags.json', `bibles/1068.${h}.json`, 'story/']) {
      expect(allowed(no), no).toBe(false)
    }
  })
})
