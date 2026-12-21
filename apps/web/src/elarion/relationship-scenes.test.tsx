import 'fake-indexeddb/auto'
import {
  campaignPosition, parseCampaignInput, readyChapters, TWO_BANKS_V1, type CampaignInput, type Command,
} from '@quest/domain/elarion'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ChapterReplay } from './Conversation'
import { DistrictMapView } from './DistrictMapView'
import { readCampaignRelease, readSelectedCampaign } from './pack'
import { adoptRelease, loadProfile, openAuthored, resumeArchive, saveExpeditionAction } from './save'
import { contentSource } from './test-content'

if (TWO_BANKS_V1.schema !== 2) throw new Error('Expected sister district fixture')
const base = TWO_BANKS_V1
const firstDate = { ...base.crownwheel.dates.fern!, requires: ['at-the-ferry'],
  consent: { choice: 'ferry-invitation', option: 'yes' },
  night: [{ text: 'The quay is dark as the door closes.' }, { speaker: 'fern', text: 'Morning. The ferry is almost here.' }] }
const invented: Extract<CampaignInput, { schema: 2 }> = {
  ...base, name: 'A lantern at the ferry', encounters: {},
  scenes: {
    'at-the-ferry': { name: 'At the ferry', steps: [{ choice: 'ferry-invitation', prompt: 'Meet on the quay?', options: [
      { id: 'yes', label: 'Meet', then: [{ text: 'The ferryman rings the bell.' }] },
      { id: 'later', label: 'Later', then: [{ text: 'The ferryman waves goodbye.' }] },
    ] }] },
    'fern-rank-one': { name: 'A lantern on the quay', steps: [{ speaker: 'fern', text: 'I kept the light on for you.' }] },
    'ferry-return': { name: 'Close the ferry ledger', steps: [{ choice: 'return-promise', prompt: 'Keep the light burning?', options: [
      { id: 'keep', label: 'Keep it', then: [{ text: 'The light stays.' }] },
      { id: 'leave', label: 'Turn it out', then: [{ text: 'The quay grows quiet.' }] },
    ] }] },
    'fern-last-light': { name: 'The last light', steps: [{ speaker: 'fern', text: 'We can watch the first ferry together.' }] },
    'fern-other-light': { name: 'Another light', steps: [{ speaker: 'fern', text: 'We can take the lane home.' }] },
    'fern-morning': { name: 'The first ferry', steps: [{ speaker: 'fern', text: 'The sun is on the water.' }] },
  },
  chapters: {
    'at-the-ferry': { kind: 'scene', district: 'river', scene: 'at-the-ferry', requires: [] },
    'fern-rank-one': { kind: 'scene', district: 'river', scene: 'fern-rank-one', requires: [],
      relationship: { kind: 'rank', actor: 'fern', rank: 1, afterDate: { date: 'first-ferry' },
        anyOf: [{ choice: 'ferry-invitation', option: 'yes', chapter: 'at-the-ferry' }] } },
    'ferry-return': { kind: 'scene', district: 'river', scene: 'ferry-return', requires: ['at-the-ferry'] },
    'fern-last-light': { kind: 'scene', district: 'river', scene: 'fern-last-light', requires: ['ferry-return'],
      relationship: { kind: 'ending', actor: 'fern', rank: 2,
        afterDate: [{ date: 'first-ferry', venue: 'river-inn' }, { date: 'second-ferry', venue: 'river-inn' }],
        anyOf: [{ choice: 'return-promise', option: 'keep' }] } },
    'fern-other-light': { kind: 'scene', district: 'river', scene: 'fern-other-light', requires: ['ferry-return'],
      relationship: { kind: 'ending', actor: 'fern', rank: 2, afterDate: { date: 'second-ferry', venue: 'river-inn' },
        anyOf: [{ choice: 'return-promise', option: 'keep' }] } },
    'fern-morning': { kind: 'scene', district: 'river', scene: 'fern-morning', requires: ['fern-last-light'],
      relationship: { kind: 'followup', actor: 'fern' } },
  },
  crownwheel: {
    venues: { hub: base.crownwheel.venues.hub!, 'river-inn': { kind: 'inn', district: 'river', name: 'Ferry Inn' } },
    dates: { 'first-ferry': firstDate, 'second-ferry': { ...firstDate, requires: ['at-the-ferry', 'fern-rank-one'],
      farewell: [{ speaker: 'fern', text: 'Take the lit road home.' }] } },
  },
}

