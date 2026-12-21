import 'fake-indexeddb/auto'
import {
  campaignPosition, districtLedger, districtOutcome, mapRoutes, parseCampaignInput, readyChapters, replayBattle, resolveDialogue, sceneOf,
  type Campaign, type Command,
} from '@quest/domain/elarion'
import { describe, expect, it } from 'vitest'
import { readCampaignRelease, readSelectedCampaign } from './pack'
import { TWO_BANKS, openTwoBanks } from './fixture-releases'
import { adoptRelease, expeditionProfiles, loadProfile, openAuthored, resumeArchive, saveExpeditionAction } from './save'
import { contentSource } from './test-content'

function expeditionOf(c: Campaign) {
  const { revision: _revision, sister, ...route } = c
  return { ...route, district: sister?.district, ledgers: sister?.ledgers }
}

describe('the Two Banks campaign through the Elarion entry', () => {
  it('uses separate districts, restores an archived choice, and commits a pinned shared retry once', async () => {
    const source = contentSource()
    const input = TWO_BANKS.input
    if (input.schema !== 2) throw new Error('Expected the sister fixture')
    const ref = source.stage('banks-v1', input)
    source.select(ref)
    const selected = (await readSelectedCampaign(source.client))!
    let profile = await openAuthored('banks-owner', selected)
    const fixture = await openTwoBanks(profile.account)
    expect(fixture.ref).toEqual(TWO_BANKS.ref)
    expect(fixture.id).not.toBe(profile.id)

    async function act(command: Command) {
      const next = await saveExpeditionAction(profile, selected, command)
      expect(next.campaign.revision, command.kind).toBe(profile.campaign.revision + 1)
      profile = next
    }

    async function rejected(command: Command) {
      expect(await saveExpeditionAction(profile, selected, command)).toEqual(profile)
    }

    async function choose(id: string, option: string) {
      const c = profile.campaign
      const current = resolveDialogue(sceneOf(input, c.scene!).steps, c.choices)[c.cursor]
      expect(current).toMatchObject({ choice: id })
      await act({ kind: 'choose', id, option })
      await act({ kind: 'skip' })
    }

    async function winLocal(chapter: string, actor: string) {
      if (profile.campaign.chapter !== chapter) await act({ kind: 'chapter', id: chapter })
      await act({ kind: 'start' })
      await act({ kind: 'fight', action: { actor, kind: 'strike', target: 'patrol' } })
      expect(profile.campaign.battle?.result).toBe('victory')
      await act({ kind: 'resolve' })
    }

    const start = campaignPosition(input, profile.campaign)
    expect(start).toMatchObject({ district: 'river', place: 'mill-green' })
    expect(mapRoutes(input, profile.campaign, start.map)).toContainEqual(expect.objectContaining({
      id: 'lock', place: 'west-lock', shared: true, status: 'locked',
    }))
    await rejected({ kind: 'chapter', id: 'ridge-plan' })
    await rejected({ kind: 'chapter', id: 'lock' })
    await act({ kind: 'chapter', id: 'river-plan' })
    const paused = profile
    profile = await loadProfile(profile.account, profile.id)
    expect(profile.campaign).toEqual(paused.campaign)
    await choose('river-plan', 'supplies')
    for (const seat of ['fern', 'lark', 'mica']) await choose(seat + '-court', 'yes')
    expect(profile.campaign.read).toEqual(['river-plan'])
    await rejected({ kind: 'book-date', date: 'fern', venue: 'hub' })
    await act({ kind: 'next-rest' })
    await rejected({ kind: 'book-date', date: 'fern', venue: 'river-inn' })
    await winLocal('river-field', 'fern')
    await winLocal('river-claim', 'fern')
    expect(districtOutcome(input, profile.campaign)).toBe('stores')
    expect(districtLedger(profile.campaign, 'river').provisions).toBe(9)
    expect(districtLedger(profile.campaign, 'ridge').provisions).toBe(0)

    await act({ kind: 'chapter', id: 'river-defense' })
    const beforeCost = profile
    const build = { kind: 'build', project: 'scouts' } as const
    const costs = await Promise.all([saveExpeditionAction(profile, selected, build), saveExpeditionAction(profile, selected, build)])
    expect(costs[0]).toEqual(costs[1])
    profile = costs[0]
    expect(profile.campaign.revision).toBe(beforeCost.campaign.revision + 1)
    await act({ kind: 'muster', company: 'watch' })
    await act({ kind: 'muster', company: 'wardens' })
    await act({ kind: 'defenseOrder', company: 'watch', order: 'hold' })
    await winLocal('river-defense', 'fern')
    await act({ kind: 'chapter', id: 'river-assault' })
    await act({ kind: 'assaultOrder', company: 'wardens' })
    await winLocal('river-assault', 'fern')
    const riverDone = structuredClone(profile.campaign.sister!.ledgers.river)
    expect(readyChapters(input, profile.campaign)).not.toContain('lock')
    await rejected({ kind: 'chapter', id: 'lock' })

    await act({ kind: 'select-district', district: 'ridge' })
    await act({ kind: 'chapter', id: 'ridge-plan' })
    await choose('ridge-plan', 'crossing')
    for (const seat of ['tansy', 'clover', 'loam']) await choose(seat + '-court', 'later')
    await winLocal('ridge-field', 'tansy')
    await winLocal('ridge-claim', 'tansy')
    expect(districtOutcome(input, profile.campaign)).toBe('ford')
    expect(districtLedger(profile.campaign).provisions).toBe(7)
    await act({ kind: 'chapter', id: 'ridge-defense' })
    await act({ kind: 'build', project: 'bridge' })
    await act({ kind: 'muster', company: 'riders' })
    await act({ kind: 'muster', company: 'watch' })
    await act({ kind: 'defenseOrder', company: 'riders', order: 'escort' })
    await winLocal('ridge-defense', 'tansy')
    await act({ kind: 'chapter', id: 'ridge-assault' })
    await act({ kind: 'assaultOrder', company: 'riders' })
    await winLocal('ridge-assault', 'tansy')
    expect(profile.campaign.sister?.ledgers.river).toEqual(riverDone)
    expect(profile.campaign.sister?.ledgers.ridge).toMatchObject({ provisions: 0, project: 'bridge', defense: 'evacuated' })
    expect(readyChapters(input, profile.campaign)).toContain('lock')

    await rejected({ kind: 'book-date', date: 'tansy', venue: 'ridge-inn' })
    await rejected({ kind: 'book-date', date: 'fern', venue: 'river-inn' })
    await act({ kind: 'select-district', district: 'river' })
    const beforeDates = expeditionOf(profile.campaign)
    const river = campaignPosition(input, profile.campaign)
    expect(river.map.venues?.['river-inn']).toBe('alder-inn')
    expect(mapRoutes(input, profile.campaign, river.map)).toContainEqual(expect.objectContaining({
      id: 'lock', place: 'west-lock', shared: true, status: 'ready',
    }))
    const book = { kind: 'book-date', date: 'fern', venue: 'river-inn' } as const
    const bookings = await Promise.all([saveExpeditionAction(profile, selected, book), saveExpeditionAction(profile, selected, book)])
    expect(bookings[0]).toEqual(bookings[1])
    profile = bookings[0]
    expect(profile.campaign.sister?.wheel.booking).toMatchObject({ phase: 'booked', day: 6 })
    expect(profile.campaign.sister?.bonds).toEqual({})
    await act({ kind: 'attend-date' })
    await rejected({ kind: 'chapter', id: 'lock' })
    await act({ kind: 'date-next' })
    await act({ kind: 'stay-the-night' })
    const finish = { kind: 'date-next' } as const
    const nights = await Promise.all([saveExpeditionAction(profile, selected, finish), saveExpeditionAction(profile, selected, finish)])
    expect(nights[0]).toEqual(nights[1])
    profile = nights[0]
    expect(profile.campaign.sister?.bonds.fern).toEqual({ rank: 1, vow: 100 })
    await rejected({ kind: 'book-date', date: 'lark', venue: 'hub' })

    await act({ kind: 'next-rest' })
    await act({ kind: 'book-date', date: 'lark', venue: 'hub' })
    await act({ kind: 'attend-date' })
    await act({ kind: 'date-next' })
    await act({ kind: 'stay-the-night' })
    await act({ kind: 'date-next' })
    await act({ kind: 'next-rest' })
    await act({ kind: 'book-date', date: 'mica', venue: 'river-inn' })
    await act({ kind: 'attend-date' })
    await act({ kind: 'date-next' })
    await act({ kind: 'decline-date' })
    expect(profile.campaign.sister?.bonds).toEqual({ fern: { vow: 100, rank: 1 }, lark: { vow: 100, rank: 1 } })
    expect(profile.campaign.sister?.wheel.history.map(event => [event.day, event.result])).toEqual([
      [6, 'completed'], [12, 'completed'], [18, 'declined'],
    ])
    expect(expeditionOf(profile.campaign)).toEqual(beforeDates)

    const wheel = structuredClone(profile.campaign.sister!.wheel)
    await act({ kind: 'chapter', id: 'lock' })
    await act({ kind: 'start' })
    const frozen = profile.campaign.battle!.input
    expect(frozen.allies.map(a => [a.id, a.maxHp])).toEqual([['fern', 21], ['mica', 20], ['opal', 20]])
    expect(frozen.focus).toBe(3)
    expect(frozen.encounter).toBe('river-lock')
    expect(campaignPosition(input, profile.campaign)).toMatchObject({ place: 'west-lock', encounter: 'river-lock' })
    expect(frozen.preparation).toEqual({ district: 'river', project: 'scouts', company: 'wardens', vows: { fern: { vow: 100, rank: 1 } } })
    expect(profile.campaign.sister?.bonds).toEqual({ fern: { vow: 75, rank: 1 }, lark: { vow: 100, rank: 1 } })
    await act({ kind: 'fight', action: { actor: 'fern', kind: 'guard', target: 'fern' } })
    const suspended = profile
    const replacement = source.stage('banks-other', { ...input, encounters: {
      ...input.encounters, 'river-lock': { ...input.encounters['river-lock']!, objective: { kind: 'hold', name: 'Gate', hp: 30, rounds: 2 } },
    } })
    source.select(replacement)
    expect((await readSelectedCampaign(source.client))?.ref).toEqual(replacement)
    profile = await loadProfile(profile.account, profile.id)
    expect(profile).toEqual(suspended)
    const pinned = await readCampaignRelease(profile.ref, source.client)
    expect(pinned.ref).toEqual(ref)
    expect(pinned.input.presentation?.encounters?.['river-lock']).toEqual({ backdrop: 'ford', foes: { patrol: 'watch' } })
    expect(campaignPosition(pinned.input, profile.campaign)).toMatchObject({ district: 'river', place: 'west-lock', encounter: 'river-lock' })
    const { encounter: _oldEncounterId, ...oldInput } = frozen
    expect(campaignPosition(pinned.input, { ...profile.campaign, battle: { ...profile.campaign.battle!, input: oldInput } }))
      .toMatchObject({ district: 'river', place: 'west-lock', encounter: 'river-lock' })
    expect(profile.campaign.battle?.input).toEqual(frozen)
    await rejected({ kind: 'next-rest' })
    for (const actor of ['mica', 'opal']) await act({ kind: 'fight', action: { actor, kind: 'guard', target: actor } })
    expect(profile.campaign.battle?.result).toBe('defeat')
    await rejected({ kind: 'resolve' })
    await act({ kind: 'retry' })
    expect(profile.campaign.battle?.input).toEqual(frozen)
    expect(profile.campaign.sister?.bonds.fern?.vow).toBe(75)
    await act({ kind: 'fight', action: { actor: 'fern', kind: 'guard', target: 'objective' } })
    expect(profile.campaign.battle?.objectiveCover).toBe(5)
    for (const actor of ['mica', 'opal', 'fern', 'mica']) await act({ kind: 'fight', action: { actor, kind: 'strike', target: 'patrol' } })
    const win = profile.campaign.battle!
    expect(win.result).toBe('victory')
    expect(replayBattle(win.input, win.actions)).toEqual(win)
    const winners = await Promise.all([
      saveExpeditionAction(profile, selected, { kind: 'resolve' }),
      saveExpeditionAction(profile, selected, { kind: 'resolve' }),
    ])
    expect(winners[0]).toEqual(winners[1])
    profile = winners[0]
    expect(profile.campaign.sister?.wheel).toEqual(wheel)
    expect(profile.campaign.sister?.ledgers).toMatchObject({
      river: { provisions: 4, checkpoint: 'river-return' }, ridge: { provisions: 2, checkpoint: 'ridge-return' },
    })
    expect(profile.receipts.filter(receipt => receipt.kind === 'battle' && receipt.chapter === 'lock')).toEqual([
      expect.objectContaining({ awards: { river: 2, ridge: 2 }, ref }),
    ])
    expect(profile.receipts.filter(receipt => receipt.kind === 'departure' && receipt.chapter === 'lock')).toEqual([
      expect.objectContaining({ vowSpent: { fern: 25 }, ref }),
    ])
    expect(campaignPosition(input, profile.campaign)).toMatchObject({ district: 'river', place: 'mill-green' })
    await rejected({ kind: 'chapter', id: 'ridge-return' })
    await act({ kind: 'chapter', id: 'river-return' })
    await act({ kind: 'skip' })
    await act({ kind: 'select-district', district: 'ridge' })
    expect(campaignPosition(input, profile.campaign)).toMatchObject({ district: 'ridge', place: 'quarry-green' })
    await act({ kind: 'chapter', id: 'ridge-return' })
    await act({ kind: 'skip' })
    expect(profile.campaign.phase).toBe('complete')

    const maps = input.presentation!.maps!
    const appended = source.stage('banks-followup', { ...input,
      presentation: { ...input.presentation, maps: { ...maps,
        ridge: { ...maps.ridge!, chapters: { ...maps.ridge!.chapters, followup: 'quarry-green' } },
      } },
      chapters: { ...input.chapters, followup: { kind: 'scene', district: 'ridge', scene: 'followup', requires: ['ridge-return'] } },
      scenes: { ...input.scenes, followup: { name: 'New watch', steps: [{ text: 'The morning watch walks in.' }] } },
    }, ref, 'append-only-v1')
    const upgraded = await adoptRelease(profile, selected, await readCampaignRelease(appended, source.client))
    expect(upgraded.campaign.sister).toEqual(profile.campaign.sister)
    const archive = (await expeditionProfiles(profile.account)).archives[0]!
    const retained = await readCampaignRelease(archive.ref, source.client)
    const restored = await resumeArchive(profile.account, archive.id, archive.archivedRevision, retained)
    expect(resolveDialogue(sceneOf(retained.input, 'river-plan').steps, restored.campaign.choices)[1]).toEqual({ text: 'The crews collect the crates.' })
    expect(await loadProfile(restored.account, restored.id)).toEqual(restored)
    expect(restored.receipts.filter(receipt => receipt.kind === 'battle' && receipt.chapter === 'lock')).toHaveLength(1)
  })

  it('rejects a shared deployment with missing prerequisites, a foreign seat, or a broken return', () => {
    const input = TWO_BANKS.input
    const lock = input.chapters.lock
    if (lock?.kind !== 'encounter' || lock.rule !== 'shared') throw new Error('missing fixture lock')
    const stage = (chapter: typeof lock) => parseCampaignInput({ ...input, chapters: { ...input.chapters, lock: chapter } })
    expect(() => stage({ ...lock, requires: ['river-assault'] })).toThrow('needs both district claims')
    expect(() => stage({ ...lock, departures: { ...lock.departures, river: { ...lock.departures.river!, seats: ['tansy'] } } })).toThrow('outside its district')
    expect(() => stage({ ...lock, departures: { ...lock.departures, river: { ...lock.departures.river!, returnChapter: 'ridge-return' } } })).toThrow('must be a local scene')
  })
})
