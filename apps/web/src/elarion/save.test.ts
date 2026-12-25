import 'fake-indexeddb/auto'
import { createHash } from 'node:crypto'
import { newSave } from '@quest/domain'
import {
  FLINTMERE_REF, ELARION_POINTER, newCampaign, readyChapters, replayBattle, resolveDialogue, sceneOf, startBattle, wardrobeLook,
  type AuthoredRef, type CampaignAdoption, type Command, type LegacyCampaign,
} from '@quest/domain/elarion'
import Dexie from 'dexie'
import { beforeAll, describe, expect, it } from 'vitest'
import { contentSource } from './test-content'
import { openPresentationArt } from './art'
import { readSaveRow, writeSaveRow } from '../save/db'
import { FLINTMERE, openFlintmere } from './fixture-releases'
import { adoptionOf, readCampaignRelease, readSelectedCampaign, type LoadedRelease } from './pack'
import {
  adoptRelease, elarionDB, expeditionProfiles, loadProfile, openAuthored, resumeArchive, saveExpeditionAction, type Profile,
} from './save'

function inventedCampaign(prompt = 'Which trail?', hp = 3) {
  const district = (name: string, seat: string) => ({
    name, seats: [seat], completion: { name: 'Patrol complete', text: 'The trails are open.' },
    places: { village: 'Village', crossing: 'Crossing', keep: 'Watchtower', neighbor: 'Cottages', source: 'Ridge' },
  })
  return {
    schema: 1, name: 'The Two Trails',
    actors: {
      nettle: { id: 'nettle', name: 'Nettle', maxHp: 20, weapon: 'blade', gift: 'sweep', technique: 'lunge' },
      bracken: { id: 'bracken', name: 'Bracken', maxHp: 21, weapon: 'bow', gift: 'pin', technique: 'volley' },
    },
    speakers: {}, seats: { east: { actor: 'nettle' }, west: { actor: 'bracken' } },
    districts: { orchard: district('Orchard', 'east'), quarry: district('Quarry', 'west') },
    scenes: {
      'orchard-start': { name: 'Orchard daybreak', steps: [{ speaker: 'nettle', text: 'The orchard trail is marked.' }] },
      'quarry-start': { name: 'Quarry daybreak', steps: [{ speaker: 'bracken', text: 'The quarry trail is marked.' }] },
      crossroads: { name: 'Crossroads', steps: [{
        choice: 'trail', prompt, options: [
          { id: 'high', label: 'Take the ridge', then: [{ text: 'The ridge is clear.' }] },
          { id: 'low', label: 'Take the creek', then: [{ text: 'The creek is clear.' }] },
        ],
      }] },
      'homecoming': { name: 'Homecoming', steps: [{ when: 'trail', is: 'high', then: [{ text: 'The ridge is behind us.' }] }, { text: 'Welcome back.' }] },
    },
    chapters: {
      first: { kind: 'scene', district: 'orchard', requires: [] as string[], opening: 'east', scene: 'orchard-start' },
      second: { kind: 'scene', district: 'quarry', requires: [] as string[], opening: 'west', scene: 'quarry-start' },
      parley: { kind: 'scene', district: 'orchard', requires: ['first', 'second'], scene: 'crossroads' },
      patrol: { kind: 'encounter', district: 'orchard', requires: ['parley'], rule: 'claim', encounter: 'watch',
        name: 'Watchtower', action: 'Begin patrol', text: 'Open the trail.' },
      returned: { kind: 'scene', district: 'orchard', requires: ['patrol'], scene: 'homecoming' },
    },
    encounters: { watch: { objective: { kind: 'defeat' }, foes: [
      { id: 'sentry', name: 'Sentry', maxHp: hp, shield: 1, weak: 'blade', power: 2, targets: ['nettle'] },
    ] } },
    projects: FLINTMERE.input.projects,
    companies: FLINTMERE.input.companies,
  }
}

async function act(profile: Profile, release: LoadedRelease, command: Command) {
  const next = await saveExpeditionAction(profile, release, command)
  expect(next.campaign.revision).toBe(profile.campaign.revision + 1)
  return next
}

