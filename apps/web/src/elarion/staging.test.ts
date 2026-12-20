import { createHash } from 'node:crypto'
import type { PackFile } from '@quest/domain'
import { compileCampaignRelease, ELARION_POINTER, TWO_BANKS_V1, verifyCampaignStage } from '@quest/domain/elarion'
import { describe, expect, it } from 'vitest'
import { readCampaignRelease, readSelectedCampaign } from './pack'
import { contentSource } from './test-content'

const measure = (body: string) => ({ bytes: Buffer.byteLength(body), sha256: createHash('sha256').update(body).digest('hex') })

function reversed(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reversed)
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).reverse().map(([key, child]) => [key, reversed(child)]))
}

function rehearsal() {
  const source = contentSource()
  const previous = compileCampaignRelease('banks-q97-first', TWO_BANKS_V1, measure)
  const archive = compileCampaignRelease('banks-q97-archive', { ...TWO_BANKS_V1, name: 'Older Banks' }, measure)
  const candidate = compileCampaignRelease('banks-q97-next', { ...TWO_BANKS_V1, name: 'The Next Banks' }, measure,
    { ref: previous.pointer.selected, mapping: 'append-only-v1' })
  for (const pack of [previous, archive, candidate]) {
    for (const { file, body } of pack.artifacts) source.objects.set(file.path, body)
  }
  source.objects.set(ELARION_POINTER, JSON.stringify(previous.pointer))
  const read = async (file: PackFile) => JSON.parse(new TextDecoder().decode(await source.client.pack(file.path, file)))
  const options = { candidate: candidate.pointer.selected, observedPointer: previous.pointer,
    expectedPrevious: previous.pointer.selected, retained: [archive.pointer.selected], readCandidate: read, readRetained: read }
  return { source, options, previous, archive, candidate }
}

describe('Elarion candidate staging', () => {
  it('emits deterministic, runtime-readable artifacts and verifies the prior selection and named archive', async () => {
    const expected = compileCampaignRelease('banks-q97-first', TWO_BANKS_V1, measure)
    expect(compileCampaignRelease('banks-q97-first', reversed(TWO_BANKS_V1), measure)).toEqual(expected)
    expect(() => compileCampaignRelease('banks-bad', { ...TWO_BANKS_V1, startDistrict: 'unknown' }, measure)).toThrow('missing reference')

    const { source, options, previous, archive, candidate } = rehearsal()
    const checked = await verifyCampaignStage(options)
    expect(checked.previous).toEqual(previous.pointer.selected)
    expect(checked.retained.map(item => item.ref)).toEqual([previous.pointer.selected, archive.pointer.selected])
    expect(checked.candidate).toEqual({ ref: candidate.pointer.selected, campaign: candidate.artifacts[0]!.file })
    expect((await readSelectedCampaign(source.client))?.ref).toEqual(previous.pointer.selected)

    // Select only in the test content source. The real title reader opens the exact exported bytes.
    source.select(candidate.pointer.selected)
    const selected = await readSelectedCampaign(source.client)
    expect(selected?.ref).toEqual(candidate.pointer.selected)
    expect(selected?.input).toEqual({ ...TWO_BANKS_V1, name: 'The Next Banks' })
    expect((await readCampaignRelease(previous.pointer.selected, source.client)).input).toEqual(TWO_BANKS_V1)
  })

  it('verifies every selected catalog entry before staging a single release', async () => {
    const { source, options, previous, archive } = rehearsal()
    const catalog = { schema: 2 as const, kingdoms: [{ kingdom: 'ridge', ref: archive.pointer.selected }],
      legacy: previous.pointer.selected }
    const stage = { ...options, observedPointer: catalog, expectedPrevious: catalog, retained: [] }
    const checked = await verifyCampaignStage(stage)
    expect(checked.previous).toEqual(catalog)
    expect(checked.retained.map(item => item.ref)).toEqual([previous.pointer.selected, archive.pointer.selected])
    source.objects.delete(archive.pointer.selected.manifest.path)
    await expect(verifyCampaignStage(stage)).rejects.toMatchObject({ status: 404 })
  })

  it('stops at a stale pointer, including when an expected empty selection has moved', async () => {
    const { source, options, archive } = rehearsal()
    await expect(verifyCampaignStage({ ...options, observedPointer: archive.pointer })).rejects.toThrow('previous selection changed')
    await expect(verifyCampaignStage({ ...options, expectedPrevious: null })).rejects.toThrow('previous selection changed')
    expect(source.reads).toEqual([])
    await expect(verifyCampaignStage({ ...options, observedPointer: undefined, expectedPrevious: null }))
      .resolves.toMatchObject({ previous: null })
  })

  it('rejects a missing candidate or archived payload and a changed immutable manifest', async () => {
    const { source, options, previous, archive, candidate } = rehearsal()
    source.objects.delete(candidate.artifacts[0]!.file.path)
    await expect(verifyCampaignStage(options)).rejects.toMatchObject({ status: 404 })
    source.objects.set(candidate.artifacts[0]!.file.path, candidate.artifacts[0]!.body)
    source.objects.delete(archive.artifacts[0]!.file.path)
    await expect(verifyCampaignStage(options)).rejects.toMatchObject({ status: 404 })
    source.objects.set(archive.artifacts[0]!.file.path, archive.artifacts[0]!.body)
    source.objects.set(previous.pointer.selected.manifest.path, previous.artifacts[1]!.body.replace('banks-q97-first', 'banks-q97-other'))
    await expect(verifyCampaignStage(options)).rejects.toThrow()
  })
})
