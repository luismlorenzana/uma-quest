import { createHash } from 'node:crypto'
import { QUEST_OUTFITS } from '@quest/domain/quest-art'
import { parseWardrobeIndex, QUEST_WARDROBE_INDEX } from '@quest/domain/quest-wardrobe'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { readWardrobes, visibleWardrobes, wardrobeFrame } from './catalog'
import { WardrobeGallery } from './Wardrobes'

const frame = (actor: string, key: string) => {
  const sha256 = createHash('sha256').update(actor + '/' + key).digest('hex')
  return { sha256, path: `uma-quest/human/base-art/images/${actor}-${key}.${sha256.slice(0, 16)}.png`, bytes: 16, width: 120, height: 192 }
}
const fixture = (id: string, name: string, board: string) =>
  ({ id, name, board, looks: Object.fromEntries(QUEST_OUTFITS.map(key => [key, frame(id, key)])) })
const source = { schema: 1, kind: 'quest-wardrobe', rankerRevision: 4,
  actors: [fixture('reed', 'Reed', 'uma'), fixture('linen', 'Linen', 'hsr')] }

describe('the Quest wardrobe album', () => {
  it('loads a signed catalog and exposes all actor names and ten stable outfit choices without bulk image requests', async () => {
    const pack = vi.fn(async () => new TextEncoder().encode(JSON.stringify(source)))
    const catalog = await readWardrobes({ pack })
    expect(pack.mock.calls).toEqual([[QUEST_WARDROBE_INDEX]])
    expect(visibleWardrobes(catalog.actors, 'hsr', ' Lin ')).toEqual([catalog.actors[1]])
    const selected = catalog.actors[1]!.looks['night-ball']
    expect(wardrobeFrame(selected)).toEqual({ ...selected, path: 'concord-art/files/' + selected.sha256 + '.png' })
    const html = renderToStaticMarkup(<WardrobeGallery catalog={catalog} />)
    expect(html).toContain('2 of 2 wardrobes')
    expect(html).toContain('>Linen<')
    for (const key of QUEST_OUTFITS) expect(html).toContain(`value="${key}"`)
    expect(html).not.toContain('<img')
  })

  it('refuses a different world, a missing slot and duplicated media', () => {
    const [first, second] = source.actors
    const wrong = { ...first!.looks.spring!, path: first!.looks.spring!.path.replace('uma-quest', 'uma-farm') }
    expect(() => parseWardrobeIndex({ ...source, actors: [{ ...first, looks: { ...first!.looks, spring: wrong } }] })).toThrow()
    const { fall: _, ...partial } = first!.looks
    expect(() => parseWardrobeIndex({ ...source, actors: [{ ...first, looks: partial }] })).toThrow()
    expect(() => parseWardrobeIndex({ ...source, actors: [first, { ...second, looks: first!.looks }] })).toThrow()
  })
})