describe('relationship scenes from the Elarion chapter picker', () => {
  it('follows a rank through the next morning and return choice, then completes one ending on its exact pin', async () => {
    parseCampaignInput(invented)
    const source = contentSource()
    const pin = source.stage('ferry-relationships', invented)
    source.select(pin)
    const release = (await readSelectedCampaign(source.client))!
    let profile = await openAuthored('ferry-owner', release)
    const at = () => profile.campaign
    const act = async (command: Command, advance = true) => {
      const revision = at().revision
      profile = await saveExpeditionAction(profile, release, command)
      expect(at().revision, command.kind).toBe(revision + Number(advance))
    }
    const scene = (id: string) => ({ kind: 'chapter', id } as const)
    const start = (date: string, venue: string) => ({ kind: 'start-date', date, venue } as const)
    const next = { kind: 'date-next' } as const
    const stay = { kind: 'stay-the-night' } as const
    await act(scene('at-the-ferry'))
    await act({ kind: 'choose', id: 'ferry-invitation', option: 'yes' })
    await act({ kind: 'next' })
    await act(scene('fern-rank-one'), false)
    await act(start('second-ferry', 'river-inn'), false)
    await act(start('first-ferry', 'hub'))
    await act(next)
    await act(stay)
    await act(next)
    await act(scene('fern-rank-one'), false)
    profile = await loadProfile(profile.account, profile.id)
    expect(at().sister?.wheel.booking).toMatchObject({ phase: 'night', cursor: 1 })
    await act(next)
    const beforeRank = at().sister!.ledgers
    await act(scene('fern-rank-one'))
    await act(start('second-ferry', 'river-inn'), false)
    await act({ kind: 'next' })
    expect(at().sister?.ledgers).toEqual(beforeRank)
    await act(start('second-ferry', 'river-inn'))
    await act(next)
    await act({ kind: 'decline-date' })
    profile = await loadProfile(profile.account, profile.id)
    expect(at().sister?.wheel.booking?.phase).toBe('farewell')
    await act(next)
    expect(at().sister?.bonds.fern?.rank).toBe(1)
    await act(start('second-ferry', 'hub'))
    await act(next)
    await act(stay)
    await act(next)
    await act(next)
    await act(scene('ferry-return'))
    await act({ kind: 'choose', id: 'return-promise', option: 'keep' })
    await act({ kind: 'next' })
    expect(at().phase).toBe('complete')
    expect(readyChapters(release.input, at())).toEqual([])
    await act(scene('fern-last-light'), false)
    await act(start('second-ferry', 'river-inn'))
    await act(next)
    await act(stay)
    await act(next)
    await act(next)
    expect(at().sister?.bonds.fern?.rank).toBe(3)
    const checkpoint = at().sister?.ledgers.river?.checkpoint
    expect(readyChapters(release.input, at())).toEqual(['fern-last-light', 'fern-other-light'])
    const map = renderToStaticMarkup(<DistrictMapView input={release.input} campaign={at()} position={campaignPosition(release.input, at())}
      send={() => {}} openVenue={() => {}} />)
    expect(map).toContain('Personal ending')
    await act(scene('fern-last-light'))
    profile = await loadProfile(profile.account, profile.id)
    expect(at().scene).toBe('fern-last-light')
    const laterPin = source.stage('ferry-relationships-later', { ...invented, name: 'The ferry in winter' }, pin, 'append-only-v1')
    const later = await readCampaignRelease(laterPin, source.client)
    await expect(adoptRelease(profile, release, later)).rejects.toThrow('Finish the current scene')
    const terminal = profile
    const writes = await Promise.all([saveExpeditionAction(terminal, release, { kind: 'next' }),
      saveExpeditionAction(terminal, release, { kind: 'next' })])
    expect(writes[0]).toEqual(writes[1])
    profile = writes[0]!
    expect(at().phase).toBe('complete')
    expect(at().sister?.ledgers.river?.checkpoint).toBe(checkpoint)
    await act(scene('fern-other-light'), false)
    await act(scene('fern-last-light'), false)
    await act(scene('fern-morning'))
    await act({ kind: 'next' })
    expect(profile.receipts.filter(entry => entry.kind === 'relationship')).toEqual([
      expect.objectContaining({ chapter: 'fern-rank-one', episode: 'rank', actor: 'fern', ref: pin }),
      expect.objectContaining({ chapter: 'fern-last-light', episode: 'ending', actor: 'fern', ref: pin }),
      expect.objectContaining({ chapter: 'fern-morning', episode: 'followup', actor: 'fern', ref: pin }),
    ])
    const previous = profile
    const adopted = await adoptRelease(profile, release, later)
    const receipt = adopted.receipts.find(entry => entry.kind === 'relationship' && entry.chapter === 'fern-last-light')!
    expect(receipt.ref).toEqual(pin)
    const pinned = await readCampaignRelease(receipt.ref, source.client)
    expect(renderToStaticMarkup(<ChapterReplay current={pinned} pinned={receipt.ref} chapter="fern-last-light"
      choices={adopted.campaign.choices} close={() => {}} />)).toContain('We can watch the first ferry together.')
    const archived = await resumeArchive(previous.account, previous.id, previous.campaign.revision, pinned)
    expect(archived.campaign).toEqual(previous.campaign)
  })

  it('refuses wrong actor and venue joins, cycle dependencies, and campaign prerequisites on personal scenes', () => {
    const key = 'fern-last-light'
    const chapter = invented.chapters[key]!
    if (chapter.kind !== 'scene') throw new Error('Expected fixture ending')
    const patch = (relationship: unknown) => parseCampaignInput({ ...invented, chapters: {
      ...invented.chapters, [key]: { ...chapter, relationship },
    } })
    expect(() => patch({ ...chapter.relationship, actor: 'mica' })).toThrow('date must belong to the same actor')
    expect(() => patch({ ...chapter.relationship, afterDate: { date: 'second-ferry', venue: 'ridge-inn' } })).toThrow('afterDate.venue')
    expect(() => patch({ ...chapter.relationship, anyOf: [{ choice: 'return-promise', option: 'missing' }] })).toThrow('guaranteed prerequisite')
    expect(() => patch({ ...chapter.relationship, anyOf: [{ choice: 'return-promise', option: 'keep', chapter: key }] }))
      .toThrow('independent scene')
    expect(() => parseCampaignInput({ ...invented, crownwheel: { ...invented.crownwheel, dates: {
      ...invented.crownwheel.dates, 'second-ferry': { ...invented.crownwheel.dates['second-ferry'], requires: [key] },
    } } })).toThrow('relationship date dependency cycle')
    expect(() => parseCampaignInput({ ...invented, chapters: { ...invented.chapters,
      'ferry-return': { ...invented.chapters['ferry-return'], requires: ['fern-rank-one'] },
    } })).toThrow('campaign chapters cannot depend on relationship scenes')
  })
})
