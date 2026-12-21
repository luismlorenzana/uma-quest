import { createHash } from 'node:crypto'
import { compileCampaignPresentationRelease, compileCampaignRelease, ELARION_CANON_POINTER, ELARION_POINTER, parseCampaignInput, presentationReview, TWO_BANKS_V1,
  type CampaignInput } from '@quest/domain/elarion'
import { describe, expect, it } from 'vitest'
import {
  promoteHostedRelease, readHostedSelection, readVerifiedCampaign, rollbackHostedRelease, stageHostedRelease, type ElarionStorage,
} from './publisher'

const measure = (value: Uint8Array | string) => ({
  bytes: Buffer.byteLength(value), sha256: createHash('sha256').update(value).digest('hex'),
})

function pack(release: string, kingdom?: string, missingPortrait = false, artHash?: string,
  edit?: (input: CampaignInput) => CampaignInput) {
  const image = Buffer.from('invented bytes for ' + release)
  const hash = { ...measure(image), ...(artHash && { sha256: artHash }) }
  const file = { path: 'elarion/art/fixture.' + hash.sha256 + '.png', ...hash }
  const portraits = Object.keys(TWO_BANKS_V1.actors).filter(actor => !missingPortrait || actor !== 'fern').map(actor => {
    const bytes = Buffer.from('invented portrait bytes for ' + actor)
    const pin = measure(bytes)
    return { actor, bytes, pin: { path: 'elarion/art/portrait-' + actor + '.' + pin.sha256 + '.png', ...pin } }
  })
  const plain: CampaignInput = { ...TWO_BANKS_V1, name: release,
    ...(kingdom && { waves: [{ districts: ['river', 'ridge'], after: [] }], kingdom: { id: kingdom, routes: {} } }), presentation: {
      files: { field: file, ...Object.fromEntries(portraits.map(({ actor, pin }) => ['portrait-' + actor, pin])) },
      actors: Object.fromEntries(portraits.map(({ actor }) => [actor, { portrait: 'portrait-' + actor,
        ...(actor === 'fern' && { field: { kind: 'image', image: 'field' } }) }])),
    } }
  const input = edit ? edit(plain) : plain
  const built = compileCampaignRelease(release, input, measure)
  const objects = new Map(built.artifacts.map(({ file, body }) => [file.path, Buffer.from(body)]))
  objects.set(file.path, image)
  for (const row of portraits) objects.set(row.pin.path, row.bytes)
  const report = presentationReview(parseCampaignInput(input))
  const presentation = { ...report, portraits: Object.fromEntries(report.portraits.map(row => [row.actor,
    { actorId: row.actorId, sha256: row.media?.sha256 }])) }
  const core = { schema: 1, decision: 'approved', candidate: built.pointer.selected, campaignSha256: built.artifacts[0]!.file.sha256 }
  return { candidate: built.pointer.selected, input, file, read: async (path: string) => objects.get(path) ?? null,
    approvals: { story: { ...core, scope: 'story', receipt: 'accepted-invented-story' },
      art: { ...core, scope: 'standard-art', receipt: 'approved-invented-art', assets: Object.fromEntries(built.media.map(pin => [pin.path, pin.sha256])), presentation } } }
}

function memoryStorage(selector: ElarionStorage['selector'] = ELARION_POINTER) {
  const objects = new Map<string, { generation: string; body: Uint8Array }>()
  let revision = 9_007_199_254_740_992n
  const put = (path: string, body: Uint8Array) => {
    const generation = (++revision).toString()
    objects.set(path, { generation, body: Buffer.from(body) })
    return generation
  }
  const guard = (path: string, generation: string) => {
    if ((objects.get(path)?.generation ?? '0') !== generation) throw Object.assign(new Error('stale generation'), { code: 412 })
  }
  const store: ElarionStorage = {
    selector,
    read: async path => objects.get(path)?.body ?? null,
    readPointer: async () => objects.get(selector) ?? null,
    write: async (path, bytes, expected) => { guard(path, expected); return put(path, bytes) },
    deletePointer: async expected => { guard(selector, expected); objects.delete(selector) },
  }
  return { store, objects, put }
}

