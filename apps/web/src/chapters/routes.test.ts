// docs/story.md. These are real in-memory packs and save receipts, including the stand-ins.
import { beforeAll, describe, expect, it } from 'vitest'
import { readScene, openLibrary, openLayer, type Library, type Party, type StoryState } from '@luismlorenzana/uma-engine'
import { openingPack } from '../opening'
import { GAME } from '../settings'
import { chapterFight, chaptersOf, firstDay, nextInChapter, opening, openChapters, partiesOf, finale, nextPart, type StoryChapter } from './routes'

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

describe('the story’s chapters, on their requirements (docs/story.md, "The four acts")', () => {
  let chapters: StoryChapter[]
  beforeAll(async () => { chapters = await chaptersOf(library) })
  const fives = async () => (await partiesOf(library)).filter(p => p.number < 3)
  /** Everything a list of chapters plays, scene by scene. */
  const through = (...ids: string[]) => ids.flatMap(id => chapters.find(c => c.id === id)!.data.steps.map(s => s.scene))
  const open = (story: StoryState) => openChapters(chapters, story).map(c => c.id)

  it('reads every chapter the pack has, and opens nothing before a five’s gathering', async () => {
    expect(chapters.map(c => c.id)).toEqual(expect.arrayContaining(['party/1/road', 'home/aldenmark/graduation', 'pair/1/herald', 'story/ending', 'story/true-ending']))
    expect(open(progress(firstDay))).toEqual([])
  })
  it('opens each one once what it waits for is done, one five at a time, and a home’s only once both its fives are there', async () => {
    const [one, two] = await fives()
    const met = (p: typeof one) => [...p!.members.flatMap(id => [opening(id, 1), opening(id, 2)]), `heroine/${p!.members[0]}/gathering`]
    expect(open(progress(...met(one)))).toEqual(['party/1/chat'])
    const first = [...met(one), ...through('party/1/chat')]
    expect(open(progress(...first))).toEqual(['party/1/road'])
    const schooled = [...first, ...through('party/1/road', 'party/1/lieutenant', 'party/1/training', 'party/1/board-1', 'party/1/board-2')]
    // The graduation is the home's: it waits for the other five's last job too.
    expect(open(progress(...schooled))).toEqual([])
    const both = [...schooled, ...met(two), ...through('party/2/chat', 'party/2/road', 'party/2/lieutenant', 'party/2/training', 'party/2/board-1', 'party/2/board-2')]
    expect(open(progress(...both))).toEqual(['home/aldenmark/graduation'])
    const crowned = [...both, ...through('home/aldenmark/graduation', 'pair/1/herald')]
    expect(open(progress(...crowned))).toEqual(['party/1/crowning', 'party/2/crowning'])
    const sealed = [...crowned, ...through('party/1/crowning', 'party/2/crowning', 'home/aldenmark/node', 'story/breach', 'story/finale')]
    expect(open(progress(...sealed))).toEqual(['story/ending'])
    // The true ending is the shell's, once all six sides are lit: never on this list.
    expect(open(progress(...sealed, ...through('story/ending')))).toEqual([])
  })
  it('a chapter left halfway comes first, and plays its scenes one after another but never on into the next', async () => {
    const [one] = await fives()
    const met = [...one!.members.flatMap(id => [opening(id, 1), opening(id, 2)]), `heroine/${one!.members[0]}/gathering`, ...through('party/1/chat')]
    const half = progress(...met, 'party/1/road/hook', 'party/1/road/road')
    expect(openChapters(chapters, half)[0]).toMatchObject({ id: 'party/1/road', scene: 'party/1/road/choice', begun: true, act: 1 })
    expect(nextInChapter(chapters, half, 'party/1/road/road')).toEqual({ scene: 'party/1/road/choice', heroine: one!.members[0] })
    expect(nextInChapter(chapters, progress(...met, ...through('party/1/road')), 'party/1/road/end')).toBeUndefined()
    expect(nextInChapter(chapters, half, 'party/1/chat/scene')).toBeUndefined()
  })
  it('each chapter fights with its five in its own kingdom, and the pair’s Herald and the home’s Queens as ten with the sister five', async () => {
    const [one, two] = await fives()
    expect(await chapterFight(library, 'party/1/road/objective', one!.members[0])).toEqual({ encounter: 'boss.bridge', party: one!.members })
    expect(await chapterFight(library, 'party/2/lieutenant/objective', two!.members[0])).toEqual({ encounter: 'boss.arclight.inner.lieutenant-1', party: two!.members })
    const ten = await chapterFight(library, 'pair/1/herald/objective', one!.members[0])
    expect(ten).toMatchObject({ encounter: 'ten.arclight', party: one!.members })
    expect(Object.values(ten!.partners!)).toEqual(two!.members)
    expect((await chapterFight(library, 'home/aldenmark/node/objective', one!.members[0]))?.encounter).toBe('queens.arclight.outer.queen,arclight.inner.queen')
    expect((await chapterFight(library, 'story/finale/objective', one!.members[0]))).toMatchObject({ encounter: 'dimmed.4', party: one!.members })
    expect(await chapterFight(library, 'opening', one!.members[0])).toBeUndefined()
  })
})