async function opening(profile: Profile, release: LoadedRelease, id: string) {
  const opened = await act(profile, release, { kind: 'chapter', id })
  return act(opened, release, { kind: 'skip' })
}

function legacy(overrides: Partial<LegacyCampaign>): LegacyCampaign {
  const { chapter: _, completed: __, ...state } = newCampaign(FLINTMERE.input)
  return { ...state, ...overrides, version: 1 }
}

describe('Elarion release and profile contract', () => {
  beforeAll(async () => {
    // Start with the shipped database schema, then let the new reader upgrade it.
    const database = new Dexie('uma-quest-elarion')
    database.version(1).stores({ expeditions: '' })
    await database.table<LegacyCampaign, string>('expeditions').put(
      legacy({ phase: 'scene', scene: 'academy', cursor: 2, revision: 42 }), 'legacy-choice',
    )
    database.close()
  })

  it('authenticates the selected release and rejects missing, altered, and invalid campaign content', async () => {
    const source = contentSource()
    expect(await readSelectedCampaign(source.client)).toBeNull()
    const ref = source.stage('trails-v1', inventedCampaign())
    source.select(ref)
    const id = 'soul-00000000-0000-4000-8000-000000000001'
    source.objects.set('elarion/canon-roster-v2.json', JSON.stringify({ schemaVersion: 1,
      souls: [{ id, displayName: 'Ada Vale', keywords: ['curious', 'patient'] }],
      editions: { 'uma-quest': { release: ref.manifest.sha256, slots: [id, null] } },
    }))
    const selected = (await readSelectedCampaign(source.client))!
    expect(selected.ref).toEqual(ref)
    expect(selected.input.name).toBe('The Two Trails')
    expect(selected.input.actors.nettle).toMatchObject({ id: 'nettle', name: 'Nettle' })
    expect(selected.canonRoster?.get('nettle')).toMatchObject({ id, displayName: 'Ada Vale' })
    expect(source.reads.slice(1)).toEqual([ELARION_POINTER, ref.manifest.path,
      JSON.parse(source.objects.get(ref.manifest.path)!).campaign.path, 'elarion/canon-roster-v2.json'])

    const bad = inventedCampaign()
    bad.chapters.parley.requires.push('missing')
    source.select(source.stage('trails-missing-chapter', bad))
    await expect(readSelectedCampaign(source.client)).rejects.toThrow('missing reference missing')
    const cycle = inventedCampaign()
    cycle.chapters.first.requires.push('parley')
    await expect(readCampaignRelease(source.stage('trails-cycle', cycle), source.client)).rejects.toThrow('dependency cycle')
    const seat = inventedCampaign()
    seat.seats.east.actor = 'missing-actor'
    await expect(readCampaignRelease(source.stage('trails-broken-seat', seat), source.client)).rejects.toThrow('missing-actor')
    const battle = inventedCampaign()
    battle.encounters.watch.foes[0]!.targets = ['bracken']
    await expect(readCampaignRelease(source.stage('trails-broken-battle', battle), source.client)).rejects.toThrow('unknown battle target')
    const script = inventedCampaign()
    script.scenes['orchard-start'].steps[0]!.speaker = 'missing-speaker'
    await expect(readCampaignRelease(source.stage('trails-broken-script', script), source.client)).rejects.toThrow('unknown speaker')
    const unlinked = inventedCampaign()
    unlinked.chapters.patrol.encounter = 'missing-battle'
    await expect(readCampaignRelease(source.stage('trails-missing-battle', unlinked), source.client)).rejects.toThrow('missing-battle')
    source.objects.set(ref.manifest.path, source.objects.get(ref.manifest.path)!.replace('trails-v1', 'trails-v2'))
    await expect(readCampaignRelease(ref, source.client)).rejects.toThrow()
    const missing = source.stage('trails-partial', inventedCampaign('Another trail?'))
    source.select(missing)
    source.objects.delete(JSON.parse(source.objects.get(missing.manifest.path)!).campaign.path)
    await expect(readSelectedCampaign(source.client)).rejects.toMatchObject({ status: 404 })
  })

  it('resumes the old choice and frozen tactical input after selection changes, then settles once', async () => {
    const source = contentSource()
    const pinImage = (key: string, text: string) => {
      const sha256 = createHash('sha256').update(text).digest('hex')
      const path = 'elarion/art/' + key + '.' + sha256 + '.png'
      source.objects.set(path, text)
      return { path, bytes: Buffer.byteLength(text), sha256 }
    }
    const old = pinImage('old-portrait', 'retired portrait')
    const base = pinImage('approved-base', 'same actor approved plate')
    const v1 = source.stage('trails-v1', { ...inventedCampaign(), presentation: {
      files: { old, base }, wardrobe: { nettle: { actorId: 'invented-nettle', roster: 'spring',
        looks: { spring: { base: 'base', expressions: { neutral: 'old' } } } } },
    } })
    source.select(v1)
    const release = (await readSelectedCampaign(source.client))!
    const starts = await Promise.all([openAuthored('pinned', release), openAuthored('pinned', release)])
    let profile = starts[0]
    expect(starts[1]).toEqual(profile)
    profile = await opening(profile, release, 'second')
    expect(readyChapters(release.input, profile.campaign)).toEqual(['first'])
    profile = await opening(profile, release, 'first')
    const paused = profile
    expect(paused.campaign.scene).toBe('parley')
    const v2 = source.stage('trails-v2', inventedCampaign('Which new trail?'), v1)
    source.select(v2)
    const candidate = (await readSelectedCampaign(source.client))!
    expect(adoptionOf(paused.campaign, release, candidate)).toBe('busy')
    await expect(adoptRelease(paused, release, candidate)).rejects.toThrow('Finish the current scene')
    profile = await loadProfile(paused.account, paused.id)
    const pinned = await readCampaignRelease(profile.ref, source.client)
    expect(profile).toEqual(paused)
    expect(resolveDialogue(sceneOf(pinned.input, 'parley').steps, profile.campaign.choices)[0]).toMatchObject({ prompt: 'Which trail?' })
    expect(resolveDialogue(sceneOf(candidate.input, 'parley').steps, {})[0]).toMatchObject({ prompt: 'Which new trail?' })

    profile = await act(profile, pinned, { kind: 'choose', id: 'trail', option: 'high' })
    profile = await act(profile, pinned, { kind: 'skip' })
    profile = await act(profile, pinned, { kind: 'start' })
    const frozen = profile.campaign.battle!
    const v3 = source.stage('trails-v3', inventedCampaign('Which new trail?', 13), v2)
    source.select(v3)
    source.objects.delete(old.path)
    expect((await readSelectedCampaign(source.client))?.ref).toEqual(v3)
    profile = await loadProfile(profile.account, profile.id)
    const resumed = await readCampaignRelease(profile.ref, source.client)
    expect(resumed.ref).toEqual(v1)
    const look = wardrobeLook(resumed.input.presentation, 'nettle')
    const read = (file: typeof base) => source.client.pack(file.path, file)
    await expect(openPresentationArt(resumed.input.presentation!, look.portrait!, look.portraitBackup,
      'ready', read, async ({ file }) => new TextDecoder().decode(await read(file))))
      .resolves.toBe('same actor approved plate')
    expect(profile.campaign.choices.trail).toBe('high')
    expect(profile.campaign.battle).toEqual(frozen)
    expect(frozen.input.foes[0]?.maxHp).toBe(3)
    profile = await act(profile, pinned, { kind: 'fight', action: { actor: 'nettle', kind: 'strike', target: 'sentry' } })
    expect(replayBattle(frozen.input, profile.campaign.battle!.actions)).toEqual(profile.campaign.battle)
    const result = await Promise.all([
      saveExpeditionAction(profile, pinned, { kind: 'resolve' }),
      saveExpeditionAction(profile, pinned, { kind: 'resolve' }),
    ])
    expect(result[1]).toEqual(result[0])
    profile = result[0]
    expect(profile.campaign.provisions).toBe(7)
    expect(profile.receipts.filter(r => r.kind === 'battle')).toEqual([
      { kind: 'battle', chapter: 'patrol', result: 'victory', provisions: 7, ref: v1, revision: profile.campaign.revision },
    ])
    profile = await act(profile, pinned, { kind: 'skip' })
    expect(profile.campaign.phase).toBe('complete')
    expect(resolveDialogue(sceneOf(pinned.input, 'parley').steps, profile.campaign.choices)[1]).toEqual({ text: 'The ridge is clear.' })
    expect(await loadProfile(profile.account, profile.id)).toEqual(profile)
  })

  it('adopts an idle identity mapping, retains its archive, and keeps an incompatible successor separate', async () => {
    const source = contentSource()
    const v1 = source.stage('trails-v1', inventedCampaign())
    const original = await readCampaignRelease(v1, source.client)
    const profile = await opening(await openAuthored('adoption', original), original, 'first')
    const v2 = source.stage('trails-v2', inventedCampaign('A new trail?'), v1)
    const candidate = await readCampaignRelease(v2, source.client)
    expect(adoptionOf(profile.campaign, original, candidate)).toBe('compatible')
    const updated = await adoptRelease(profile, original, candidate)
    expect(updated.id).toBe(profile.id)
    expect(updated.ref).toEqual(v2)
    expect(updated.campaign).toEqual({ ...profile.campaign, revision: profile.campaign.revision + 1 })
    await expect(saveExpeditionAction(profile, original, { kind: 'chapter', id: 'second' })).rejects.toThrow('switched releases')

    const archive = (await expeditionProfiles(profile.account)).archives[0]!
    const restored = await resumeArchive(profile.account, archive.id, archive.archivedRevision, await readCampaignRelease(archive.ref, source.client))
    expect(restored.id).not.toBe(profile.id)
    expect(restored.ref).toEqual(v1)
    expect(restored.campaign).toEqual(profile.campaign)
    await opening(restored, original, 'second')
    expect((await expeditionProfiles(profile.account)).archives[0]).toEqual(archive)

    const invalidReplay = inventedCampaign('A new trail?')
    invalidReplay.scenes['orchard-start'].steps[0]!.text = 'This was never spoken.'
    const newJournal = await readCampaignRelease(source.stage('trails-journal', invalidReplay, v2), source.client)
    expect(adoptionOf(updated.campaign, candidate, newJournal)).toBe('incompatible')

    const v3 = source.stage('trails-v3', inventedCampaign('A new trail?', 13), v2)
    const incompatible = await readCampaignRelease(v3, source.client)
    await expect(adoptRelease(updated, candidate, incompatible)).rejects.toThrow('needs a new expedition')
    expect(await loadProfile(profile.account, profile.id)).toEqual(updated)
    const separate = await openAuthored(profile.account, incompatible)
    expect(separate.id).not.toBe(profile.id)
    expect(separate.campaign.read).toEqual([])
    expect((await expeditionProfiles(profile.account)).profiles).toHaveLength(3)
  })

  it('continues a completed expedition into an appended chapter and preserves the prior archive', async () => {
    const source = contentSource()
    const v1 = source.stage('trails-v1', inventedCampaign())
    const original = await readCampaignRelease(v1, source.client)
    let profile = await opening(await openAuthored('series', original), original, 'first')
    profile = await opening(profile, original, 'second')
    profile = await act(profile, original, { kind: 'choose', id: 'trail', option: 'high' })
    profile = await act(profile, original, { kind: 'skip' })
    profile = await act(profile, original, { kind: 'start' })
    profile = await act(profile, original, { kind: 'fight', action: { actor: 'nettle', kind: 'strike', target: 'sentry' } })
    profile = await act(profile, original, { kind: 'resolve' })
    profile = await act(profile, original, { kind: 'skip' })
    expect(profile.campaign.phase).toBe('complete')

    const input = inventedCampaign()
    const sequel = {
      ...input,
      chapters: { ...input.chapters, reunion: { kind: 'scene', district: 'quarry', requires: ['returned'], scene: 'reunion' } },
      scenes: { ...input.scenes, reunion: { name: 'Reunion', steps: [{ text: 'The quarry can open again.' }] } },
    }
    const strict = await readCampaignRelease(source.stage('trails-strict', sequel, v1), source.client)
    expect(adoptionOf(profile.campaign, original, strict)).toBe('incompatible')
    const edited = {
      ...sequel,
      chapters: { ...sequel.chapters, returned: { ...input.chapters.returned, requires: ['parley'] } },
    }
    const changed = await readCampaignRelease(source.stage('trails-edited', edited, v1, 'append-only-v1'), source.client)
    expect(adoptionOf(profile.campaign, original, changed)).toBe('incompatible')
    const v2 = source.stage('trails-v2', sequel, v1, 'append-only-v1')
    source.select(v2)
    const candidate = (await readSelectedCampaign(source.client))!
    const [update, duplicate] = await Promise.allSettled([
      adoptRelease(profile, original, candidate), adoptRelease(profile, original, candidate),
    ])
    expect(update.status).toBe('fulfilled')
    expect(duplicate.status).toBe('rejected')
    if (update.status !== 'fulfilled') throw update.reason
    const updated = update.value
    expect(updated.id).toBe(profile.id)
    expect(updated.ref).toEqual(v2)
    expect(updated.campaign).toMatchObject({
      phase: 'scene', scene: 'reunion', read: profile.campaign.read,
      choices: profile.campaign.choices, provisions: profile.campaign.provisions,
    })
    expect(updated.receipts.slice(0, -1)).toEqual(profile.receipts)
    const after = await act(updated, candidate, { kind: 'skip' })
    expect(after.campaign.read.at(-1)).toBe('reunion')

    const { archives } = await expeditionProfiles(profile.account)
    expect(archives).toHaveLength(1)
    const archived = archives[0]!
    const restored = await resumeArchive(profile.account, archived.id, archived.archivedRevision, original)
    expect(restored.campaign).toEqual(profile.campaign)
    expect(restored.receipts).toEqual(profile.receipts)
    expect(await loadProfile(profile.account, profile.id)).toEqual(after)
  })

  it('migrates real v1 shapes without touching Concord and serializes two tabs paying one cost', async () => {
    const account = 'legacy-shared-account'
    const saved = legacy({ phase: 'castle', castle: true, provisions: 9, choices: { district: 'stores' },
      read: ['vesper', 'reed', 'ember', 'rowan', 'linden', 'meet', 'academy', 'reckon', 'crowned', 'warning'], revision: 81 })
    await elarionDB.expeditions.put(saved, account)
    const concord = { id: 'main' as const, uid: account, revision: 12, dirty: true, lastSyncedAt: null,
      save: { ...newSave(account, '2026-01-01T00:00:00.000Z'), gold: 153 } }
    await writeSaveRow(concord)
    const profile = await openFlintmere(account)
    expect(profile.ref).toEqual(FLINTMERE_REF)
    expect(profile.campaign).toMatchObject({ version: 2, chapter: 'defense', completed: ['road', 'district', 'claim'], revision: 81, provisions: 9 })
    const cost = { kind: 'build', project: 'bridge' } as const
    const [a, b] = await Promise.all([saveExpeditionAction(profile, FLINTMERE, cost), saveExpeditionAction(profile, FLINTMERE, cost)])
    expect(a).toEqual(b)
    expect(a.campaign.provisions).toBe(6)
    expect(a.receipts).toEqual([{ kind: 'cost', item: 'bridge', provisions: -3, ref: FLINTMERE_REF, revision: 82 }])
    expect((await openFlintmere('other-account')).campaign.phase).toBe('openings')
    expect(await elarionDB.expeditions.get(account)).toEqual(saved)
    expect(await readSaveRow(account)).toEqual({ ...concord, migrated: false })

    const choice = await openFlintmere('legacy-choice')
    expect(choice.campaign).toMatchObject({ scene: 'academy', cursor: 2, revision: 42 })
    expect(resolveDialogue(sceneOf(FLINTMERE.input, 'academy').steps, {})[choice.campaign.cursor]).toMatchObject({ choice: 'district' })

    const frozen = startBattle({ version: 1, id: 'road', allies: Object.values(FLINTMERE.input.actors),
      ...FLINTMERE.input.encounters.road!, focus: 1 })
    await elarionDB.expeditions.put(legacy({ phase: 'battle', battle: frozen, revision: 30 }), 'legacy-battle')
    const resumed = await openFlintmere('legacy-battle')
    expect(resumed.campaign).toMatchObject({ phase: 'battle', chapter: 'road', battle: frozen, revision: 30 })
  })
})
