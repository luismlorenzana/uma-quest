import { concordArtFile, concordLook, CONCORD_ART_INDEX, parseConcordArt, QUEST_OUTFITS, type QuestOutfit } from '@quest/domain/quest-art'
import { describe, expect, it, vi } from 'vitest'
import { createConcordPortraits } from './standardArt'

function asset(index: number, category = 'base-art') {
  const sha256 = (index.toString(16).padStart(2, '0')).repeat(32)
  return { path: 'uma-quest/uma/' + category + '/images/invented-' + index + '.' + sha256.slice(0, 16) + '.png',
    sha256, bytes: 8, width: 32, height: 48 }
}

function sample() {
  const looks = Object.fromEntries(QUEST_OUTFITS.map((outfit, i) => [outfit, { base: asset(i + 1) }]))
  return { schema: 1, kind: 'quest-standard-base-art', rankerRevision: 7,
    actors: [{ actorId: 'invented-actor', outfitIds: [81001], slots: { roster: 'spring', introduction: 'winter',
      recruitment: 'work-outfit', dialogue: 'night-ball', battle: 'knight-armor-arcane-wings' },
    looks: { ...looks, spring: { base: asset(1), expressions: { neutral: asset(20, 'expressions') } } } }] }
}

describe('Concord standard Quest art', () => {
  it('registers all ten explicit Quest keys and never infers an outfit from order', async () => {
    const raw = sample()
    const actor = parseConcordArt(raw).actors[0]
    expect(Object.keys(actor!.looks)).toEqual(QUEST_OUTFITS)
    expect(concordLook(actor, 'roster')?.path).toContain('/expressions/')
    expect(concordLook(actor, 'introduction')).toEqual(asset(4))
    expect(concordLook(actor, 'recruitment')).toEqual(asset(7))
    expect(concordLook(actor, 'dialogue')).toEqual(asset(8))
    expect(concordLook(actor, 'battle')).toEqual(asset(10))
    const enc = (content: string) => new TextEncoder().encode(content)
    const read = vi.fn(async (path: string) => enc(path === CONCORD_ART_INDEX ? JSON.stringify(raw) : 'invented'))
    const portraits = createConcordPortraits(read, async () => 'blob:approved-fixture')
    expect(await portraits(81002, 'recruitment')).toBeNull()
    expect(await portraits(81001, 'recruitment')).toBe('blob:approved-fixture')
    expect(await portraits(81001, 'recruitment')).toBe('blob:approved-fixture')
    expect(read.mock.calls).toEqual([[CONCORD_ART_INDEX], [concordArtFile(asset(7)).path, concordArtFile(asset(7))]])
  })

  it('refuses wrong world, legacy or private paths, slot aliases and wrong battle outfits', () => {
    for (const path of ['art/universes/high-fantasy/images/retired.png', 'uma-farm/uma/base-art/images/shared.png',
      'uma-quest/uma/owner-private/images/private.png', 'uma-quest/human/base-art/images/wrong-role.png']) {
      const row = sample()
      row.actors[0]!.looks.spring.base.path = path
      expect(() => parseConcordArt(row)).toThrow('Invalid Concord')
    }
    for (const slot of ['garden-party', 'work-outfit', 'pajama-outfits']) {
      const row = sample()
      row.actors[0]!.slots.battle = slot
      expect(() => parseConcordArt(row)).toThrow('Invalid Concord')
    }
    const duplicate = sample()
    duplicate.actors.push({ ...duplicate.actors[0]!, actorId: 'other-actor' })
    expect(() => parseConcordArt(duplicate)).toThrow('Invalid Concord')
  })

  it('keeps the menu fallback available without making old artwork or art aliases eligible', async () => {
    const bad = createConcordPortraits(async (path: string) => { throw new Error('Unavailable ' + path) }, async () => 'unreachable')
    expect(await bad(81001, 'roster')).toBeNull()
    const raw = sample()
    const rosterOnly = { roster: 'spring' as QuestOutfit }
    const actor = { ...parseConcordArt(raw).actors[0]!, slots: rosterOnly }
    expect(concordLook(actor, 'battle')).toBeUndefined()
    expect(concordLook(actor, 'recruitment')).toEqual(asset(20, 'expressions'))
  })
})
