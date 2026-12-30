// docs/road.md. The road reads its own pieces from the pack where there are any, and the game's own lines stand in where there aren't.
import { describe, expect, it } from 'vitest'
import type { Library } from '@luismlorenzana/uma-engine'
import { readRoadLines, readTownLines, roadLine, townLinesFor } from './lines'

/** A pack with these scenes in it, each one step. */
function pack(scenes: Readonly<Record<string, Record<string, string>>>): Library {
  return {
    list: async (prefix: string) => Object.keys(scenes).filter((id) => id.startsWith(`${prefix}/`)).map((id) => ({ id, kind: 'scene' })),
    find: async (id: string) => (scenes[id] ? { data: { steps: [scenes[id]] } } : undefined),
  } as unknown as Library
}

describe('the pack’s lines on the road', () => {
  it('reads the talker’s narrated lines and the five’s by Manner, and leaves out anything that isn’t one of them', async () => {
    const lines = await readRoadLines(pack({
      'road/talker/offer/1': { narrate: 'one' }, 'road/talker/offer/2': { narrate: 'two' }, 'road/talker/cross/1': { narrate: 'cross' },
      'road/idea/bold/1': { say: 'her', line: 'bold' }, 'road/arrive/deadpan/1': { say: 'her', line: 'flat' }, 'road/idea/loud/1': { say: 'her', line: 'no' },
    }))
    expect(lines).toEqual({ 'road/talker/offer': ['one', 'two'], 'road/talker/cross': ['cross'], 'road/idea/bold': ['bold'], 'road/arrive/deadpan': ['flat'] })
    expect([roadLine(lines, 'road/talker/offer', 0), roadLine(lines, 'road/talker/offer', 3), roadLine(lines, 'road/fire/sweet', 0)]).toEqual(['one', 'two', undefined])
  })
  it('reads the townsfolk’s, the same ones for the same person every time', async () => {
    const lines = await readTownLines(pack({ 'town/read/proper/1': { narrate: 'a' }, 'town/read/proper/2': { narrate: 'b' } }))
    expect(townLinesFor(lines, 'porter', 'read', 'proper')).toEqual(['a'])
    expect(townLinesFor(lines, 'barkeep', 'read', 'proper')).toEqual(['b'])
    expect(townLinesFor(lines, 'porter', 'tend', 'proper')).toBeNull()
  })
})
