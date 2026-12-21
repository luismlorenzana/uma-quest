import { describe, expect, it } from 'vitest'
import { HOME_TOWN, newSave } from '../save/save'
import { parseTownDesign } from '../world/design'
import { WARRIOR_TOWN, WARRIOR_TOWNSFOLK } from '../town/warrior-town'
import { chapterState, dueScene, EMOTE_BUBBLE, parseChapter, ScriptParseError, withFlag, type Chapter } from './script'
import { STAND_IN_CHAPTER } from './stand-in'

const story = () => newSave('u', '2026-11-08T12:00:00.000Z').story
const clone = (): Chapter => JSON.parse(JSON.stringify(STAND_IN_CHAPTER)) as Chapter

describe('the script format (CM17)', () => {
  it('parses the stand-in chapter as written', () => {
    expect(parseChapter(JSON.parse(JSON.stringify(STAND_IN_CHAPTER)))).toEqual(STAND_IN_CHAPTER)
  })
  it('accepts an exact expression on a line and keeps expression-free chapters readable', () => {
    const chapter = clone()
    const line = chapter.scenes[0]!.steps.find(step => step.kind === 'line')!
    if (line.kind !== 'line') throw new Error('expected line')
    line.expression = 'quiet-smile'
    expect(parseChapter(chapter)).toEqual(chapter)
    line.expression = 'Quiet Smile'
    expect(() => parseChapter(chapter)).toThrow('invalid expression ID')
  })
  it('uses every step kind, emotes with their bubbles, and stays generic', () => {
    const steps = STAND_IN_CHAPTER.scenes.flatMap((s) => s.steps)
    expect(new Set(steps.map((s) => s.kind))).toEqual(new Set(['line', 'emote', 'walk', 'camera', 'flag']))
    expect(steps.some((s) => s.kind === 'emote' && s.emote && EMOTE_BUBBLE[s.emote])).toBe(true)
    expect(steps.some((s) => s.kind === 'emote' && s.bubble)).toBe(true)
    // Speakers are outfit ids only: no names in the text.
    for (const s of steps) if (s.kind === 'line') expect(s.text).not.toMatch(/[A-Z][a-z]+ [A-Z][a-z]+/)
  })
  it('refuses unknown steps, keys and bad values, naming the path', () => {
    const bad = (change: (c: Chapter) => void, message: string | RegExp) => {
      const c = clone()
      change(c)
      expect(() => parseChapter(c)).toThrow(message)
    }
    bad((c) => { (c.scenes[0]!.steps[1] as { kind: string }).kind = 'dance' }, 'chapter.scenes[0].steps[1].kind')
    bad((c) => { (c.scenes[0]!.steps[1] as { emote: string }).emote = 'shrug' }, 'chapter.scenes[0].steps[1].emote')
    bad((c) => { (c.scenes[0]!.steps[2] as { text: string }).text = 'x'.repeat(161) }, 'chapter.scenes[0].steps[2].text')
    bad((c) => { (c.scenes[0]!.steps[2] as { speaker: number }).speaker = 999 }, /999 isn't in the cast/)
    bad((c) => { (c.scenes[0] as unknown as { mood: string }).mood = 'tense' }, /unknown keys mood/)
    bad((c) => { c.scenes[1]!.id = 'opening' }, /unique scene ids/)
    bad((c) => { c.scenes[1]!.needs = ['never.set'] }, /nothing sets never.set/)
    bad((c) => { c.ends = 'never.set' }, /no scene sets never.set/)
    bad((c) => { c.scenes[0]!.steps = [] }, 'chapter.scenes[0].steps')
    bad((c) => { (c.scenes[0]!.steps[1] as { emote?: string }).emote = undefined; delete (c.scenes[0]!.steps[1] as { emote?: string }).emote }, /an emote, a bubble or both/)
    expect(() => parseChapter(null)).toThrow(ScriptParseError)
  })
})

describe('playing the stand-in chapter (R16)', () => {
  const town = (s: ReturnType<typeof story>, marker: 'chapter' | 'inn' = 'chapter') =>
    dueScene(STAND_IN_CHAPTER, s, { place: HOME_TOWN, trigger: { kind: 'talk', marker } })
  it('opens at the chapter marker in town, and only there', () => {
    expect(town(story())?.id).toBe('opening')
    expect(town(story(), 'inn')).toBeNull()
    expect(dueScene(STAND_IN_CHAPTER, story(), { place: 'warrior-1a', trigger: { kind: 'boss' } })).toBeNull()
  })
  it('walks the chapter: opened, the guardian met, beaten, closed, done', () => {
    let s = story()
    expect(chapterState(STAND_IN_CHAPTER, s)).toBe('none')
    s = withFlag(s, 'stand-in.opened', true)
    expect(chapterState(STAND_IN_CHAPTER, s)).toBe('open')
    expect(town(s)).toBeNull()
    expect(dueScene(STAND_IN_CHAPTER, s, { place: 'warrior-1a', trigger: { kind: 'boss' } })?.id).toBe('guardian')
    s = withFlag(s, 'stand-in.boss-met', true)
    expect(dueScene(STAND_IN_CHAPTER, s, { place: 'warrior-1a', trigger: { kind: 'boss' } })).toBeNull()
    expect(dueScene(STAND_IN_CHAPTER, s, { place: HOME_TOWN, trigger: { kind: 'arrive' } })).toBeNull()
    s = withFlag(s, STAND_IN_CHAPTER.bossFlag, true)
    expect(dueScene(STAND_IN_CHAPTER, s, { place: HOME_TOWN, trigger: { kind: 'arrive' } })?.id).toBe('closing')
    s = withFlag(s, 'stand-in.done', true)
    expect(chapterState(STAND_IN_CHAPTER, s)).toBe('done')
    expect(dueScene(STAND_IN_CHAPTER, s, { place: HOME_TOWN, trigger: { kind: 'arrive' } })).toBeNull()
  })
  it('keeps a flag set once, clears one, and reads a done chapter as done whatever else is set', () => {
    const s = withFlag(story(), 'x', true)
    expect(withFlag(s, 'x', true)).toBe(s)
    expect(withFlag(s, 'x', false).flags).toEqual([])
    expect(withFlag(s, 'y', false)).toBe(s)
    const done = withFlag(withFlag(s, 'stand-in.done', true), 'stand-in.opened', true)
    expect(chapterState(STAND_IN_CHAPTER, done)).toBe('done')
  })
  it('stages its town scenes on walkable tiles of the Warrior town', () => {
    const town = parseTownDesign(WARRIOR_TOWN)
    const free = (x: number, z: number) => {
      const row = town.cells[z]!
      return row[x] === '.' && !town.buildings.some((b) => x >= b.x && x < b.x + b.w && z >= b.z && z < b.z + b.d)
    }
    for (const scene of STAND_IN_CHAPTER.scenes.filter((s) => s.place === HOME_TOWN)) {
      for (const c of scene.cast) if (c.at) expect(free(c.at.x, c.at.z)).toBe(true)
      for (const st of scene.steps) {
        if (st.kind === 'walk') expect(free(st.to.x, st.to.z)).toBe(true)
        if (st.kind === 'camera' && st.to) expect(st.to.x < town.cells[0]!.length && st.to.z < town.cells.length).toBe(true)
      }
    }
  })
})

describe('the Warrior town (R13)', () => {
  it('parses, with an inn, a shop, the chapter marker, the gate and the townsfolk paths', () => {
    const town = parseTownDesign(WARRIOR_TOWN)
    expect(town.buildings.map((b) => b.kind)).toEqual(expect.arrayContaining(['inn', 'shop', 'house']))
    expect(town.markers.map((m) => m.kind).sort()).toEqual(['chapter', 'inn', 'shop', 'spawn', 'world-map'])
    for (const f of WARRIOR_TOWNSFOLK) if ('path' in f) expect(town.paths.some((p) => p.id === f.path)).toBe(true)
  })
  it('keeps props off markers, door fronts and the paths', () => {
    const busy = new Set([
      ...WARRIOR_TOWN.markers.map((m) => `${m.x},${m.z}`),
      ...WARRIOR_TOWN.buildings.map((b) => `${b.x + b.door},${b.z + b.d}`),
      ...WARRIOR_TOWN.paths.flatMap((p) => p.points.map((t) => `${t.x},${t.z}`)),
    ])
    for (const p of WARRIOR_TOWN.props ?? []) expect(busy.has(`${p.x},${p.z}`)).toBe(false)
  })
})
