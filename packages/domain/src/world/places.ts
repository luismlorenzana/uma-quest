// The world's 76 places (Q22; the spec's part 1, SP1–SP4, SP7, SP8): the Hub in the middle, five regions as wedges
// clockwise from the top, five zones a region in rings outward, each zone a town and two dungeons. Ids are save v4's
// (SP2): `hub`, `<region>-<band>`, `<town>a` (the easier) and `<town>b`. Travel (SP3): a place is one tap away when it's
// reached, or linked to a reached place, and the Hub counts as reached in every save. A place opens only once the game has
// built it; the rest show on the map as not open yet. Small tables only, so it rides in the domain's main entry.

export const REGIONS = ['warrior', 'spellblade', 'mage', 'summoner', 'healer'] as const
export type Region = (typeof REGIONS)[number]
export const BANDS = [1, 2, 3, 4, 5] as const

export type Biome = 'forest' | 'meadow' | 'ruins' | 'marsh' | 'coast' | 'cavern' | 'highlands' | 'snowfield' | 'desert' | 'volcano' | 'sky'

/** Each region's five zones' biomes, band 1 to 5 (SP4). */
export const ZONE_BIOMES: Readonly<Record<Region, readonly [Biome, Biome, Biome, Biome, Biome]>> = {
  warrior: ['forest', 'cavern', 'highlands', 'desert', 'volcano'],
  spellblade: ['meadow', 'coast', 'ruins', 'snowfield', 'sky'],
  mage: ['ruins', 'forest', 'snowfield', 'cavern', 'ruins'],
  summoner: ['marsh', 'meadow', 'cavern', 'highlands', 'desert'],
  healer: ['coast', 'marsh', 'forest', 'meadow', 'snowfield'],
}

/** Each region's dungeons' weapon kinds, its easier one and its harder one, the same in every band (SP8). */
export const REGION_KINDS: Readonly<Record<Region, readonly [string, string]>> = {
  warrior: ['greatsword', 'axe'],
  spellblade: ['katana', 'tome-lightning'],
  mage: ['tome-fire', 'tome-ice'],
  summoner: ['bow', 'tome-dark'],
  healer: ['lance', 'tome-light'],
}

export type PlaceKind = 'hub' | 'town' | 'dungeon'