function canonEntry(input: CampaignInput): CampaignInput {
  if (input.schema !== 2) throw new Error('Expected sister-pair fixture')
  const hall = 'hall'
  const opener = 'at-the-hall'
  return {
    ...input, startDistrict: hall, canon: { opening: opener, hub: { district: hall, place: hall, venue: 'hub' } },
    speakers: { ...input.speakers, keeper: 'Hall Keeper' },
    districts: { ...input.districts, [hall]: { ...input.districts.river!, name: 'Hall', seats: [] } },
    chapters: { ...input.chapters, [opener]: { kind: 'scene', scene: opener, district: hall, requires: [] },
      'road-report': { kind: 'scene', scene: 'road-report', district: hall, requires: [opener] } },
    scenes: { ...input.scenes, [opener]: { name: 'At the hall', steps: [{ speaker: 'keeper', text: 'The hall opens.' }] },
      'road-report': { name: 'Road report', steps: [{ speaker: 'keeper', text: 'The post is open.' }] } },
    presentation: { ...input.presentation, maps: { [hall]: {
      backdrop: 'field', start: hall, chapters: { [opener]: hall, 'road-report': hall }, places: { [hall]: { name: 'Hall', x: 50, y: 50 } },
      roads: [], venues: { hub: hall },
    } } },
  }
}

