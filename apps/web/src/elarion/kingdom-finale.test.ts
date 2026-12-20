import 'fake-indexeddb/auto'
import {
  applyCommand, completedKingdom, districtChapters, ELARION_POINTER, finaleProgress, newCampaign, parseCampaignInput, PRISM_SIDES, TWO_BANKS_V1,
  type Campaign, type WorldEvidence,
} from '@quest/domain/elarion'
import { describe, expect, it, vi } from 'vitest'
import { adoptionOf, readCampaignMenu, readCampaignRelease, type ElarionFiles } from './pack'
import { elarionDB, loadProfile, openAuthored, readWorldEvidence, resumeArchive, saveExpeditionAction } from './save'
import { contentSource } from './test-content'

const menuFiles = vi.hoisted(() => ({ current: undefined as ElarionFiles | undefined }))
vi.mock('../content/client', () => ({ CONTENT: { pack: (...args: Parameters<ElarionFiles['pack']>) => menuFiles.current!.pack(...args) } }))

if (TWO_BANKS_V1.schema !== 2) throw new Error('Expected sister districts')
const base = TWO_BANKS_V1
const routes = {
  academy: { act: 2, location: 'The council stairs', after: ['ridge-return', 'river-return'] },
  crown: { act: 3 },
  verdict: { act: 4 },
  restored: { act: 4, after: ['river-field'] },
  recovered: { act: 4, after: ['ridge-field'] },
  approach: { act: 4 },
  rite: { act: 4, location: 'The stone room' },
  ending: { act: 4 },
}
const scenes = Object.fromEntries(Object.keys(routes).map(key => [key, { name: key, steps: [{ text: key }] }]))
scenes.verdict = { name: 'An agreement', steps: [] }
const shares = (stone: number) => [1, 2, 3, 4, 5].map(i => 'former-queen-' + stone + '-' + i)
const input = parseCampaignInput({
  ...base,
  waves: [{ districts: ['river', 'ridge'], after: [] }],
  kingdom: {
    id: 'test-isle', routes, crowns: { river: { chapter: 'crown', stone: 1 } },
    strongholds: { old: { name: 'Old keep', chapter: 'verdict', choice: 'queen-terms', stone: 2 } },
    rescues: {
      old: { chapter: 'restored', encounter: 'river-field', keys: shares(2) },
      other: { chapter: 'recovered', encounter: 'ridge-field', keys: shares(1) },
    },
    approach: 'approach',
    finale: { rite: 'rite', ending: 'ending', ledger: {
      'test-isle': { crownedStones: [1], strongholdStones: [2], formerQueens: [...shares(1), ...shares(2)] },
      'test-shore': { crownedStones: [3], strongholdStones: [4], formerQueens: [...shares(3), ...shares(4)] },
    } },
  },
  chapters: { ...base.chapters, ...Object.fromEntries(Object.keys(routes).map((key, index, order) => [key, {
    kind: 'scene', district: 'river', scene: key, requires: index ? [order[index - 1]] : [],
  }])) },
  scenes: { ...base.scenes, ...scenes, verdict: { name: 'Verdict', steps: [{ choice: 'queen-terms', prompt: 'Choose',
    options: [{ id: 'won-over', label: 'Join', then: [] }, { id: 'sent-home', label: 'Go home', then: [] }],
  }] } },
})
const witness = { kingdom: 'test-shore', approach: true, crownedStones: [3], strongholdStones: [4],
  restoredKeys: [...shares(3), ...shares(4)] }
const all: WorldEvidence = { kingdoms: [witness], litSides: PRISM_SIDES }

function checkpoint(withVerdict = true): Campaign {
  const fresh = newCampaign(input)
  return { ...fresh, read: ['ridge-return', 'river-return', 'academy', 'crown', ...(withVerdict ? ['verdict', 'restored', 'recovered', 'approach'] : [])],
    completed: withVerdict ? ['river-field', 'ridge-field'] : [],
    choices: withVerdict ? { 'queen-terms': 'sent-home' } : {} }
}