export interface Place {
  id: string
  kind: PlaceKind
  /** Null for the Hub. */
  region: Region | null
  /** 0 for the Hub. */
  band: number
  /** The zone's biome (null for the Hub). */
  biome: Biome | null
  /** A dungeon's town; a town's own id; null for the Hub. */
  town: string | null
  /** A dungeon's level (SP7). */
  level: number | null
  /** A dungeon's weapon kind (SP8). */
  weapon: string | null
  /** Band 1's working name (original and generic); null elsewhere until Phase 6 names it. */
  name: string | null
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** A dungeon's level (SP7): region *r* in band *b* is at place (r − (b − 1)) mod 5; its easier dungeon is Lv
 * 10(b − 1) + place + 1 and its harder one five more. */
export function dungeonLevel(region: Region, band: number, which: 'a' | 'b'): number {
  const r = REGIONS.indexOf(region)
  const place = (((r - (band - 1)) % 5) + 5) % 5
  return 10 * (band - 1) + place + 1 + (which === 'b' ? 5 : 0)
}

/** Band 1's working names (Q22): the towns by their region, the dungeons by their biome and mood. */
const BAND_1_NAMES: Readonly<Record<string, string>> = {
  hub: 'The Hub',
  'warrior-1': 'Warrior town', 'spellblade-1': 'Spellblade town', 'mage-1': 'Mage town', 'summoner-1': 'Summoner town', 'healer-1': 'Healer town',
  'warrior-1a': 'The forest', 'spellblade-1a': 'The meadow', 'mage-1a': 'The old school', 'summoner-1a': 'The bog', 'healer-1a': 'The tide shore',
  'warrior-1b': 'The thicket', 'spellblade-1b': 'The storm fields', 'mage-1b': 'The cold cloister', 'summoner-1b': 'The gloom fen', 'healer-1b': 'The pearl strand',
}

function buildPlaces(): Place[] {
  const out: Place[] = [{ id: 'hub', kind: 'hub', region: null, band: 0, biome: null, town: null, level: null, weapon: null, name: BAND_1_NAMES.hub! }]
  for (const region of REGIONS) {
    for (const band of BANDS) {
      const town = `${region}-${band}`, biome = ZONE_BIOMES[region][band - 1]!
      out.push({ id: town, kind: 'town', region, band, biome, town, level: null, weapon: null, name: BAND_1_NAMES[town] ?? null })
      for (const which of ['a', 'b'] as const) {
        const id = `${town}${which}`
        out.push({ id, kind: 'dungeon', region, band, biome, town, level: dungeonLevel(region, band, which),
          weapon: REGION_KINDS[region][which === 'a' ? 0 : 1]!, name: BAND_1_NAMES[id] ?? null })
      }
    }
  }
  return out
}

/** Every place: the Hub, 25 towns and 50 dungeons, region by region, band by band. */
export const WORLD_PLACES: readonly Place[] = buildPlaces()
const BY_ID = new Map(WORLD_PLACES.map((p) => [p.id, p]))

/** A place by id, or undefined. */
export const placeById = (id: string): Place | undefined => BY_ID.get(id)

/** A place's name: band 1's working name, else its region, zone and kind ("Mage 3 town", "Mage 3, Lv 21"). */
export function placeName(id: string): string {
  const p = BY_ID.get(id)
  if (!p) return id
  if (p.name) return p.name
  const zone = `${cap(p.region!)} ${p.band}`
  return p.kind === 'town' ? `${zone} town` : `${zone}, Lv ${p.level}`
}

/** The links (SP3): the Hub to the five zone-1 towns; a town to its two dungeons; a town to the next town out. */
export const WORLD_LINKS: readonly (readonly [string, string])[] = [
  ...REGIONS.map((r) => ['hub', `${r}-1`] as const),
  ...REGIONS.flatMap((r) => BANDS.flatMap((b) => [[`${r}-${b}`, `${r}-${b}a`] as const, [`${r}-${b}`, `${r}-${b}b`] as const])),
  ...REGIONS.flatMap((r) => BANDS.slice(0, 4).map((b) => [`${r}-${b}`, `${r}-${b + 1}`] as const)),
]

/** The places a save has reached, with the Hub, which every save has (SP3). */
export const reachedWithHub = (reached: readonly string[]): ReadonlySet<string> => new Set(['hub', ...reached])

/** Whether a place is one tap away: reached, or linked to a reached place (SP3). */
export function isTravellable(id: string, reached: readonly string[]): boolean {
  const r = reachedWithHub(reached)
  return r.has(id) || WORLD_LINKS.some(([a, b]) => (a === id && r.has(b)) || (b === id && r.has(a)))
}

/** The places the game has built so far: a town with its design, a dungeon with its designs and data. Q24 built band 1's
 * ten dungeons and Q23 the Hub and the four region towns: all of band 1. */
export const BUILT_PLACES: ReadonlySet<string> = new Set([
  'hub', 'warrior-1', 'spellblade-1', 'mage-1', 'summoner-1', 'healer-1',
  'warrior-1a', 'spellblade-1a', 'mage-1a', 'summoner-1a', 'healer-1a', 'warrior-1b', 'spellblade-1b', 'mage-1b', 'summoner-1b', 'healer-1b',
])

/** Whether a place is open: built, so a party can go there. */
export const isBuilt = (id: string): boolean => BUILT_PLACES.has(id)

/** A party can travel to a place now: it's built and one tap away. */
export const canTravelTo = (id: string, reached: readonly string[]): boolean => isBuilt(id) && isTravellable(id, reached)

/** A zone's three places: its town and its two dungeons. */
export function zonePlaces(region: Region, band: number): { town: Place; a: Place; b: Place } {
  return { town: BY_ID.get(`${region}-${band}`)!, a: BY_ID.get(`${region}-${band}a`)!, b: BY_ID.get(`${region}-${band}b`)! }
}
