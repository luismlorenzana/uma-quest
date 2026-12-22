import { describe, expect, it } from 'vitest'
import { PACK_ALLOW } from './app.module'

const allowed = (path: string) => PACK_ALLOW.some(rule => typeof rule === 'string'
  ? rule === path : new RegExp('^' + rule.source + '$').test(path))
const digest = 'a1b2c3d4e5f6a7b8'.repeat(4)

describe('the private content allowlist', () => {
  it('serves the canon wardrobe, approved pictures and the Elarion release', () => {
    for (const path of ['wardrobe/canon-index.json', 'elarion/canon-roster-v2.json',
      'concord-art/files/' + digest + '.webp', 'elarion/canon/index.json',
      'elarion/releases/orchard-v1.' + digest + '.json', 'elarion/files/campaign.' + digest + '.json',
      'elarion/files/presentation.' + digest + '.json', 'elarion/art/asset.' + digest + '.png']) {
      expect(allowed(path), path).toBe(true)
    }
  })

  it('rejects old source routes and paths outside the installed releases', () => {
    for (const path of ['wardrobe/index.json', 'wardrobe/owner-private/index.json', 'concord-art/index.json',
      'elarion/index.json', 'traveler-keys/index.json', 'story/index.json', 'art/universes/high-fantasy/index.json',
      'concord-art/files/' + digest.slice(0, 16) + '.png', 'elarion/art/asset.' + digest + '.svg',
      'elarion/files/notes.' + digest + '.json', 'stories/tags.json']) {
      expect(allowed(path), path).toBe(false)
    }
  })
})