describe('kingdom finale gates', () => {
  it('starts five admitted campaigns, reopens their recorded pins and counts their archive copies once', async () => {
    if (input.schema !== 2 || !input.kingdom?.finale) throw new Error('Expected finale fixture')
    const baseKingdom = input.kingdom
    const ids = ['little-isle', 'heather-bank', 'round-cape', 'fen-reach', 'sand-bay']
    const ledger = Object.fromEntries(ids.map((id, i) => [id, {
      crownedStones: [2 * i + 1], strongholdStones: [2 * i + 2], formerQueens: [...shares(2 * i + 1), ...shares(2 * i + 2)],
    }]))
    const source = contentSource()
    menuFiles.current = source.client
    const kingdoms = ids.map((kingdom, i) => ({ kingdom, ref: source.stage(kingdom + '-v1', {
      ...input, name: kingdom, kingdom: {
        ...baseKingdom, id: kingdom, crowns: { river: { chapter: 'crown', stone: 2 * i + 1 } },
        strongholds: { old: { name: 'Old keep', chapter: 'verdict', choice: 'queen-terms', stone: 2 * i + 2 } },
        rescues: {
          old: { chapter: 'restored', encounter: 'river-field', keys: shares(2 * i + 2) },
          other: { chapter: 'recovered', encounter: 'ridge-field', keys: shares(2 * i + 1) },
        },
        finale: { ...baseKingdom.finale, ledger },
      },
    }) }))
    const legacy = source.stage('older-pair', TWO_BANKS_V1)
    source.select(legacy)
    expect((await readCampaignMenu()).releases.map(release => release.ref)).toEqual([legacy])
    const select = (items: typeof kingdoms) => source.objects.set(ELARION_POINTER, JSON.stringify({ schema: 2, kingdoms: items }))
    select(kingdoms)
    const selection = await readCampaignMenu()
    expect(selection.unavailable).toBe(false)
    expect(selection.releases.map(release => release.ref)).toEqual(kingdoms.map(entry => entry.ref))

    const account = 'five-invented-kingdoms'
    const profiles = await Promise.all(selection.releases.map(async release => {
      const fresh = await openAuthored(account, release)
      const opening = districtChapters(release.input, fresh.campaign)[0]!
      const active = await saveExpeditionAction(fresh, release, { kind: 'chapter', id: opening })
      expect(active.campaign.scene).toBeTruthy()
      expect((await openAuthored(account, release)).id).toBe(active.id)
      return active
    }))
    expect(new Set(profiles.map(profile => profile.id)).size).toBe(5)

    const wrong = [...kingdoms]
    wrong[0] = { ...wrong[0]!, kingdom: 'wrong-kingdom' }
    select(wrong)
    const partial = await readCampaignMenu()
    expect(partial.unavailable).toBe(true)
    expect(partial.releases.map(release => release.ref)).toEqual(kingdoms.slice(1).map(entry => entry.ref))
    select([kingdoms[0]!, kingdoms[0]!])
    await expect(readCampaignMenu()).rejects.toThrow('Invalid Elarion catalog kingdom')
    select(kingdoms.slice(1))

    for (const profile of profiles) {
      const current = await loadProfile(account, profile.id)
      const release = await readCampaignRelease(current.ref)
      expect(release.ref).toEqual(profile.ref)
      expect(current.campaign.scene).toBe(profile.campaign.scene)
      const settled = { ...current, campaign: checkpoint() }
      await elarionDB.profiles.put(settled)
      await elarionDB.archives.add({ ...settled, archivedRevision: settled.campaign.revision })
      const resumed = await resumeArchive(account, settled.id, settled.campaign.revision, release)
      expect(resumed.ref).toEqual(settled.ref)
    }
    const release = selection.releases[0]!
    const current = await loadProfile(account, profiles[0]!.id)
    const evidence = await readWorldEvidence(account, release, current.id)
    expect(evidence.kingdoms).toHaveLength(15)
    expect(finaleProgress(release.input, current.campaign, evidence)).toMatchObject({
      approaches: 5, crownedFives: 5, strongholdCrowns: 5, restoredQueens: 50, riteReady: true, endingReady: false,
    })
    const peer = await loadProfile(account, profiles[1]!.id)
    const claims = await Promise.allSettled([
      saveExpeditionAction(current, release, { kind: 'chapter', id: 'rite' }, evidence),
      saveExpeditionAction(peer, selection.releases[1]!, { kind: 'chapter', id: 'rite' }, evidence),
    ])
    expect(claims.filter(claim => claim.status === 'fulfilled')).toHaveLength(1)
    expect((await elarionDB.profiles.where('account').equals(account).toArray()).filter(row => row.finaleClaim)).toHaveLength(1)
  })

  it('records the actual Queen decision and counts one coherent contribution per kingdom', () => {
    const launch = checkpoint(false)
    const debating = applyCommand(input, launch, { kind: 'chapter', id: 'verdict' })
    const chose = applyCommand(input, debating, { kind: 'choose', id: 'queen-terms', option: 'won-over' })
    expect(completedKingdom(input, chose)).toMatchObject({
      strongholdCrowns: 1, strongholds: [{ id: 'old', outcome: 'won-over' }], restoredQueens: 0,
    })
    expect(completedKingdom(input, checkpoint())).toMatchObject({
      approach: true, crownedFives: 1, strongholdCrowns: 1, restoredQueens: 10, strongholds: [{ outcome: 'sent-home' }],
    })
    const weak = { ...witness, restoredKeys: [...witness.restoredKeys.slice(0, 8), ...shares(1)] }
    expect(finaleProgress(input, checkpoint(), { kingdoms: [weak, weak] })).toMatchObject({
      approaches: 2, restoredQueens: 18, riteReady: false,
    })
    const unreadVictory = { ...checkpoint(), completed: ['river-field'] }
    expect(completedKingdom(input, unreadVictory)?.restoredKeys).toEqual(shares(2))
    if (input.schema !== 2 || !input.kingdom) throw new Error('Expected the kingdom fixture')
    const rescue = input.kingdom.rescues!.old!
    expect(() => parseCampaignInput({ ...input, kingdom: { ...input.kingdom, rescues: {
      old: { ...rescue, encounter: 'river-defense' },
    } } })).toThrow('bound encounter must require victory')
  })

  it('blocks the rite and the six-sided ending until their distinct evidence is present', () => {
    const ready = checkpoint()
    const rite = { kind: 'chapter', id: 'rite' } as const
    expect(applyCommand(input, ready, rite)).toBe(ready)
    const entered = applyCommand(input, ready, rite, ready.revision, { kingdoms: [witness] })
    expect(entered.scene).toBe('rite')
    const finishedRite = applyCommand(input, entered, { kind: 'next' })
    const ending = { kind: 'chapter', id: 'ending' } as const
    expect(applyCommand(input, finishedRite, ending, finishedRite.revision, { kingdoms: [witness], litSides: PRISM_SIDES.slice(1) })).toBe(finishedRite)
    const finale = applyCommand(input, finishedRite, ending, finishedRite.revision, all)
    const settled = applyCommand(input, finale, { kind: 'next' })
    expect(settled.read.filter(chapter => chapter === 'ending')).toHaveLength(1)
    expect(applyCommand(input, settled, ending, settled.revision, all)).toBe(settled)
  })

  it('rejects changing the shared ending on append-only adoption', async () => {
    if (input.schema !== 2 || !input.kingdom?.finale) throw new Error('Expected finale fixture')
    const store = contentSource()
    const old = store.stage('realm-old', input)
    const finale = { ...input.kingdom.finale, ledger: {
      ...input.kingdom.finale.ledger,
      'test-shore': { crownedStones: [3], strongholdStones: [5], formerQueens: [...shares(3), ...shares(5)] },
    } }
    const edited = { ...input, kingdom: { ...input.kingdom, finale } }
    const fresh = store.stage('realm-edited', edited, old, 'append-only-v1')
    expect(adoptionOf(checkpoint(), await readCampaignRelease(old, store.client),
      await readCampaignRelease(fresh, store.client))).toBe('incompatible')
  })

  it('claims the First Hall in only one concurrent profile for the same account', async () => {
    const source = contentSource()
    const pin = source.stage('realm-claim', input)
    const release = await readCampaignRelease(pin, source.client)
    const profiles = ['first', 'other'].map(id => ({ id, account: 'one-test-realm', name: 'Kingdom', ref: pin,
      campaign: checkpoint(), receipts: [] }))
    await elarionDB.profiles.bulkAdd(profiles)
    const results = await Promise.allSettled(profiles.map(profile =>
      saveExpeditionAction(profile, release, { kind: 'chapter', id: 'rite' }, all)))
    const selected = await elarionDB.profiles.where('account').equals('one-test-realm').toArray()
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
    expect(selected.filter(profile => profile.finaleClaim?.rite === 'rite')).toHaveLength(1)
  })
})