describe('hosted Elarion publisher', () => {
  it('binds canon publication to its own selector, exact hub media and separate approvals', async () => {
    const { store, objects, put } = memoryStorage(ELARION_CANON_POINTER)
    const prior = pack('old-story')
    const legacy = Buffer.from(JSON.stringify({ schema: 1, selected: prior.candidate }))
    put(ELARION_POINTER, legacy)
    const release = pack('invented-canon', undefined, false, undefined, canonEntry)
    const empty = await readHostedSelection(store)
    await expect(stageHostedRelease(store, prior.read, prior.candidate, empty)).rejects.toThrow('another selector')
    const oldStore = memoryStorage().store
    await expect(stageHostedRelease(oldStore, release.read, release.candidate, empty)).rejects.toThrow('another selector')
    const staged = await stageHostedRelease(store, release.read, release.candidate, empty)
    expect(staged.family).toBe('canon')
    const { art } = release.approvals
    const { presentation } = art
    expect(presentation.portraits).toHaveProperty('fern')
    expect(presentation.portraits).not.toHaveProperty('keeper')
    const keeper = { actorId: 'keeper', mode: 'text-only', consumers: ['scene/at-the-hall', 'scene/road-report'] }
    expect(presentation.textOnlySpeakers).toEqual({ keeper })
    expect(presentation.textOnlyFoes).toContain('foe/river-stores/patrol')
    expect(presentation.silhouettes).not.toContain('foe/river-stores/patrol')
    const wrongTextOnly = [undefined, {}, { keeper: { ...keeper, consumers: ['scene/at-the-hall'] } },
      { keeper: { ...keeper, actorId: 'fern' } }, { keeper: { ...keeper, portrait: 'field' } }]
    for (const value of wrongTextOnly) {
      await expect(promoteHostedRelease(store, staged, { ...release.approvals, art: {
        ...art, presentation: { ...presentation, textOnlySpeakers: value },
      } })).rejects.toThrow('text-only speaker approval')
    }
    await expect(promoteHostedRelease(store, staged, { ...release.approvals, art: {
      ...art, presentation: { ...presentation, textOnlyFoes: [] },
    } })).rejects.toThrow('text-only opponent approval')
    await expect(promoteHostedRelease(store, staged, { ...release.approvals, art: {
      ...art, presentation: { ...presentation, labelledSpeakers: { keeper: { ...keeper, fallback: 'labelled-silhouette' } } },
    } })).rejects.toThrow('Canon NPCs use text-only presentation')
    const manifest = JSON.parse(Buffer.from((await release.read(release.candidate.manifest.path))!).toString())
    const authored = JSON.parse(Buffer.from((await release.read(manifest.campaign.path))!).toString())
    expect(() => parseCampaignInput({ ...authored, presentation: {
      ...authored.presentation, actors: { ...authored.presentation.actors, keeper: { portrait: 'field' } },
    } })).toThrow('canon NPC dialogue is text-only')
    expect(() => parseCampaignInput({ ...authored, presentation: {
      ...authored.presentation, encounters: { 'river-stores': { foes: { patrol: 'field' } } },
    } })).toThrow('canon opponents use text-only combat cards')
    expect(await readHostedSelection(store)).toEqual(empty)
    await expect(promoteHostedRelease(oldStore, staged, release.approvals)).rejects.toThrow('another selector')
    await expect(promoteHostedRelease(store, staged, { story: release.approvals.story })).rejects.toThrow('standard-art')
    objects.delete(release.file.path)
    await expect(promoteHostedRelease(store, staged, release.approvals)).rejects.toThrow('Missing Elarion object')
    await stageHostedRelease(store, release.read, release.candidate, empty)
    const change = await promoteHostedRelease(store, staged, release.approvals)
    expect(change.after.selected).toEqual(release.candidate)
    expect(objects.get(ELARION_POINTER)?.body).toEqual(legacy)
    expect((await rollbackHostedRelease(store, change)).after).toEqual(empty)
    expect(objects.get(ELARION_POINTER)?.body).toEqual(legacy)
  })

  it('publishes an Art-only update with the same exact Story receipt and retains the prior release', async () => {
    const { store } = memoryStorage(ELARION_CANON_POINTER)
    const firstArt = pack('first-art', undefined, false, undefined, canonEntry)
    const nextArt = pack('next-art', undefined, false, undefined, canonEntry)
    const { backdrop: _image, ...hall } = firstArt.input.presentation!.maps!.hall!
    const storyInput = { ...firstArt.input, presentation: { maps: { hall } } }
    const buildStory = async (release: string, input: CampaignInput) => {
      const built = compileCampaignRelease(release, input, measure)
      const objects = new Map(built.artifacts.map(({ file, body }) => [file.path, Buffer.from(body)]))
      const verified = await readVerifiedCampaign(built.pointer.selected, async path => objects.get(path) ?? null)
      return { verified, objects, approval: {
        schema: 1, scope: 'story', decision: 'approved', receipt: 'accepted-story-only',
        candidate: verified.story.ref, campaignSha256: verified.story.campaign.sha256,
      } }
    }
    const original = await buildStory('approved-story', storyInput)
    const bind = (release: string, story: typeof original, art: typeof firstArt, predecessor?: typeof firstArt.candidate) => {
      const compiled = compileCampaignPresentationRelease(release, story.verified, art.input.presentation, measure,
        predecessor && { ref: predecessor, mapping: 'identity-v1' })
      const objects = new Map(compiled.artifacts.map(({ file, body }) => [file.path, Buffer.from(body)]))
      const approval = { schema: 1, decision: 'approved', scope: 'standard-art', receipt: 'approved-art',
        presentationSha256: compiled.presentationFile.sha256, assets: art.approvals.art.assets, presentation: art.approvals.art.presentation }
      return { compiled, ref: compiled.pointer.selected, approval,
        read: async (path: string) => objects.get(path) ?? story.objects.get(path) ?? art.read(path) }
    }
    expect(() => compileCampaignPresentationRelease('moved-hall', original.verified, { ...nextArt.input.presentation,
      maps: { hall: { ...nextArt.input.presentation!.maps!.hall!, places: { hall: { name: 'Another hall', x: 50, y: 50 } } } },
    }, measure)).toThrow('presentation changes Story map routes')

    const first = bind('canon-first-art', original, firstArt)
    const empty = await readHostedSelection(store)
    const staged = await stageHostedRelease(store, first.read, first.ref, empty)
    await expect(promoteHostedRelease(store, staged, { story: original.approval, art: firstArt.approvals.art }))
      .rejects.toThrow('standard-art approval does not match the presentation')
    const selected = await promoteHostedRelease(store, staged, { story: original.approval, art: first.approval })

    const refresh = bind('canon-refresh-art', original, nextArt, first.ref)
    expect(refresh.compiled.presentationFile.sha256).not.toBe(first.compiled.presentationFile.sha256)
    const next = await stageHostedRelease(store, refresh.read, refresh.ref, selected.after)
    await expect(promoteHostedRelease(store, next, { story: original.approval, art: first.approval }))
      .rejects.toThrow('standard-art approval does not match the presentation')
    const refreshed = await promoteHostedRelease(store, next, { story: original.approval, art: refresh.approval })
    const earlier = await readVerifiedCampaign(first.ref, store.read)
    const latest = await readVerifiedCampaign(refresh.ref, store.read)
    expect(latest.story).toEqual(earlier.story)
    expect(latest.input.presentation?.files?.field?.sha256).toBe(nextArt.file.sha256)
    expect(earlier.input.presentation?.files?.field?.sha256).toBe(firstArt.file.sha256)
    expect(earlier.input.scenes).toEqual(latest.input.scenes)

    const revised = await buildStory('changed-story', { ...storyInput, name: 'An amended Story' })
    const changed = bind('canon-revised-story', revised, nextArt, refresh.ref)
    const stagedStory = await stageHostedRelease(store, changed.read, changed.ref, refreshed.after)
    await expect(promoteHostedRelease(store, stagedStory, { story: original.approval, art: refresh.approval }))
      .rejects.toThrow('story approval does not match the candidate')
    expect((await readHostedSelection(store)).selected).toEqual(refresh.ref)
    expect((await promoteHostedRelease(store, stagedStory, { story: revised.approval, art: refresh.approval })).after.selected)
      .toEqual(changed.ref)
  })

  it('migrates the previous standalone selection and admits five approved kingdoms without replacing their peers', async () => {
    const { store, put, objects } = memoryStorage()
    const legacy = pack('old-pair')
    const blank = await readHostedSelection(store)
    const stagedLegacy = await stageHostedRelease(store, legacy.read, legacy.candidate, blank)
    const legacyChange = await promoteHostedRelease(store, stagedLegacy, legacy.approvals)
    const entries = ['brook', 'bramble', 'cairn', 'mere', 'willow'].map(kingdom => ({ kingdom, release: pack(kingdom + '-v1', kingdom) }))
    let observed = legacyChange.after
    for (const { release } of entries) {
      const staged = await stageHostedRelease(store, release.read, release.candidate, observed)
      expect(await readHostedSelection(store)).toEqual(observed)
      await expect(promoteHostedRelease(store, staged, { story: release.approvals.story })).rejects.toThrow('standard-art')
      expect(await readHostedSelection(store)).toEqual(observed)
      observed = (await promoteHostedRelease(store, staged, release.approvals)).after
    }
    const published = await readHostedSelection(store)
    expect(published.selected).toEqual({ schema: 2, legacy: legacy.candidate,
      kingdoms: entries.map(({ kingdom, release }) => ({ kingdom, ref: release.candidate })).sort((a, b) => a.kingdom.localeCompare(b.kingdom)) })
    const update = pack('brook-v2', 'brook')
    const peer = pack('willow-v2', 'willow')
    const updateChange = await promoteHostedRelease(store, await stageHostedRelease(store, update.read, update.candidate, published), update.approvals)
    const peerChange = await promoteHostedRelease(store, await stageHostedRelease(store, peer.read, peer.candidate, updateChange.after), peer.approvals)
    await expect(rollbackHostedRelease(store, updateChange)).rejects.toThrow('generation changed')
    await expect(rollbackHostedRelease(store, updateChange, published)).rejects.toThrow('generation changed')
    // A broken outgoing release does not prevent restoring the verified prior version.
    objects.delete(update.file.path)
    const rollback = await rollbackHostedRelease(store, updateChange, peerChange.after)
    expect(rollback.after.selected).toEqual({ schema: 2, legacy: legacy.candidate,
      kingdoms: entries.map(({ kingdom, release }) => ({ kingdom, ref: kingdom === 'willow' ? peer.candidate : release.candidate }))
        .sort((a, b) => a.kingdom.localeCompare(b.kingdom)) })
    await expect(rollbackHostedRelease(store, updateChange, rollback.after)).rejects.toThrow('catalog entry changed')
    const copied = objects.get(ELARION_POINTER)!.body
    put(ELARION_POINTER, copied)
    await expect(rollbackHostedRelease(store, peerChange, rollback.after)).rejects.toThrow('generation changed')
    expect(objects.has(update.candidate.manifest.path)).toBe(true)
  })

  it('preserves a schema-1 kingdom when promoting another slot, and rolls back a first admission independently', async () => {
    const { store, put } = memoryStorage()
    const old = pack('old-kingdom', 'lake')
    const empty = await readHostedSelection(store)
    await stageHostedRelease(store, old.read, old.candidate, empty)
    put(ELARION_POINTER, Buffer.from(JSON.stringify({ schema: 1, selected: old.candidate })))
    const legacy = await readHostedSelection(store)
    const standalone = pack('separate-pair')
    const staged = await stageHostedRelease(store, standalone.read, standalone.candidate, legacy)
    const change = await promoteHostedRelease(store, staged, standalone.approvals)
    expect(change.after.selected).toEqual({ schema: 2, legacy: standalone.candidate, kingdoms: [{ kingdom: 'lake', ref: old.candidate }] })
    const result = await rollbackHostedRelease(store, change)
    expect(result.after.selected).toEqual({ schema: 2, kingdoms: [{ kingdom: 'lake', ref: old.candidate }] })
    const clean = memoryStorage().store
    const first = await promoteHostedRelease(clean, await stageHostedRelease(clean, old.read, old.candidate, empty), old.approvals)
    expect((await rollbackHostedRelease(clean, first)).after).toEqual(empty)
  })

  it('blocks withdrawn art in a new candidate and can retain an older release after its media is withdrawn', async () => {
    const { store, put, objects } = memoryStorage()
    const digest = 'c0e0f09d3ad09f1ddc6e7fd9b7206ecb1e9538da819d4940f92e881cbc4bb06a'
    const archived = pack('older-pair', undefined, false, digest)
    const empty = await readHostedSelection(store)
    await expect(stageHostedRelease(store, archived.read, archived.candidate, empty)).rejects.toThrow('pins retired Quest art')
    expect(objects.size).toBe(0)

    const oldPaths = [archived.candidate.manifest.path, ...Object.keys(archived.approvals.art.assets)
      .filter(path => path !== archived.file.path)]
    const manifest = JSON.parse(Buffer.from((await archived.read(archived.candidate.manifest.path))!).toString())
    for (const path of [...oldPaths, manifest.campaign.path]) put(path, (await archived.read(path))!)
    put(ELARION_POINTER, Buffer.from(JSON.stringify({ schema: 1, selected: archived.candidate })))
    const previous = await readHostedSelection(store)
    await expect(promoteHostedRelease(store, { schema: 1, candidate: archived.candidate, retained: [], previous }))
      .rejects.toThrow('pins retired Quest art')

    const next = pack('pair-restaged')
    const stage = await stageHostedRelease(store, next.read, next.candidate, previous)
    expect(stage.retained).toEqual([archived.candidate])
    const promoted = await promoteHostedRelease(store, stage, next.approvals)
    expect((await rollbackHostedRelease(store, promoted)).after.selected).toEqual(archived.candidate)
  })

  it('requires separate Story and standard Art approvals pinned to the candidate and all media', async () => {
    const { store } = memoryStorage()
    const release = pack('approval-target')
    const other = pack('other-approved')
    const empty = await readHostedSelection(store)
    const stage = await stageHostedRelease(store, release.read, release.candidate, empty)
    await expect(promoteHostedRelease(store, stage)).rejects.toThrow('Missing Elarion story approval')
    await expect(promoteHostedRelease(store, stage, { story: release.approvals.story })).rejects.toThrow('Missing Elarion standard-art approval')
    await expect(promoteHostedRelease(store, stage, other.approvals)).rejects.toThrow('story approval does not match')
    await expect(promoteHostedRelease(store, stage, { ...release.approvals, art: other.approvals.art }))
      .rejects.toThrow('standard-art approval does not match the candidate')
    await expect(promoteHostedRelease(store, stage, { ...release.approvals,
      story: { ...release.approvals.story, campaignSha256: '1'.repeat(64) },
    })).rejects.toThrow('story approval does not match the candidate')
    await expect(promoteHostedRelease(store, stage, { ...release.approvals, art: { ...release.approvals.art, assets: {} } }))
      .rejects.toThrow('approval does not match the pinned media')
    const { presentation } = release.approvals.art
    await expect(promoteHostedRelease(store, stage, { ...release.approvals,
      art: { ...release.approvals.art, presentation: { ...presentation, noImage: [] } },
    })).rejects.toThrow('noImage fallback consumers')
    const first = Object.keys(presentation.portraits)[0]!
    await expect(promoteHostedRelease(store, stage, { ...release.approvals,
      art: { ...release.approvals.art, presentation: { ...presentation,
        portraits: { ...presentation.portraits, [first]: { actorId: 'another-actor', sha256: presentation.portraits[first]?.sha256 } },
      } },
    })).rejects.toThrow('active-cast portraits')
    expect(await readHostedSelection(store)).toEqual(empty)
  })

  it('blocks a missing active-cast portrait even when both receipt scopes match', async () => {
    const { store } = memoryStorage()
    const release = pack('missing-active-portrait', undefined, true)
    const empty = await readHostedSelection(store)
    const stage = await stageHostedRelease(store, release.read, release.candidate, empty)
    await expect(promoteHostedRelease(store, stage, release.approvals)).rejects.toThrow('active-cast portraits missing: fern')
    const { art, story } = release.approvals
    await expect(promoteHostedRelease(store, stage, { story, art: { ...art, presentation: {
      ...art.presentation, labelledSpeakers: { fern: { actorId: 'fern', fallback: 'labelled-silhouette', consumers: ['roster'] } },
    } } })).rejects.toThrow('active-cast portraits missing: fern')
    expect(await readHostedSelection(store)).toEqual(empty)
  })

  it('admits a labelled scene speaker for the exact candidate and the exact approved consumers', async () => {
    const { store } = memoryStorage()
    const release = pack('harbor-labels', undefined, false, undefined, input => {
      const scene = input.scenes['river-plan']!
      return { ...input, speakers: { ...input.speakers, 'lock-keeper': 'Lock keeper' },
        scenes: { ...input.scenes, 'river-plan': { ...scene, steps: [
          { speaker: 'lock-keeper', text: 'The lock is open.' }, ...scene.steps,
        ] } } }
    })
    const { art, story } = release.approvals
    const { 'lock-keeper': _, ...portraits } = art.presentation.portraits
    const fallback = { actorId: 'lock-keeper', fallback: 'labelled-silhouette', consumers: ['scene/river-plan'] }
    const labelled = (rows: Record<string, typeof fallback>) => ({
      story, art: { ...art, presentation: { ...art.presentation, portraits, labelledSpeakers: rows } },
    })
    const expected = await readHostedSelection(store)
    const stage = await stageHostedRelease(store, release.read, release.candidate, expected)
    await expect(promoteHostedRelease(store, stage, release.approvals)).rejects.toThrow('active-cast portraits missing: lock-keeper')
    await expect(promoteHostedRelease(store, stage, labelled({ 'other-speaker': fallback }))).rejects.toThrow('portraits missing: lock-keeper')
    await expect(promoteHostedRelease(store, stage, labelled({ 'lock-keeper': { ...fallback, consumers: ['scene/ridge-plan'] } })))
      .rejects.toThrow('portraits missing: lock-keeper')
    const approvals = labelled({ 'lock-keeper': fallback })
    await expect(promoteHostedRelease(store, stage, { ...approvals, art: { ...approvals.art, decision: 'pending' } }))
      .rejects.toThrow('standard-art approval does not match')
    await expect(promoteHostedRelease(store, stage, { ...approvals, art: { ...approvals.art, candidate: pack('other-release').candidate } }))
      .rejects.toThrow('standard-art approval does not match')
    expect(await readHostedSelection(store)).toEqual(expected)
    const result = await promoteHostedRelease(store, stage, approvals)
    expect(result.after.selected).toEqual(release.candidate)
    expect((await rollbackHostedRelease(store, result)).after).toEqual(expected)
  })

  it('reviews farewell speakers and the rendered coverage of venue and beat cues', async () => {
    const { store } = memoryStorage()
    const release = pack('date-cue-review', undefined, false, undefined, input => {
      if (input.schema !== 2) throw new Error('Expected a Crownwheel fixture')
      const route = input.crownwheel.dates.fern!
      return {
        ...input, speakers: { ...input.speakers, 'inn-keeper': 'Inn keeper' },
        crownwheel: { ...input.crownwheel, dates: { ...input.crownwheel.dates, fern: {
          ...route, visit: [...route.visit, { text: 'The lamps are lit.' }],
          farewell: [{ speaker: 'inn-keeper', text: 'The gate is open.' }],
        } } },
        presentation: { ...input.presentation, dates: { fern: {
          visit: { venue: 'hub', beats: { '0': 'field' } },
          night: { venue: 'river-inn', beats: { '0': 'field' } },
          farewell: { venue: 'hub', splash: 'field' },
        } } },
      }
    })
    const { noImage } = release.approvals.art.presentation
    expect(noImage.filter(id => id.startsWith('date/fern/'))).toEqual([
      'date/fern/farewell/river-inn', 'date/fern/invitation/hub', 'date/fern/invitation/river-inn',
      'date/fern/night/hub', 'date/fern/visit/hub', 'date/fern/visit/river-inn',
    ])
    const expected = await readHostedSelection(store)
    const stage = await stageHostedRelease(store, release.read, release.candidate, expected)
    await expect(promoteHostedRelease(store, stage, release.approvals)).rejects.toThrow('active-cast portraits missing: inn-keeper')
    expect(await readHostedSelection(store)).toEqual(expected)
  })

  it('uploads immutable candidate media and campaign, preserves Concord, and rolls back to both prior forms', async () => {
    const { store, objects, put } = memoryStorage()
    put('story/index.json', Buffer.from('concord'))
    const empty = await readHostedSelection(store)
    const first = pack('banks-hosted-one')
    const next = pack('banks-hosted-two')
    const stageA = await stageHostedRelease(store, first.read, first.candidate, empty)
    expect(await readHostedSelection(store)).toEqual(empty)
    const firstChange = await promoteHostedRelease(store, stageA, first.approvals)
    const stageB = await stageHostedRelease(store, next.read, next.candidate, firstChange.after)
    expect(stageB.retained).toEqual([first.candidate])
    expect(await readHostedSelection(store)).toEqual(firstChange.after)
    const secondChange = await promoteHostedRelease(store, stageB, next.approvals)
    expect((await readHostedSelection(store)).selected).toEqual(next.candidate)
    expect(secondChange.approvals).toEqual({ story: 'accepted-invented-story', art: 'approved-invented-art' })
    expect(objects.has(first.file.path)).toBe(true)
    // Broken current bytes must not prevent restoring a verified predecessor.
    objects.delete(next.file.path)
    const rollback = await rollbackHostedRelease(store, secondChange)
    expect(rollback.after.selected).toEqual(first.candidate)
    await expect(rollbackHostedRelease(store, firstChange)).rejects.toThrow('generation changed')
    const initial = memoryStorage().store
    const firstOnEmpty = await promoteHostedRelease(initial, await stageHostedRelease(initial, first.read, first.candidate, empty), first.approvals)
    expect((await rollbackHostedRelease(initial, firstOnEmpty)).after).toEqual(empty)
    expect(objects.has(next.candidate.manifest.path)).toBe(true)
    expect(Buffer.from(objects.get('story/index.json')!.body).toString()).toBe('concord')
  })

  it('rejects a stale generation even when the selected bytes are identical', async () => {
    const { store, objects, put } = memoryStorage()
    const first = pack('banks-one')
    const fresh = await promoteHostedRelease(store, await stageHostedRelease(store, first.read, first.candidate, await readHostedSelection(store)), first.approvals)
    const next = pack('banks-two')
    const staged = await stageHostedRelease(store, next.read, next.candidate, fresh.after)
    const pointer = objects.get(ELARION_POINTER)!.body
    const concurrent = { ...store, async write(path: string, bytes: Uint8Array, expected: string) {
      if (path === ELARION_POINTER) put(path, pointer)
      return store.write(path, bytes, expected)
    } }
    await expect(promoteHostedRelease(concurrent, staged, next.approvals)).rejects.toMatchObject({ code: 412 })
    await expect(promoteHostedRelease(store, staged, next.approvals)).rejects.toThrow('generation changed')
    expect((await readHostedSelection(store)).selected).toEqual(first.candidate)
  })

  it('recovers an interrupted immutable upload and refuses missing or mismatched readback', async () => {
    const { store, objects, put } = memoryStorage()
    const release = pack('interrupted')
    const expected = await readHostedSelection(store)
    const sourceWithoutArt = (path: string) => path === release.file.path ? Promise.resolve(null) : release.read(path)
    await expect(stageHostedRelease(store, sourceWithoutArt, release.candidate, expected)).rejects.toThrow('Missing Elarion object')
    const interrupted = { ...store, async write(path: string, body: Uint8Array, generation: string) {
      if (path === release.candidate.manifest.path) throw new Error('interrupted transport')
      return store.write(path, body, generation)
    } }
    await expect(stageHostedRelease(interrupted, release.read, release.candidate, expected)).rejects.toThrow('interrupted transport')
    expect(objects.has(release.file.path)).toBe(true)
    expect(objects.has(ELARION_POINTER)).toBe(false)
    const fileVersion = objects.get(release.file.path)!.generation
    const stage = await stageHostedRelease(store, release.read, release.candidate, expected)
    expect(objects.get(release.file.path)?.generation).toBe(fileVersion)
    put(release.file.path, Buffer.from('mismatch'))
    await expect(stageHostedRelease(store, release.read, release.candidate, expected)).rejects.toThrow('readback mismatch')
    await expect(promoteHostedRelease(store, stage, release.approvals)).rejects.toThrow('readback mismatch')
    expect(await readHostedSelection(store)).toEqual(expected)
  })
})
