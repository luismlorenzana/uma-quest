import { STAND_IN_CHAPTER, type Scene } from '@quest/domain'
import { describe, expect, it } from 'vitest'
import { playScene, type SceneStage, type SceneUi } from './runner'

function harness() {
  const log: string[] = []
  const stage: SceneStage = {
    beginScene: () => log.push('begin'), endScene: () => log.push('end'),
    placeActor: (id, at) => log.push(`place ${id} ${at.x},${at.z}`), faceActor: (id, f) => log.push(`face ${id} ${f}`),
    walkActor: async (id, to) => { log.push(`walk ${id} ${to.x},${to.z}`) },
    emoteActor: async (id, e) => { log.push(`emote ${id} ${e}`); return true },
    cameraTo: async (to, ms) => { log.push(`camera ${to ? `${to.x},${to.z}` : 'leader'} ${ms}`) },
  }
  const ui: SceneUi = {
    line: async (id, text) => { log.push(`line ${id} ${text.slice(0, 12)}`) }, bubble: (id, b) => log.push(`bubble ${id} ${b}`),
    flag: (f, set) => log.push(`flag ${f} ${set}`), wait: async (ms) => { log.push(`wait ${ms}`) },
  }
  return { log, stage, ui }
}
const scene = (id: string): Scene => STAND_IN_CHAPTER.scenes.find((s) => s.id === id)!

describe('the scene runner (R14)', () => {
  it('plays the opening in order: cast placed, lines, emotes with their bubbles, camera beats, the flag', async () => {
    const h = harness()
    await playScene(scene('opening'), h.stage, h.ui, { reducedMotion: false, skipping: () => false })
    expect(h.log[0]).toBe('begin')
    expect(h.log[1]).toBe('place 101401 15,13')
    expect(h.log).toContain('camera 15,13 600')
    expect(h.log).toContain('emote 101401 wave')
    expect(h.log.indexOf('bubble 106801 exclaim')).toBeLessThan(h.log.indexOf('emote 106801 surprise'))
    expect(h.log).toContain('face 106801 front')
    expect(h.log.filter((l) => l.startsWith('line '))).toHaveLength(5)
    expect(h.log.at(-2)).toBe('flag stand-in.opened true')
    expect(h.log.at(-1)).toBe('end')
  })
  it('shows a bubble with no emote for a moment', async () => {
    const h = harness()
    await playScene(scene('guardian'), h.stage, h.ui, { reducedMotion: false, skipping: () => false })
    const at = h.log.indexOf('bubble 112901 sweat')
    expect(h.log[at + 1]).toBe('wait 900')
  })
  it('cuts camera beats under reduced motion', async () => {
    const h = harness()
    await playScene(scene('opening'), h.stage, h.ui, { reducedMotion: true, skipping: () => false })
    expect(h.log.filter((l) => l.startsWith('camera')).every((l) => l.endsWith(' 0'))).toBe(true)
  })
  it('skips to the end, landing walks and keeping every flag', async () => {
    const h = harness()
    await playScene(scene('closing'), h.stage, h.ui, { reducedMotion: false, skipping: () => true })
    expect(h.log.some((l) => l.startsWith('line ') || l.startsWith('emote ') || l.startsWith('walk '))).toBe(false)
    expect(h.log).toContain('place 101401 14,17')
    expect(h.log).toContain('flag stand-in.done true')
    expect(h.log.at(-1)).toBe('end')
  })
  it('falls back to a pause when the set has no such emote (a stand-in)', async () => {
    const h = harness()
    h.stage.emoteActor = async () => false
    await playScene(scene('opening'), h.stage, h.ui, { reducedMotion: false, skipping: () => false })
    expect(h.log.filter((l) => l === 'wait 900').length).toBeGreaterThan(0)
  })
  it('ends the scene even when a step fails', async () => {
    const h = harness()
    h.ui.line = async () => { throw new Error('gone') }
    await expect(playScene(scene('opening'), h.stage, h.ui, { reducedMotion: false, skipping: () => false })).rejects.toThrow('gone')
    expect(h.log.at(-1)).toBe('end')
  })
})
