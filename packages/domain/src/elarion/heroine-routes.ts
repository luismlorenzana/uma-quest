import type { Campaign } from './campaign'
import type { CampaignInput, HeroineMilestone, HeroineRoute } from './input'

export type RelationshipTier = 'Met' | 'Friend' | 'Trusted' | 'Dating' | 'True Love'

export function heroineRouteFor(input: CampaignInput, actor: string): HeroineRoute | undefined {
  if (input.schema !== 2) return
  const entry = Object.entries(input.heroineRoutes ?? {}).find(([seat]) => input.seats[seat]?.actor === actor)
  return entry?.[1]
}

export function heroineOpeningSeat(input: CampaignInput, chapter: string) {
  const bound = input.schema === 2 && Object.entries(input.heroineRoutes ?? {}).find(([, route]) => route.opening === chapter)
  if (bound) return bound[0]
  const original = input.chapters[chapter]
  return original?.kind === 'scene' ? original.opening : undefined
}

function settled(campaign: Campaign, milestone: HeroineMilestone) {
  return campaign.read.includes(milestone.chapter)
    && (!milestone.choice || campaign.choices[milestone.choice] === milestone.option)
}

function agreed(campaign: Campaign, route: HeroineRoute) {
  return settled(campaign, route.courtship) || !!route.priorCourtship && settled(campaign, route.priorCourtship)
}

/** A completed scene and its saved outcome are the receipt. Rank and Vow never supply a tier. */
export function heroineTier(campaign: Campaign, route: HeroineRoute): RelationshipTier | undefined {
  if (campaign.read.includes(route.ending)) return 'True Love'
  if (agreed(campaign, route)) return settled(campaign, route.commitment) ? 'True Love' : 'Dating'
  if ([route.courtship, route.priorCourtship].some(offer => offer && settled(campaign, { ...offer, option: 'later' }))) return 'Trusted'
  if (settled(campaign, route.friend)) return settled(campaign, route.trusted) ? 'Trusted' : 'Friend'
  if (campaign.read.includes(route.opening)) return 'Met'
}

export function heroineChapterReady(input: CampaignInput, campaign: Campaign, chapter: string) {
  if (input.schema !== 2 || !input.heroineRoutes) return true
  return Object.values(input.heroineRoutes).every(route => {
    if (chapter === route.friend.chapter && chapter !== route.opening) return campaign.read.includes(route.opening) || agreed(campaign, route)
    if (chapter === route.trusted.chapter) return settled(campaign, route.friend) || agreed(campaign, route)
    if (chapter === route.courtship.chapter) return settled(campaign, route.trusted) || agreed(campaign, route)
    if (chapter === route.commitment.chapter) return agreed(campaign, route)
    return true
  })
}

export function heroineDateProgress(campaign: Campaign, route: HeroineRoute, chapter: string) {
  const date = route.progressDate
  return !!date && date.chapters.includes(chapter) && agreed(campaign, route)
    && !!campaign.sister?.wheel.history.some(outcome => outcome.result === 'completed' && outcome.attended !== false
      && outcome.date === date.date && outcome.venue === date.venue)
}

export function dailyDateConsent(input: CampaignInput, campaign: Campaign) {
  if (input.schema !== 2 || !input.heroineRoutes) return
  const dates = new Map<string, { agreed: boolean; earlierAgreementFor?: string }>()
  for (const route of Object.values(input.heroineRoutes)) {
    const earlierAgreementFor = route.priorCourtship && settled(campaign, route.priorCourtship)
      ? route.courtship.chapter : undefined
    for (const date of route.dailyDates) dates.set(date, { agreed: agreed(campaign, route), earlierAgreementFor })
  }
  return dates
}
