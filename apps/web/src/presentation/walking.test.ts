import { describe, expect, it, vi } from 'vitest'
import { parseConcordArt } from '@quest/domain/quest-art'
import { concordTownLook } from './concordWalking'
import { parseWalkingSet, walkingReader, type WalkingSource } from './walking'
import { fieldPose } from '@luismlorenzana/uma-stage'

const pageHash = 'a'.repeat(64)
const pin = { path: 'concord-art/walking/' + pageHash + '.webp', sha256: pageHash, bytes: 4, width: 16, height: 16 }
const setHash = 'b'.repeat(64)
const binding: WalkingSource = { outfit: 89001, set: { path: 'concord-art/walking/' + setHash + '.json', sha256: setHash, bytes: 9 }, pages: [pin] }
const box = { x: 0, y: 0, w: 6, h: 8 }
const frame = { ...box, page: 0, dx: 0, dy: 0, ms: 100, headLocked: false, hold: 'behind', air: false,
  hit: { x: 1, y: 1 }, bounds: { left: 0, top: 0, right: 5, bottom: 7, width: 6, height: 8 } }
const facings = ['front', 'back', 'left', 'right']
const data = { outfitId: 89001, revision: 1, profile: 'invented', cell: 16, logicalCell: 16, foot: { x: 3, y: 8 }, headBox: box,
  faceBox: box, hit: { x: 1, y: 1 }, pages: [{ width: 16, height: 16, path: 'atlas.' + pageHash + '.webp' }], faces: {}, actions: Object.fromEntries(
    facings.flatMap(facing => ['walk', 'idle'].map(verb => [verb + '-' + facing, { loop: verb === 'walk', frames: [frame], events: {} }]))),
}

describe('approved walking release fixtures', () => {
  it('picks each of five explicit looks by scene and refuses a different native outfit', () => {
    const keys = ['reed', 'willow', 'ash', 'fir', 'birch']
    const scenes = Object.fromEntries(keys.map(id => [id + '-hall', id]))
    const looks = Object.fromEntries(keys.map(id => [id, binding]))
    const sha256 = 'c'.repeat(64)
    const base = { ...pin, sha256, path: 'uma-quest/uma/base-art/images/invented.' + sha256.slice(0, 16) + '.png' }
    const index = parseConcordArt({ schema: 1, kind: 'quest-standard-base-art', rankerRevision: 7,
      actors: [{ actorId: 'invented', outfitIds: [89001, 89002], slots: { roster: 'spring' }, looks: { spring: { base } },
        walking: { looks, scenes } }] })
    for (const id of keys) expect(concordTownLook(index, id + '-hall', 89001)?.set.sha256).toBe(setHash)
    expect(concordTownLook(index, 'birch-hall', 89002)).toBeUndefined()
    expect(concordTownLook(index, 'another-room', 89001)).toBeUndefined()
  })

  it('loads a cold atlas once, keeps facing and foot anchors, and reuses it warm', async () => {
    expect(parseWalkingSet(data, binding).foot).toEqual(data.foot)
    const read = vi.fn(async file => new TextEncoder().encode(file === binding.set ? JSON.stringify(data) : 'art'))
    const decode = vi.fn(async () => ({ naturalWidth: 16, naturalHeight: 16 }) as HTMLImageElement)
    const load = walkingReader(read, decode)
    const sprite = await load(binding)
    expect(sprite?.set.foot).toEqual(data.foot)
    expect(sprite?.set.actions.turnaround?.frames.map(frame => frame.view)).toEqual(facings)
    expect(fieldPose(sprite!.set, 'back', true, false)).toMatchObject({ action: 'walk-back' })
    expect(fieldPose(sprite!.set, 'back', false, false)).toMatchObject({ action: 'turnaround', frame: 1 })
    expect(await load(binding)).toBe(sprite)
    expect(read).toHaveBeenCalledTimes(2)
    expect(decode).toHaveBeenCalledOnce()
    expect(await walkingReader(async () => { throw new Error('Missing atlas') }, decode)(binding)).toBeNull()
    expect(() => parseWalkingSet(data, { ...binding, outfit: 89002 })).toThrow('identity')
  })
})
