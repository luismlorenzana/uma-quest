import { createHash } from 'node:crypto'
import { BadRequestException, ConflictException } from '@nestjs/common'
import { applyCommand, CANON_SAVE_FAMILY, CANON_SAVE_SCHEMA, canonSnapshot, compileCampaignRelease,
  ELARION_CANON_POINTER, newCampaign, TWO_BANKS_V1, type CampaignInput } from '@quest/domain/elarion'
import { describe, expect, it } from 'vitest'
import { CanonSaveController } from './canon-save.controller'
import { MemoryCanonSaveRepository } from './canon-save.repository'
import type { ElarionStorage } from './publisher'

if (TWO_BANKS_V1.schema !== 2) throw new Error('Expected the invented pair')
const input: CampaignInput = {
  ...TWO_BANKS_V1, startDistrict: 'square',
  canon: { opening: 'market', hub: { district: 'square', place: 'hall', venue: 'hub' } },
  districts: { ...TWO_BANKS_V1.districts, square: { ...TWO_BANKS_V1.districts.river!, seats: [] } },
  scenes: { ...TWO_BANKS_V1.scenes, market: { name: 'Market', steps: [{ text: 'The door opens.' }] } },
  chapters: { ...TWO_BANKS_V1.chapters, market: { kind: 'scene', district: 'square', scene: 'market', requires: [] } },
  presentation: { maps: { square: { start: 'hall', chapters: { market: 'hall' }, venues: { hub: 'hall' },
    places: { hall: { name: 'Hall', x: 45, y: 40 } }, roads: [] } } },
}
const measure = (body: string) => ({ bytes: Buffer.byteLength(body), sha256: createHash('sha256').update(body).digest('hex') })

describe('authenticated canon save scope', () => {
  it('reopens the exact snapshot on another device and refuses stale or wrong-lineage uploads', async () => {
    const release = compileCampaignRelease('market-first', input, measure)
    const another = compileCampaignRelease('market-unstaged', input, measure)
    const objects = new Map([...release.artifacts, ...another.artifacts].map(({ file, body }) => [file.path, Buffer.from(body)]))
    let selection = release.pointer
    let generation = '7'
    const store = new MemoryCanonSaveRepository()
    const content: ElarionStorage = { selector: ELARION_CANON_POINTER, read: async path => objects.get(path) ?? null,
      readPointer: async () => ({ generation, body: Buffer.from(JSON.stringify(selection)) }),
      write: async () => { throw new Error('Cannot write content from a save') },
      deletePointer: async () => { throw new Error('Cannot delete content from a save') } }
    const service = new CanonSaveController(store, content)
    const snapshot = canonSnapshot({ schema: CANON_SAVE_SCHEMA, family: CANON_SAVE_FAMILY,
      crownbearer: { name: 'Marn', pronouns: 'they' }, campaign: newCampaign(input), receipts: [], ref: release.pointer.selected })
    await expect(service.put('owner', { baseRevision: 0, snapshot: { ...snapshot, ref: another.pointer.selected } }))
      .rejects.toBeInstanceOf(BadRequestException)
    await expect(service.put('owner', { baseRevision: 0, snapshot: { ...snapshot, family: 'concord' } }))
      .rejects.toBeInstanceOf(BadRequestException)
    expect(await service.load('owner')).toEqual({ revision: 0, snapshot: null })
    const created = await service.put('owner', { baseRevision: 0, snapshot })
    expect(created).toEqual({ revision: 1, snapshot })
    expect(await service.put('owner', { baseRevision: 0, snapshot })).toEqual(created)
    const newDevice = new CanonSaveController(store, content)
    expect(await newDevice.load('other-owner')).toEqual({ revision: 0, snapshot: null })
    const profile = await newDevice.load('owner')
    const campaign = applyCommand(input, profile.snapshot!.campaign, { kind: 'next' })
    const advanced = await newDevice.put('owner', { baseRevision: profile.revision, snapshot: { ...snapshot, campaign } })
    expect(advanced).toMatchObject({ revision: 2, snapshot: { ref: snapshot.ref, campaign: { read: ['market'] } } })
    await expect(service.put('owner', { baseRevision: created.revision, snapshot })).rejects.toBeInstanceOf(ConflictException)
    expect(await service.load('owner')).toEqual(advanced)
    const next = compileCampaignRelease('market-second', input, measure, { ref: release.pointer.selected, mapping: 'append-only-v1' })
    for (const item of next.artifacts) objects.set(item.file.path, Buffer.from(item.body))
    const adoption = { ...advanced.snapshot!, ref: next.pointer.selected,
      campaign: { ...advanced.snapshot!.campaign, revision: 2 },
      receipts: [{ kind: 'adoption', previous: release.pointer.selected, ref: next.pointer.selected, revision: 2 }] }
    await expect(newDevice.put('owner', { baseRevision: advanced.revision, snapshot: adoption })).rejects.toBeInstanceOf(BadRequestException)
    selection = next.pointer
    generation = '8'
    const updated = await newDevice.put('owner', { baseRevision: advanced.revision, snapshot: adoption })
    expect(updated).toMatchObject({ revision: 3, snapshot: { ref: next.pointer.selected, campaign: { read: ['market'] } } })
    expect(updated.snapshot?.receipts.at(-1)).toMatchObject({ previous: release.pointer.selected })
    expect(await service.load('owner')).toEqual(updated)
  })
})
