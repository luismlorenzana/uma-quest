import { FLINTMERE_REF, FLINTMERE_V1, fromFlintmereV1, JUNIPER_ROUTE_REF, parseCampaignInput, sameContent,
  TWO_BANKS_REF, TWO_BANKS_V1, type ContentRef } from '@quest/domain/elarion'
import { TWO_BANKS_PRESENTATION } from './fixture-art'
import { JUNIPER_ROUTE_V1 } from './juniper-fixture'
import { readCampaignRelease, type ElarionFiles, type LoadedRelease } from './pack'
import { elarionDB, loadProfile, newProfile } from './save'

export const FLINTMERE: LoadedRelease = { ref: FLINTMERE_REF, input: parseCampaignInput(FLINTMERE_V1) }
export const TWO_BANKS: LoadedRelease = { ref: TWO_BANKS_REF, input: parseCampaignInput({ ...TWO_BANKS_V1, presentation: TWO_BANKS_PRESENTATION }) }
export const JUNIPER_ROUTE: LoadedRelease = { ref: JUNIPER_ROUTE_REF, input: parseCampaignInput(JUNIPER_ROUTE_V1) }

export function readFixtureOrAuthored(ref: ContentRef, files?: ElarionFiles) {
  const release = [FLINTMERE, TWO_BANKS, JUNIPER_ROUTE].find(row => sameContent(row.ref, ref))
  return release ? Promise.resolve(release) : readCampaignRelease(ref, files)
}

export function openFlintmere(account: string) {
  return elarionDB.transaction('rw', elarionDB.profiles, elarionDB.expeditions, async () => {
    if (await elarionDB.profiles.get([account, 'flintmere'])) return loadProfile(account, 'flintmere')
    const legacy = await elarionDB.expeditions.get(account)
    if (legacy && legacy.version !== 1) throw new Error('This Flintmere save needs a compatible game build.')
    return newProfile(account, 'flintmere', FLINTMERE, legacy && fromFlintmereV1(legacy))
  })
}

function openBuiltIn(account: string, id: string, release: LoadedRelease) {
  return elarionDB.transaction('rw', elarionDB.profiles, async () => {
    if (await elarionDB.profiles.get([account, id])) return loadProfile(account, id)
    return newProfile(account, id, release)
  })
}

export const openTwoBanks = (account: string) => openBuiltIn(account, 'two-banks', TWO_BANKS)
export const openJuniperRoute = (account: string) => openBuiltIn(account, 'juniper-route', JUNIPER_ROUTE)
