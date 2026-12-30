// docs/story.md. These are real in-memory packs and save receipts, including the stand-ins.
import { beforeAll, expect, it } from 'vitest'
import { readScene, openLibrary, openLayer, type Library, type Party, type StoryState } from '@luismlorenzana/uma-engine'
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

it('keeps the two offline outings distinct through packing, including the original answers', async () => {
  const prefix = `heroine/${library.released()[0]}/date`
  for (const [n, kind, dateLook] of [[4, 'dance', 'night-out'], [5, 'quiet', 'day-out'], [7, 'night-out', 'day-out']] as const) {
    const at = `${prefix}/${n}`
    expect((await library.find(at, 'date'))?.data).toMatchObject({ kind, dateLook })
    const invite = (await library.find(at + '/invite', 'scene'))!.data
    const answer = invite.steps.find(step => 'choice' in step)
    expect(answer?.options.map(option => option.id)).toEqual(['stay', 'not-tonight'])
    for (const part of ['together', 'night', 'morning', 'not-tonight']) {
      expect((await library.find(at + '/' + part, 'scene'))?.id).toBe(at + '/' + part)
    }
  }
})

it('answers both first-day choices before the chapter, without giving away the meeting', async () => {
  const scene = (await library.find(firstDay, 'scene'))!.data
  const first = readScene(scene, { first: 'her' })
  const other = readScene(scene, { first: 'him' })
  expect(readScene(scene, {}).whole).toBe(false)
  expect(first.whole && other.whole).toBe(true)
  expect(first.beats[2]).toMatchObject({ kind: 'say' })
  expect(other.beats[2]).toMatchObject({ kind: 'say' })
  expect(first.beats[2]).not.toEqual(other.beats[2])
  expect([...first.earned, ...other.earned]).toEqual([])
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

it('leaves the last two answers open and puts each ending and later visit in her own pack slots', async () => {
  for (const her of library.heroines()) {
    const find = async (key: string) => (await library.find('heroine/' + her + '/' + key, 'scene'))!.data
    for (const [step, tier] of [['courtship', 'dating'], ['true-love', 'true-love']] as const) {
      const scene = await find(step)
      expect(readScene(scene, {}, her).whole).toBe(false)
      expect(readScene(scene, { answer: 'not-yet' }, her).earned).toEqual([])
      expect(readScene(scene, { answer: 'yes' }, her).earned).toEqual(['tier/' + tier])
    }
    expect(readScene(await find('ending'), {}, her).earned).toEqual(['ending'])
    for (const n of [1, 2, 3]) expect(readScene(await find('after/' + n), {}, her).whole).toBe(true)
  }
})
