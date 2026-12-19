import type { PackFile } from '../story/pack'
import type { Campaign } from './campaign'
import { encounterSelection, districtChapters } from './campaign'
import type { CampaignInput, Chapter } from './input'

export const ELARION_ART_PATH = /^elarion\/art\/[a-z][a-z0-9-]{0,63}\.[a-f0-9]{64}\.(?:json|png|webp)$/

export type MapPlace = { name: string; x: number; y: number }
export type DistrictMap = {
  start: string
  places: Readonly<Record<string, MapPlace>>
  roads: readonly (readonly [string, string])[]
  chapters: Readonly<Record<string, string>>
  encounters?: Readonly<Record<string, string>>
  venues?: Readonly<Record<string, string>>
  backdrop?: string
}

export type SpriteArt =
  | { kind: 'image'; image: string }
  | { kind: 'field' | 'traveler-keys'; set: string; outfit: number; pages: readonly string[] }

export type Presentation = {
  maps?: Readonly<Record<string, DistrictMap>>
  files?: Readonly<Record<string, PackFile>>
  actors?: Readonly<Record<string, { field?: SpriteArt; combat?: SpriteArt; portrait?: string }>>
  encounters?: Readonly<Record<string, { backdrop?: string; foes?: Readonly<Record<string, string>> }>>
  venues?: Readonly<Record<string, string>>
}

export function artFiles(input: CampaignInput): readonly PackFile[] {
  return Object.values(input.presentation?.files ?? {})
}

export function visitsDistrict(chapter: Chapter, district: string) {
  return chapter.kind === 'encounter' && chapter.rule === 'shared'
    ? Object.hasOwn(chapter.departures, district) : chapter.district === district
}

/** Older releases use their existing district labels with a generated itinerary. */
export function districtMap(input: CampaignInput, district: string): DistrictMap {
  const authored = input.presentation?.maps?.[district]
  if (authored) return authored
  const data = input.districts[district]!
  const places: Record<string, MapPlace> = {
    village: { name: data.places.village, x: 14, y: 69 },
    crossing: { name: data.places.crossing, x: 35, y: 38 },
    keep: { name: data.places.keep, x: 59, y: 22 },
    neighbor: { name: data.places.neighbor, x: 61, y: 77 },
    source: { name: data.places.source, x: 83, y: 48 },
  }
  const chapters = Object.fromEntries(Object.entries(input.chapters).filter(([, chapter]) => visitsDistrict(chapter, district))
    .map(([id, chapter]) => [id, chapterPlace(chapter)]))
  const venues = input.schema === 2 ? Object.fromEntries(Object.entries(input.crownwheel.venues)
    .filter(([, venue]) => venue.kind === 'hub' || venue.district === district)
    .map(([id, venue]) => [id, venue.kind === 'hub' ? 'neighbor' : 'village'])) : {}
  return { places, chapters, venues, start: 'village',
    roads: [['village', 'crossing'], ['crossing', 'keep'], ['crossing', 'neighbor'], ['keep', 'source'], ['neighbor', 'source']] }
}

function chapterPlace(chapter: Chapter) {
  if (chapter.kind === 'scene') return 'village'
  switch (chapter.rule) {
    case 'road': case 'district': case 'recovery': return 'crossing'
    case 'claim': case 'defense': return 'keep'
    case 'shared': return 'neighbor'
    case 'assault': case 'expedition': return 'source'
  }
}

export function campaignPosition(input: CampaignInput, campaign: Campaign) {
  const active = campaign.battle?.input.id ?? campaign.chapter
  const district = campaign.battle?.input.preparation?.district ?? campaign.sister?.district
    ?? (active ? input.chapters[active]?.district : undefined) ?? Object.keys(input.districts)[0]!
  const map = districtMap(input, district)
  const id = active ?? campaign.sister?.ledgers[district]?.checkpoint
  const chapter = id ? input.chapters[id] : undefined
  const encounter = campaign.battle?.input.encounter
    ?? (chapter?.kind === 'encounter' ? encounterSelection(input, campaign, chapter, district) : undefined)
  const place = (encounter && map.encounters?.[encounter]) || (id && map.chapters[id]) || map.start
  return { district, map, place, encounter }
}

export function mapRoutes(input: CampaignInput, campaign: Campaign, map: DistrictMap) {
  const ready = new Set(districtChapters(input, campaign))
  return Object.entries(map.chapters).map(([id, place]) => {
    const chapter = input.chapters[id]!
    const name = chapter.kind === 'scene' ? input.scenes[chapter.scene]!.name : chapter.name
    const status = campaign.chapter === id ? 'active'
      : campaign.read.includes(id) || campaign.completed.includes(id) ? 'complete'
      : ready.has(id) ? 'ready' : 'locked'
    return { id, place, name, status, shared: chapter.kind === 'encounter' && chapter.rule === 'shared' }
  })
}
