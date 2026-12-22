import { kingdomOf, type WorldEvidence } from './kingdom'
import { isRetiredQuestArt, samePortraitFrame, type QuestOutfit, type StandardArt } from '../quest-art'
import type { PackFile } from '../story/pack'
import { crownDate } from './crownwheel'
import type { Campaign } from './campaign'
import { encounterSelection, districtChapters } from './campaign'
import { relationshipOf, type CampaignInput, type Chapter } from './input'

export const ELARION_ART_PATH = /^elarion\/art\/[a-z][a-z0-9-]{0,63}\.[a-f0-9]{64}\.(?:json|png|webp)$/

export type MapPlace = { name: string; x: number; y: number; image?: string }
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
  | { kind: 'field'; set: string; outfit: number; pages: readonly string[] }
  | { kind: 'traveler-keys'; set: string; outfit: number; pages: readonly string[];
    weapons?: { set: string; pages: readonly string[] } }

export type OutfitAppearance = { outfit: QuestOutfit; expression?: string }
export type ArtCue = { actors?: Readonly<Record<string, OutfitAppearance>>; splash?: string }
export type DateArtCue = ArtCue & { venue?: string; beats?: Readonly<Record<string, string>> }
export type WardrobeLook = { base: string; expressions?: Readonly<Record<string, string>>; field?: SpriteArt; combat?: SpriteArt }
export type WardrobeActor = { actorId: string; roster?: QuestOutfit; looks: Readonly<Partial<Record<QuestOutfit, WardrobeLook>>> }

export type Presentation = {
  maps?: Readonly<Record<string, DistrictMap>>
  walking?: Readonly<Record<string, { looks: Readonly<Record<string, Extract<SpriteArt, { kind: 'field' }>>>;
    scenes: Readonly<Record<string, string>> }>>
  files?: Readonly<Record<string, PackFile & Partial<Pick<StandardArt, 'width' | 'height'>>>>
  actors?: Readonly<Record<string, { field?: SpriteArt; combat?: SpriteArt; portrait?: string }>>
  wardrobe?: Readonly<Record<string, WardrobeActor>>
  scenes?: Readonly<Record<string, ArtCue>>
  contacts?: Readonly<Record<string, Readonly<Record<string, ArtCue>>>>
  dates?: Readonly<Record<string, Readonly<Partial<Record<'visit' | 'invitation' | 'night' | 'farewell', DateArtCue>>>>>
  encounters?: Readonly<Record<string, {
    backdrop?: string; foes?: Readonly<Record<string, string>>; allies?: Readonly<Record<string, OutfitAppearance>>
  }>>
  venues?: Readonly<Record<string, string>>
}

export function canonTextOnlySpeaker(input: CampaignInput, actor: string): boolean {
  return input.schema === 2 && !!input.canon && Object.hasOwn(input.speakers, actor)
}

export function dateArtAt(presentation: Presentation | undefined, date: string, venue: string,
  phase: keyof NonNullable<Presentation['dates']>[string]) {
  const cue = presentation?.dates?.[date]?.[phase]
  return cue?.venue && cue.venue !== venue ? undefined : cue
}

export function wardrobeLook(presentation: Presentation | undefined, actor: string, appearance?: OutfitAppearance, season?: QuestOutfit, lineExpression?: string) {
  const wardrobe = presentation?.wardrobe?.[actor]
  const key = appearance?.outfit ?? (season && wardrobe?.looks[season] ? season : wardrobe?.roster)
  const look = key ? wardrobe?.looks[key] : undefined
  const expression = lineExpression ?? appearance?.expression ?? 'neutral'
  const legacyPortrait = presentation?.actors?.[actor]?.portrait
  // Explicit outfit cues recover within that outfit. A default line can use its named actor portrait.
  const neutral = look?.expressions?.neutral
  const requested = look?.expressions?.[expression]
  const pinned = [samePortraitFrame(presentation?.files?.[requested ?? ''], presentation?.files?.[neutral ?? '']) ? requested : neutral, neutral,
    !appearance && !season ? legacyPortrait : undefined, look?.base, !look ? legacyPortrait : undefined]
  const [portrait, ...portraitAlternates] = [...new Set(pinned)].filter((id): id is string =>
    id !== undefined && !isRetiredQuestArt(presentation?.files?.[id]?.sha256))
  return { portrait, portraitBackup: portraitAlternates[0], portraitAlternates,
    field: look?.field ?? presentation?.actors?.[actor]?.field,
    combat: look?.combat ?? presentation?.actors?.[actor]?.combat }
}

const wardrobeSeasons = { Greenwake: 'spring', Highsun: 'summer', Goldfall: 'fall', Deepfrost: 'winter' } as const

export function rosterSeason(campaign: Campaign): QuestOutfit | undefined {
  return campaign.sister ? wardrobeSeasons[crownDate(campaign.sister.wheel.day).season] : undefined
}

export function battleWardrobe(presentation: Presentation | undefined, actor: string, appearance?: OutfitAppearance) {
  const selected = appearance ?? (presentation?.wardrobe?.[actor]?.looks['knight-armor'] ? { outfit: 'knight-armor' as const } : undefined)
  const look = wardrobeLook(presentation, actor, selected)
  return { combat: look.combat, portrait: selected ? look.portrait : presentation?.actors?.[actor]?.portrait,
    portraitBackup: selected ? look.portraitBackup : undefined }
}

export function sceneArt(input: CampaignInput, chapter: string) {
  const step = input.chapters[chapter]
  const cue = step?.kind === 'scene' ? input.presentation?.scenes?.[step.scene] : undefined
  const canon = input.schema === 2 ? input.canon : undefined
  if (cue?.splash || !canon || chapter !== canon.opening) return cue
  const { district, place } = canon.hub
  const splash = input.presentation?.maps?.[district]?.places[place]?.image
  return splash ? { ...cue, splash } : cue
}

export function artFiles(input: CampaignInput): readonly PackFile[] {
  return Object.values(input.presentation?.files ?? {})
}

/** A new candidate cannot make a withdrawn presentation asset part of its release closure. */
export function publishableArtFiles(input: CampaignInput): readonly PackFile[] {
  const files = artFiles(input)
  const retired = files.find(file => isRetiredQuestArt(file.sha256))
  if (retired) throw new Error('Elarion candidate pins retired Quest art: ' + retired.path)
  return files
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
  const location = (id && kingdomOf(input)?.routes[id]?.location) || map.places[place]!.name
  return { district, map, place, encounter, location }
}

export function mapRoutes(input: CampaignInput, campaign: Campaign, map: DistrictMap, evidence?: WorldEvidence) {
  const ready = new Set(districtChapters(input, campaign, evidence))
  const chapters = Object.entries(map.chapters).filter(([id]) => relationshipOf(input, id)?.kind !== 'friendship')
  return chapters.map(([id, place]) => {
    const chapter = input.chapters[id]!
    const name = chapter.kind === 'scene' ? input.scenes[chapter.scene]!.name : chapter.name
    const status = campaign.chapter === id ? 'active'
      : campaign.read.includes(id) || campaign.completed.includes(id) ? 'complete'
      : ready.has(id) ? 'ready' : 'locked'
    return { id, place, name, status, shared: chapter.kind === 'encounter' && chapter.rule === 'shared' }
  })
}
