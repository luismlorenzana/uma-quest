import 'fake-indexeddb/auto'
import { createHash } from 'node:crypto'
import type { PackFile } from '@quest/domain'
import {
  battleWardrobe, newCampaign, parseCampaignInput, rosterSeason, wardrobeLook, type ArtCue, type CampaignInput,
} from '@quest/domain/elarion'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { openPresentationArt } from './art'
import { ContactConversation } from './ContactsView'
import { Conversation } from './Conversation'
import { CrownwheelView } from './CrownwheelView'
import { JUNIPER_ROUTE, TWO_BANKS } from './fixture-releases'
import { readCampaignRelease, readSelectedCampaign } from './pack'
import { adoptRelease, openAuthored, resumeArchive, saveExpeditionAction } from './save'
import { contentSource } from './test-content'

vi.mock('./ArtView', () => ({
  useArtPreload: () => undefined,
  usePresentationRelease: () => null,
  ArtView: ({ binding }: { binding?: string }) => binding ? <span data-fixture-art={typeof binding === 'string' ? binding : 'sprite'} /> : null,
}))
const send = () => {}
const file = (id: string, bytes: string): PackFile => {
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  return { path: 'elarion/art/' + id + '.' + sha256 + '.png', bytes: Buffer.byteLength(bytes), sha256 }
}

