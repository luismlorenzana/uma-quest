import { describe, expect, it } from 'vitest'
import {
  classFrom, parseCast, parseOpening, parseStoryIndex, parseWorldNames, PLACEHOLDER_CAST, PLACEHOLDER_OPENING, sameUma, startClassOf, StoryPackError,
} from './pack'
import { LINE_MAX, looseSteps, splitText } from './script'

const sha = (c: string) => c.repeat(64)
const file = (path: string, c = 'a') => ({ path: path.replace('HASH', sha(c).slice(0, 16)), bytes: 120, sha256: sha(c) })

describe('the story pack (Q62)', () => {
  it('reads an index strictly: hash-named story files whose names match their hashes', () => {
    const index = parseStoryIndex({ schema: 1, builtAt: '2026-11-13T00:00:00Z', cast: file('story/cast.HASH.json'), opening: file('story/opening.HASH.json', 'b'),
      chapters: { '1068-1': file('story/chapters/1068-1.HASH.json', 'c') }, later: 'kept out' })
    expect(index.cast?.path).toBe(`story/cast.${'a'.repeat(16)}.json`)
    expect(Object.keys(index.chapters)).toEqual(['1068-1'])
    expect(() => parseStoryIndex({ schema: 2, builtAt: 'x' })).toThrow(StoryPackError)
    expect(() => parseStoryIndex({ schema: 1, builtAt: 'x', cast: { ...file('story/cast.HASH.json'), sha256: sha('b') } })).toThrow(/hash/)
    expect(() => parseStoryIndex({ schema: 1, builtAt: 'x', cast: file('traveler-keys/cast.HASH.json') })).toThrow(StoryPackError)
    expect(parseStoryIndex({ schema: 1, builtAt: 'x' }).chapters).toEqual({})
  })

  it('reads the cast entry by entry: needed outfit and Way, optional fields checked, bad ones skipped', () => {
    const { cast, issues } = parseCast({ travelers: [
      { outfitId: 106801, way: 'warrior', name: 'Her own name', startClass: 'Arms Summoner', intro: 'A line.', waitsAt: 'hub', recruit: 'Let\'s go.', mood: 'kept out' },
      { outfitId: 106701, way: 'healer', startClass: 'Brawler' },
      { outfitId: 112901, way: 'mage', waitsAt: 'mage-1a', sameAs: 112901 },
      { outfitId: 106801, way: 'warrior' },
      { way: 'mage' },
      { outfitId: 113401, way: 'bard' },
      { outfitId: 111501, way: 'summoner', recruit: { steps: [{ t: 'narrate', text: 'She nods.' }, { t: 'choice', options: [] }] } },
    ] })
    expect(cast.map((e) => e.outfitId)).toEqual([106801, 106701, 112901, 111501])
    expect(cast[0]).toMatchObject({ way: 'warrior', name: 'Her own name', startClass: 'armsummoner', intro: 'A line.', waitsAt: 'hub', recruit: [{ kind: 'line', speaker: 106801, text: 'Let\'s go.' }] })
    expect(cast[1]!.startClass).toBeUndefined() // not a Healer's class
    expect(cast[2]).toEqual({ outfitId: 112901, way: 'mage' }) // a dungeon isn't a place to wait; sameAs needs another id
    expect(cast[3]!.recruit).toEqual([{ kind: 'narrate', text: 'She nods.' }])
    expect(issues.join('\n')).toMatch(/Brawler isn't one of the healer Way's classes/)
    expect(issues.join('\n')).toMatch(/needs an outfitId/)
    expect(issues.join('\n')).toMatch(/needs a Way/)
    expect(issues.join('\n')).toMatch(/already in the cast/)
    expect(parseCast('nope').cast).toEqual([])
    expect(startClassOf(cast[0]!)).toBe('armsummoner')
    expect(startClassOf(cast[2]!)).toBe('mage')
    expect(classFrom('Tome Spellblade')).toBe('tomeblade')
    expect(classFrom('cleric')).toBe('cleric')
  })

  it('falls back to the ten travelers the game knows', () => {
    expect(PLACEHOLDER_CAST).toHaveLength(10)
    expect(new Set(PLACEHOLDER_CAST.map((e) => e.way)).size).toBe(5)
  })

  it('groups outfits that are one Uma only when the cast says so', () => {
    const { cast } = parseCast([{ outfitId: 1, way: 'mage', sameAs: 2 }, { outfitId: 2, way: 'mage' }, { outfitId: 3, way: 'mage', sameAs: 2 }, { outfitId: 4, way: 'mage' }])
    expect(sameUma(cast, 1, 2)).toBe(true)
    expect(sameUma(cast, 2, 1)).toBe(true)
    expect(sameUma(cast, 1, 3)).toBe(true)
    expect(sameUma(cast, 1, 4)).toBe(false)
  })

  it('reads an opening forgivingly, and keeps the placeholder when nothing plays', () => {
    const { opening, issues } = parseOpening({ scenes: [{ id: 'dusk', steps: [
      { t: 'title', text: 'Prologue' },
      { kind: 'narrate', text: 'The Hub at dusk.' },
      { kind: 'line', speaker: 106801, text: 'We set out at dawn.', mood: 'x' },
      { t: 'stage', text: 'Lanterns are lit.' },
      { t: 'flashback', on: true },
      { kind: 'flag', flag: 'met-guide', set: true },
    ] }] })
    expect(opening?.scenes[0]!.steps.map((s) => s.kind)).toEqual(['narrate', 'narrate', 'line', 'narrate', 'flag'])
    expect(issues.join('\n')).toMatch(/title plays as narration/)
    expect(issues.join('\n')).toMatch(/flashback is skipped/)
    expect(parseOpening({ scenes: [{ steps: [{ t: 'flashback' }] }] }).opening).toBeNull()
    expect(parseOpening([{ kind: 'narrate', text: 'Bare steps.' }]).opening?.scenes[0]!.id).toBe('scene-1')
    expect(PLACEHOLDER_OPENING.scenes[0]!.steps).toHaveLength(3)
  })

  it('splits long text into text boxes at sentence ends, never over the limit', () => {
    const long = 'The first sentence is short. ' + 'A much longer sentence keeps going and going with words that never seem to stop, '.repeat(3) + 'End.'
    const pieces = splitText(long)
    expect(pieces.length).toBeGreaterThan(1)
    expect(pieces.every((p) => p.length <= LINE_MAX)).toBe(true)
    expect(pieces.join(' ').replace(/\s+/g, ' ')).toBe(long.replace(/\s+/g, ' ').trim())
    expect(splitText('  ')).toEqual([])
    const { steps } = looseSteps([{ kind: 'line', speaker: 1, text: long }], 's')
    expect(steps.every((s) => s.kind === 'line' && s.speaker === 1)).toBe(true)
    expect(looseSteps('x', 's').issues).toEqual(['s: expected a list of steps'])
  })

  it('reads place names for real places only', () => {
    const { world, issues } = parseWorldNames({ places: { 'warrior-1': { name: 'A name', about: 'A town.' }, nowhere: { name: 'X' }, 'mage-1a': { name: '' } } })
    expect(world.places).toEqual({ 'warrior-1': { name: 'A name', about: 'A town.' } })
    expect(issues).toHaveLength(2)
  })
})
