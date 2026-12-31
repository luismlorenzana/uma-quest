// docs/story.md, "The four acts" and "Reading the pack": the story heads Chapters with every open chapter, a begun one first, then by
// act, each five's before its pair's, home's and the game's; and a missing piece can be tried again without recording a completion.
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { openLayer, openLibrary, type Library, type StoryState } from '@luismlorenzana/uma-engine'
import { openingPack } from '../opening'
import { GAME } from '../settings'
import { opening, openChapters, partiesOf, type StoryChapter } from './routes'

const game = vi.hoisted(() => ({ current: {} as Record<string, unknown> }))
vi.mock('@luismlorenzana/uma-engine/react', () => ({ useGame: () => game.current }))
const { default: Chapters } = await import('./Chapters')

const progress = (...scenes: string[]): StoryState => ({
  facts: {},
  played: scenes.map((scene) => ({ scene, source: 'stand-in', piece: 'fixture', pack: { release: 'test', sha256: '0'.repeat(64) }, answers: {}, earned: [], asked: {}, when: 1 })),
})
const chapter = (id: string, act: number): StoryChapter => ({ id, data: { title: id, act, after: [], cast: ['her-1'], steps: [{ scene: `${id}/one` }, { scene: `${id}/two` }] } } as unknown as StoryChapter)

describe('the story’s list', () => {
  const all = [
    chapter('story/breach', 4), chapter('home/aldenmark/node', 4), chapter('home/corvenna/graduation', 2), chapter('pair/2/herald', 2),
    chapter('pair/1/herald', 2), chapter('party/11/road', 1), chapter('party/2/road', 1), chapter('party/2/chat', 0),
  ]
  it('runs by act, each five’s before its pair’s, home’s and the game’s, in number order', () => {
    expect(openChapters(all, progress()).map((c) => c.id)).toEqual([
      'party/2/chat', 'party/2/road', 'party/11/road', 'pair/1/herald', 'pair/2/herald', 'home/corvenna/graduation', 'home/aldenmark/node', 'story/breach',
    ])
  })
  it('puts a begun one first, at its next scene', () => {
    const open = openChapters(all, progress('home/aldenmark/node/one'))
    expect(open[0]).toMatchObject({ id: 'home/aldenmark/node', scene: 'home/aldenmark/node/two', begun: true })
    expect(open.slice(1).map((c) => c.id)).toEqual(['party/2/chat', 'party/2/road', 'party/11/road', 'pair/1/herald', 'pair/2/herald', 'home/corvenna/graduation', 'story/breach'])
  })
})

describe('a missing piece', () => {
  let library: Library, root: Root | undefined, host: HTMLElement
  beforeAll(async () => { const sample = await openingPack(); library = openLibrary(await openLayer(sample.ref, sample.read, GAME), undefined); await library.meet() })
  beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.body.appendChild(document.createElement('div')) })
  afterEach(async () => { await act(async () => root?.unmount()); host.remove(); vi.unstubAllGlobals() })

  it('can be tried again, and nothing’s recorded until it plays', async () => {
    const one = (await partiesOf(library))[0]!
    const story = progress(...one.members.flatMap((id) => [opening(id, 1), opening(id, 2)]), `heroine/${one.members[0]}/gathering`)
    const played: string[] = [], went: string[] = []
    let missing = true
    const play = vi.fn(async (scene: string) => { if (missing) return { ok: false as const, reason: 'That piece is missing.' }; played.push(scene); return { ok: true as const } })
    game.current = { library, session: { play }, go: (to: string) => went.push(to), back: () => {}, path: 'chapters', person: () => undefined, state: (m: string) => (m === 'story' ? story : undefined) }
    root = createRoot(host)
    await act(async () => root!.render(<Chapters />))
    const button = async () => { for (let i = 0; i < 50; i++) { const b = host.querySelector<HTMLButtonElement>('[data-open]'); if (b) return b; await act(async () => { await new Promise((r) => setTimeout(r, 10)) }) } throw new Error(host.textContent ?? '') }
    await act(async () => (await button()).click())
    expect(host.querySelector('[role=alert]')?.textContent).toBe('That piece is missing.')
    expect([played, went]).toEqual([[], []])
    expect((await button()).disabled).toBe(false)
    missing = false
    await act(async () => (await button()).click())
    expect(play).toHaveBeenCalledTimes(2)
    expect(played).toHaveLength(1)
    expect(went).toEqual(['scene'])
  })
})