describe('Elarion release wardrobe', () => {
  it('shows the named scene speaker over the native silhouette when a portrait is absent', () => {
    const input = { ...TWO_BANKS.input, speakers: { ...TWO_BANKS.input.speakers, 'lock-keeper': 'Lock keeper' } }
    const page = renderToStaticMarkup(<Conversation input={input} scene={{ name: 'At the gate',
      steps: [{ text: 'The lock is open.', speaker: 'lock-keeper' }] }} choices={{}} cursor={0} send={send} />)
    expect(page).toContain('role="img" aria-label="Lock keeper" class="q-portrait-frame"></span>')
    expect(page).toContain('<span>Lock keeper</span><p>The lock is open.</p>')
    expect(page).not.toContain('<img')
  })

  it('selects exact quest roles on the installed Juniper and Two Banks fixtures', () => {
    const input = JUNIPER_ROUTE.input
    const campaign = newCampaign(input)
    expect(campaign.sister?.district).toBe('river')
    expect(rosterSeason(campaign)).toBe('spring')
    const presentation = input.presentation!
    expect(wardrobeLook(TWO_BANKS.input.presentation, 'fern').portrait).toBe('portrait')
    expect(presentation.contacts?.juniper?.recruitment?.actors?.juniper?.outfit).toBe('work-outfit')
    expect(presentation.dates?.juniper?.visit?.actors?.juniper?.outfit).toBe('night-ball')
    expect(presentation.dates?.juniper?.night?.actors?.juniper?.outfit).toBe('sleepwear')
    expect(battleWardrobe(presentation, 'juniper', presentation.encounters?.['river-lock']?.allies?.juniper).combat).toBeUndefined()

    if (input.schema !== 2 || !campaign.sister) throw new Error('Expected sister fixture')
    const fake = { ...campaign, sister: { ...campaign.sister, contacts: { records: {}, formations: {},
      active: { contact: 'juniper', event: 'recruitment', cursor: 0, choices: {} },
    } } }
    expect(renderToStaticMarkup(<ContactConversation input={input} contact={input.contacts!.juniper!} campaign={fake} send={send} />))
      .toContain('data-fixture-art="portrait"')
    const night = { ...campaign, sister: { ...campaign.sister, wheel: { ...campaign.sister.wheel, booking: {
      date: 'juniper', venue: 'river-inn', day: 6, phase: 'night' as const, cursor: 1,
    } } } }
    expect(renderToStaticMarkup(<CrownwheelView input={input} campaign={night} send={send} />)).toContain('Good morning')
    expect(renderToStaticMarkup(<CrownwheelView input={input} campaign={night} send={send} />)).toContain('data-fixture-art="portrait"')
  })

  it('refuses unknown outfit aliases, an unpinned expression and combat cues for non-Knight art', () => {
    const input = JUNIPER_ROUTE.input
    const presentation = input.presentation!
    const cue = (value: unknown) => ({ ...input, presentation: { ...presentation, contacts: {
      juniper: { introduction: { actors: { juniper: value } } },
    } } })
    expect(() => parseCampaignInput(cue({ outfit: 'garden-party' }))).toThrow('unknown value')
    expect(() => parseCampaignInput(cue({ outfit: 'spring', expression: 'suspicious' }))).toThrow('missing reference')
    expect(() => parseCampaignInput({ ...input, presentation: { ...presentation, encounters: { 'river-lock': {
      allies: { juniper: { outfit: 'spring' } },
    } } } })).toThrow('eligible actor wardrobe')
  })

  it('reopens an older archive with absent art and uses only its own pinned approved backup', async () => {
    const source = contentSource()
    const previous = JUNIPER_ROUTE.input
    const retiredDigest = 'c0e0f09d3ad09f1ddc6e7fd9b7206ecb1e9538da819d4940f92e881cbc4bb06a'
    const oldExpression = {
      path: 'elarion/art/old-expression.' + retiredDigest + '.png', sha256: retiredDigest, bytes: 15,
    }
    const backup = file('canonical-base', 'canonical portrait')
    const newBase = file('new-base', 'later release portrait')
    const previousPresentation = previous.presentation!
    const withLook = (base: string): CampaignInput => ({
      ...previous, presentation: {
        ...previousPresentation,
        files: { ...previousPresentation.files, old: oldExpression, canonical: backup, newer: newBase },
        wardrobe: { juniper: { actorId: 'fixture-juniper', roster: 'spring', looks: {
          ...previousPresentation.wardrobe?.juniper?.looks, spring: { base, expressions: { neutral: 'old' } },
        } } },
      },
    })
    const beforeRef = source.stage('wardrobe-v1', withLook('canonical'))
    const afterRef = source.stage('wardrobe-v2', withLook('newer'), beforeRef, 'identity-v1')
    source.objects.set(backup.path, 'canonical portrait')
    source.objects.set(newBase.path, 'later release portrait')
    const pin = await readCampaignRelease(beforeRef, source.client)
    let progress = await openAuthored('archive-wardrobe', pin)
    progress = await saveExpeditionAction(progress, pin, { kind: 'begin-contact', contact: 'juniper', event: 'introduction' })
    progress = await saveExpeditionAction(progress, pin, { kind: 'next' })
    progress = await saveExpeditionAction(progress, pin, { kind: 'choose', id: 'trail-question', option: 'ford' })
    progress = await saveExpeditionAction(progress, pin, { kind: 'next' })
    source.select(afterRef)
    const selected = (await readSelectedCampaign(source.client))!
    await adoptRelease(progress, pin, selected)
    const pinnedAgain = await readCampaignRelease(beforeRef, source.client)
    const archive = await resumeArchive(progress.account, progress.id, progress.campaign.revision, pinnedAgain)
    expect(archive.ref).toEqual(beforeRef)
    expect(archive.campaign).toEqual(progress.campaign)
    expect(archive.receipts).toEqual(progress.receipts)
    const art: ArtCue = pinnedAgain.input.presentation!.contacts!.juniper!.introduction!
    const appearance = wardrobeLook(pinnedAgain.input.presentation, 'juniper', art.actors?.juniper)
    const read = (file: PackFile) => source.client.pack(file.path, file)
    const open = async ({ file }: { file: PackFile }) => new TextDecoder().decode(await read(file))
    await expect(openPresentationArt(pinnedAgain.input.presentation!, appearance.portrait!, appearance.portraitBackup,
      'ready', read, open)).resolves.toBe('canonical portrait')
    expect(source.reads).not.toContain(newBase.path)
    expect(source.reads).not.toContain(oldExpression.path)
    await expect(openPresentationArt(pinnedAgain.input.presentation!, 'old', 'canonical', 'ready', read, open))
      .resolves.toBe('canonical portrait')
    expect(source.reads).not.toContain(oldExpression.path)
  })
})
