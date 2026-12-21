import type { Ally, Foe, Objective } from './battle'
import type { ContactTable } from './contacts'
import type { CrownwheelInput } from './crownwheel'
import type { Kingdom } from './kingdom'
import type { Presentation } from './presentation'
import type { Dialogue } from './dialogue'

export const CAMPAIGN_SCHEMA = 1
export const SISTER_SCHEMA = 2
export const PROJECT_IDS = ['bridge', 'scouts', 'infirmary'] as const
export const COMPANY_IDS = ['watch', 'riders', 'wardens'] as const
export type Project = typeof PROJECT_IDS[number]
export type Company = typeof COMPANY_IDS[number]
export type DistrictOutcome = 'stores' | 'ford'
export type Rule = 'road' | 'district' | 'claim' | 'defense' | 'recovery' | 'assault' | 'expedition' | 'shared'

export type Scene = { name: string; steps: readonly Dialogue[] }
export type Copy = { name: string; text: string }
export type District = {
  name: string
  seats: readonly string[]
  places: { village: string; crossing: string; keep: string; neighbor: string; source: string }
  completion: Copy
}
export type Seat = { actor: string; battle?: Omit<Ally, 'id' | 'name'> }
export type CampaignWave = { districts: readonly [string, string]; after: readonly string[] }
export type ChapterLead = { district: string; place: string; objective?: string }
export type CanonEntry = {
  opening: string
  hub: { district: string; place: string; venue: string; road?: string }
  recommendation?: { choice: string; destinations: Readonly<Record<string, ChapterLead>> }
}
export type HeroineMilestone = { chapter: string } & ({ choice?: undefined; option?: undefined } | { choice: string; option: string })
export type HeroineRoute = {
  opening: string
  friend: HeroineMilestone
  trusted: HeroineMilestone
  courtship: { chapter: string; choice: string; option: string }
  priorCourtship?: { chapter: string; choice: string; option: string }
  commitment: HeroineMilestone
  ending: string
  dailyDates: readonly string[]
  progressDate?: { date: string; venue: string; chapters: readonly string[] }
}
export type Encounter = { foes: readonly Foe[]; objective: Objective }
type ChapterBase = { district: string; requires: readonly string[] }
export type RelationshipAccess =
  | { choice: string; option: string; chapter?: string }
  | { contact: string; outcome: 'courting' | 'recruitment-declined' | 'courtship-declined' }
type RelationshipDate = { date: string; venue?: string }
export type RelationshipScene = {
  kind: 'rank' | 'ending' | 'friendship' | 'followup'
  actor: string
  rank?: 1 | 2 | 3 | 4
  afterDate?: RelationshipDate | RelationshipDate[]
  anyOf?: readonly RelationshipAccess[]
}
export type SceneChapter = ChapterBase & { kind: 'scene'; scene: string; opening?: string; unlockLoadouts?: true; relationship?: RelationshipScene }
export type SharedDeparture = { seats: readonly string[]; encounter: string; returnChapter: string }
export type EncounterRoute =
  | { rule: 'road' | 'claim' | 'recovery' | 'expedition'; encounter: string }
  | { rule: 'district'; choice: string; outcomes: Readonly<Record<string, DistrictOutcome>>; stores: string; ford: string }
  | { rule: 'defense'; hold: string; escort: string }
  | { rule: 'assault'; road: string; ford: string; watchSeat: string }
  | { rule: 'shared'; departures: Readonly<Record<string, SharedDeparture>>; provisions: number }
export type EncounterChapter = ChapterBase & Copy & { kind: 'encounter'; action: string } & EncounterRoute

export type Chapter = SceneChapter | EncounterChapter
export type CampaignInput = {
  name: string
  presentation?: Presentation
  actors: Readonly<Record<string, Ally>>
  speakers: Readonly<Record<string, string>>
  seats: Readonly<Record<string, Seat>>
  districts: Readonly<Record<string, District>>
  scenes: Readonly<Record<string, Scene>>
  chapters: Readonly<Record<string, Chapter>>
  encounters: Readonly<Record<string, Encounter>>
  projects: Readonly<Record<Project, Copy & { cost: number }>>
  companies: Readonly<Record<Company, Copy>>
} & (
  | { schema: typeof CAMPAIGN_SCHEMA }
  | { schema: typeof SISTER_SCHEMA; startDistrict: string; crownwheel: CrownwheelInput; contacts?: ContactTable; waves?: readonly CampaignWave[]; kingdom?: Kingdom; canon?: CanonEntry; heroineRoutes?: Readonly<Record<string, HeroineRoute>> }
)

export function availableDistricts(input: CampaignInput, progress: { read: readonly string[] }): readonly string[] {
  if (input.schema !== SISTER_SCHEMA || !input.waves) return Object.keys(input.districts)
  const districts: string[] = input.canon ? [input.canon.hub.district] : []
  for (const wave of input.waves) {
    if (!wave.after.every(id => progress.read.includes(id))) break
    districts.push(...wave.districts)
  }
  return districts
}

export function fighterAt(input: CampaignInput, id: string): Ally {
  const seat = input.seats[id]!
  const actor = input.actors[seat.actor]!
  return seat.battle ? { ...actor, ...seat.battle } : actor
}

export function partyOf(input: CampaignInput, district: District): Ally[] {
  return district.seats.map(seat => fighterAt(input, seat))
}

export function sceneOf(input: CampaignInput, chapter: string): Scene {
  return input.scenes[(input.chapters[chapter] as SceneChapter).scene]!
}

export function relationshipOf(input: CampaignInput, id: string) {
  const chapter = input.chapters[id]
  return chapter?.kind === 'scene' ? chapter.relationship : undefined
}
