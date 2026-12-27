// docs/story.md. These are real in-memory packs and save receipts, including the stand-ins.
import { beforeAll, expect, it } from 'vitest'
import { openLibrary, openLayer, type Library, type Party, type StoryState } from '@luismlorenzana/uma-engine'
import { openingPack } from '../opening'
import { GAME } from '../settings'
import { firstDay, opening, partiesOf, finale, nextPart } from './routes'

let library: Library, group: Party
beforeAll(async () => {
  const sample = await openingPack()
  library = openLibrary(await openLayer(sample.ref, sample.read, GAME), undefined)
  await library.meet()
  group = (await partiesOf(library))[0]!
})

const progress = (...scenes: string[]): StoryState => ({
  facts: {},
  played: scenes.map(scene => ({
    scene, source: 'stand-in', piece: 'fixture', pack: { release: 'test', sha256: '0'.repeat(64) },
    answers: {}, earned: [], asked: {}, when: 1,
  })),
})

it('offers only the released ten at the title but reads the whole cast later', async () => {
  expect(library.released()).toHaveLength(10)
  expect(library.heroines()).toHaveLength(15)
  expect(await library.find(firstDay, 'scene')).toBeDefined()
  for (const id of library.heroines()) {
    for (const part of [1, 2] as const) expect(await library.find(opening(id, part), 'scene')).toBeDefined()
  }
})

it('continues halfway through, reopens from the start after finishing and joins only a complete five', async () => {
  const [one, two] = group.members
  const half = opening(one!, 1), last = opening(one!, 2)
  expect(nextPart(progress(half), one!)).toBe(last)
  expect(nextPart(progress(half, last), one!)).toBe(half)
  const four = group.members.slice(1).reverse().map(id => opening(id, 2))
  expect(await finale(library, progress(...four, half, opening(two!, 2)), group)).toBeUndefined()
  const done = [...four, last]
  const meeting = await finale(library, progress(...done), group)
  expect(meeting?.scene).toBe(`heroine/${one}/gathering`)
  expect(await library.find(meeting!.scene, 'scene')).toBeDefined()
  const chat = await finale(library, progress(...done, meeting!.scene), group)
  expect(chat?.scene).toBe(`party/${group.number}/chat/scene`)
  expect(await library.find(chat!.scene, 'scene')).toBeDefined()
  expect(await finale(library, progress(...done, meeting!.scene, chat!.scene), group)).toBeUndefined()
})
