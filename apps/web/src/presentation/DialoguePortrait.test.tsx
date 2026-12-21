import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { parseConcordArt, concordLook, QUEST_OUTFITS } from '@quest/domain/quest-art'
import { createConcordPortraits } from '../roster/standardArt'
import { DialoguePortrait, resolvePortraitResponse } from './DialoguePortrait'
import { readFileSync } from 'node:fs'
const css = readFileSync(new URL('./dialogue.css', import.meta.url), 'utf8')

const art = (hex: string, family: 'base-art' | 'expressions', width = 76) => {
  const sha256 = hex.repeat(64)
  return { path: 'uma-quest/uma/' + family + '/images/invented.' + sha256.slice(0, 16) + '.png', sha256, bytes: 2, width, height: 80 }
}
const base = art('a', 'base-art')
const neutral = art('b', 'expressions')
const happy = art('c', 'expressions')
const thinking = art('d', 'expressions')
const mismatched = art('e', 'expressions', 77)
const raw = { schema: 1, kind: 'quest-standard-base-art', rankerRevision: 2, actors: [{
  actorId: 'invented', outfitIds: [89001], slots: { dialogue: QUEST_OUTFITS[0] },
  looks: { spring: { base, expressions: { neutral, happy, thinking, mismatched } } },
}] }

describe('full-frame expression inputs', () => {
  it('switches full frames at the exact neutral dimensions and uses exact outfit fallback', async () => {
    const actor = parseConcordArt(raw).actors[0]
    expect(concordLook(actor, 'dialogue')).toEqual(neutral)
    expect(concordLook(actor, 'dialogue', 'happy')).toEqual(happy)
    expect(concordLook(actor, 'dialogue', 'thinking')).toEqual(thinking)
    expect(concordLook(actor, 'dialogue', 'mismatched')).toEqual(neutral)
    const seen: string[] = []
    const resolve = createConcordPortraits(async (path, file) => {
      if (!file) return new TextEncoder().encode(JSON.stringify(raw))
      seen.push(file.sha256)
      if (file.sha256 === happy.sha256) throw new Error('Withdrawn fixture')
      return new Uint8Array(2)
    }, async (_bytes, _mime, file) => file.sha256)
    expect(await resolve(89001, 'dialogue', 'happy')).toBe(neutral.sha256)
    expect(await resolve(89002, 'dialogue', 'happy')).toBeNull()
    expect(seen).toEqual([happy.sha256, neutral.sha256])
  })

  it('discards a late response from the previous speaker or line', async () => {
    type Line = { id: number; speaker: string; info: string | null }
    let line: Line | null = { id: 1, speaker: 'First', info: null }
    let finish!: (value: string) => void
    const late = new Promise<string>(resolve => { finish = resolve }).then(result => {
      line = resolvePortraitResponse(line, 1, result)
    })
    line = { id: 2, speaker: 'Second', info: null }
    line = resolvePortraitResponse(line, 2, 'blob:second')
    finish('blob:first')
    await late
    expect(line).toEqual({ id: 2, speaker: 'Second', info: 'blob:second' })
    expect(resolvePortraitResponse(null, 2, 'blob:second')).toBeNull()
  })

  it.each([[844, 390], [667, 375]])('keeps one fixed full image in the %i×%i layout', (width, height) => {
    const html = renderToStaticMarkup(<div style={{ width, height }}><DialoguePortrait label="Invented speaker" src="blob:frame" /></div>)
    expect(html.match(/<img/g)).toHaveLength(1)
    expect(html).toContain('aria-label="Invented speaker"')
    expect(css).toContain('width: 76px; height: 76px')
    expect(css).toContain('object-fit: contain')
  })
})
