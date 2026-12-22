import { createHash } from 'node:crypto'
import { QUEST_OUTFITS } from '@quest/domain/quest-art'
import { parseWardrobeIndex, QUEST_WARDROBE_INDEX } from '@quest/domain/quest-wardrobe'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { readWardrobes, visibleWardrobes } from './catalog'
import { WardrobeGallery } from './Wardrobes'

const frame = (actor: string, key: string) => {
  const sha256 = createHash('sha256').update(actor + '/' + key).digest('hex')
  return { sha256, path: `concord-art/files/${sha256}.png`, bytes: 16, width: 120, height: 192 }
}
const fixture = (id: string, name: string, board: string) =>
  ({ id, name, board, looks: Object.fromEntries(QUEST_OUTFITS.map(key => [key, frame(id, key)])) })
const source = { schema: 2, kind: 'quest-wardrobe', rosterRevision: 2,
  actors: [fixture('soul-00000000-0000-4000-8000-000000000001', 'Reed', 'group-1'),
    fixture('soul-00000000-0000-4000-8000-000000000002', 'Linen', 'group-3')] }

describe('the Quest wardrobe album', () => {
  it('loads a signed catalog and exposes all actor names and ten stable outfit choices without bulk image requests', async () => {
    const pack = vi.fn(async () => new TextEncoder().encode(JSON.stringify(source)))
    const catalog = await readWardrobes({ pack })
    expect(pack.mock.calls).toEqual([[QUEST_WARDROBE_INDEX]])
    expect(visibleWardrobes(catalog.actors, 'group-3', ' Lin ')).toEqual([catalog.actors[1]])
    const selected = catalog.actors[1]!.looks['night-ball']
    expect(selected.path).toBe('concord-art/files/' + selected.sha256 + '.png')
    const html = renderToStaticMarkup(<WardrobeGallery catalog={catalog} />)
    expect(html).toContain('2 of 2 wardrobes')
    expect(html).toContain('>Linen<')
    for (const key of QUEST_OUTFITS) expect(html).toContain(`value="${key}"`)
    expect(html).not.toContain('<img')
  })

  it('refuses legacy routes, a missing slot and duplicated media', () => {
    const [first, second] = source.actors
    const wrong = { ...first!.looks.spring!, path: first!.looks.spring!.path.replace('concord-art/files/', 'uma-quest/uma/base-art/images/') }
    expect(() => parseWardrobeIndex({ ...source, actors: [{ ...first, looks: { ...first!.looks, spring: wrong } }] })).toThrow()
    const { fall: _, ...partial } = first!.looks
    expect(() => parseWardrobeIndex({ ...source, actors: [{ ...first, looks: partial }] })).toThrow()
    expect(() => parseWardrobeIndex({ ...source, actors: [first, { ...second, looks: first!.looks }] })).toThrow()
  })
})
