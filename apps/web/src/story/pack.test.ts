import { describe, expect, it } from 'vitest'
import { castOf, openingOf, placeNameOf, readStoryPack, type PackFiles } from './pack'

const enc = (v: unknown) => new TextEncoder().encode(JSON.stringify(v))
const hash = (c: string) => c.repeat(64)
const f = (path: string, c: string) => ({ path: path.replace('H', hash(c).slice(0, 16)), bytes: 10, sha256: hash(c) })

/** A pack in memory: paths to contents; a missing path answers 404, like the server. */
function files(content: Record<string, unknown>): PackFiles {
  return { pack: async (path) => { if (!(path in content)) throw new Error('404 not found'); return enc(content[path]) } }
}

describe('the story pack at run time (Q62)', () => {
  it('keeps every placeholder when no pack is published, with no problem to report', async () => {
    const s = await readStoryPack(files({}))
    expect(s.index).toBeNull()
    expect(s.problems).toEqual([])
    expect(castOf(s)).toHaveLength(10)
    expect(openingOf(s).scenes[0]!.steps[0]).toMatchObject({ kind: 'narrate' })
    expect(placeNameOf(s, 'warrior-1')).toBe('Warrior town')
  })

  it('fills each slot that lands and reads, and skips what doesn\'t', async () => {
    const cast = f('story/cast.H.json', 'a'), opening = f('story/opening.H.json', 'b'), world = f('story/world.H.json', 'c')
    const s = await readStoryPack(files({
      'story/index.json': { schema: 1, builtAt: '2026-11-13', cast, opening, world },
      [cast.path]: [{ outfitId: 106801, way: 'warrior' }, { outfitId: 5, way: 'bard' }],
      [opening.path]: { scenes: [{ steps: [{ t: 'narrate', text: 'Hello.' }] }] },
      [world.path]: 'not names',
    }))
    expect(castOf(s).map((e) => e.outfitId)).toEqual([106801])
    expect(openingOf(s).scenes[0]!.steps).toEqual([{ kind: 'narrate', text: 'Hello.' }])
    expect(placeNameOf(s, 'warrior-1')).toBe('Warrior town')
    expect(s.problems.map((p) => p.file)).toEqual([cast.path, world.path])
  })

  it('reports an unreadable index and a file that won\'t load, and still plays on placeholders', async () => {
    expect((await readStoryPack(files({ 'story/index.json': { schema: 9 } }))).problems[0]!.problem).toMatch(/not a story index/)
    const cast = f('story/cast.H.json', 'a')
    const s = await readStoryPack(files({ 'story/index.json': { schema: 1, builtAt: 'x', cast } }))
    expect(s.problems.map((p) => p.file)).toContain(cast.path)
    expect(castOf(s)).toHaveLength(10)
  })
})
