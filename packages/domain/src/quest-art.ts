import type { PackFile } from './story/pack'

export { isRetiredQuestArt } from './quest-art-retirement'

export const QUEST_OUTFITS = [
  'spring', 'summer', 'fall', 'winter',
  'sleepwear', 'swimwear', 'work-outfit', 'night-ball',
  'knight-armor', 'knight-armor-arcane-wings',
] as const
export type QuestOutfit = typeof QUEST_OUTFITS[number]
export const CONCORD_ART_INDEX = 'concord-art/index.json'
export const CONCORD_ART_FILE = /^concord-art\/files\/[a-f0-9]{64}\.(?:png|webp)$/
export const CONCORD_WALKING_FILE = /^concord-art\/walking\/[a-f0-9]{64}\.(?:json|png|webp)$/
export const PORTRAIT_USES = ['roster', 'introduction', 'recruitment', 'dialogue', 'battle'] as const
export type PortraitUse = typeof PORTRAIT_USES[number]
const COMBAT = ['knight-armor', 'knight-armor-arcane-wings'] as const

const stableId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const digest = /^[a-f0-9]{64}$/
type SourceCategory = 'base-art' | 'expressions'
export type StandardArt = PackFile & { width: number; height: number }
type ConcordLook = { base: StandardArt; expressions?: Readonly<Record<string, StandardArt>> }
export type ConcordWalking = { scenes: Readonly<Record<string, string>>;
  looks: Readonly<Record<string, { outfit: number; set: PackFile; pages: readonly StandardArt[] }>> }
type ConcordActor = {
  actorId: string
  walking?: ConcordWalking
  outfitIds: readonly number[]
  slots: Readonly<Partial<Record<PortraitUse, QuestOutfit>>>
  looks: Readonly<Partial<Record<QuestOutfit, ConcordLook>>>
}
export type ConcordArt = { schema: 1; kind: 'quest-standard-base-art'; rankerRevision: number; actors: readonly ConcordActor[] }

export function questOutfit(value: unknown): value is QuestOutfit {
  return typeof value === 'string' && QUEST_OUTFITS.some(key => key === value)
}

export function questCombatOutfit(value: unknown) {
  return COMBAT.some(key => key === value)
}

const invalid = () => { throw new Error('Invalid Concord standard art binding') }

function object(value: unknown, fields?: readonly string[]) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid()
  const row = value as Record<string, unknown>
  if (fields && Object.keys(row).some(key => !fields.includes(key))) return invalid()
  return row
}

function count(value: unknown, max = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= max
}

function source(value: unknown, category: SourceCategory): StandardArt {
  const row = object(value, ['path', 'sha256', 'bytes', 'width', 'height'])
  const { path, sha256, bytes, width, height } = row
  if (typeof path !== 'string' || typeof sha256 !== 'string' || !digest.test(sha256)
    || !count(bytes, 24_000_000) || !count(width, 8192) || !count(height, 8192)) return invalid()
  const pattern = new RegExp('^uma-quest/uma/' + category + '/images/[a-z0-9][a-z0-9-]*\\.' + sha256.slice(0, 16) + '\\.(?:png|webp)$')
  if (!pattern.test(path)) return invalid()
  return { path, sha256, bytes, width, height }
}

export function parseConcordArt(value: unknown): ConcordArt {
  const row = object(value, ['schema', 'kind', 'rankerRevision', 'actors'])
  if (row.schema !== 1 || row.kind !== 'quest-standard-base-art' || !count(row.rankerRevision)
    || !Array.isArray(row.actors) || row.actors.length > 512) return invalid()
  const outfits = new Set<number>()
  const actors = new Set<string>()
  const files = new Map<string, { actor: string; outfit: string }>()
  const entries = row.actors.map(raw => {
    const row = object(raw, ['actorId', 'outfitIds', 'slots', 'looks', 'walking'])
    const { actorId, outfitIds } = row
    if (typeof actorId !== 'string' || !stableId.test(actorId) || actors.has(actorId)
      || !Array.isArray(outfitIds) || !outfitIds.length || outfitIds.length > 64) return invalid()
    actors.add(actorId)
    for (const id of outfitIds) {
      if (!count(id) || outfits.has(id)) return invalid()
      outfits.add(id)
    }
    const pin = (raw: unknown, category: SourceCategory, outfit: string) => {
      const asset = source(raw, category)
      const previous = files.get(asset.sha256)
      if (previous && (previous.actor !== actorId || previous.outfit !== outfit)) return invalid()
      files.set(asset.sha256, { actor: actorId, outfit })
      return asset
    }
    const looks = Object.fromEntries(Object.entries(object(row.looks)).map(([key, value]) => {
      if (!questOutfit(key)) return invalid()
      const look = object(value, ['base', 'expressions'])
      const expressions = look.expressions === undefined ? undefined
        : Object.fromEntries(Object.entries(object(look.expressions)).map(([expression, value]) => {
          if (!stableId.test(expression)) return invalid()
          return [expression, pin(value, 'expressions', key)]
        }))
      return [key, { base: pin(look.base, 'base-art', key), expressions }]
    })) as ConcordActor['looks']
    if (!Object.keys(looks).length) return invalid()
    const slots = object(row.slots, PORTRAIT_USES)
    for (const [lane, outfit] of Object.entries(slots)) {
      if (!questOutfit(outfit) || !looks[outfit] || (lane === 'battle' && !questCombatOutfit(outfit))) return invalid()
    }
    const walking = row.walking === undefined ? undefined : parseConcordWalking(row.walking, outfitIds as number[])
    return { actorId, outfitIds: outfitIds as number[], looks, slots: slots as ConcordActor['slots'], ...(walking && { walking }) }
  })
  return { schema: 1, kind: row.kind, rankerRevision: row.rankerRevision, actors: entries }
}

function parseConcordWalking(value: unknown, outfits: readonly number[]): ConcordWalking {
  const row = object(value, ['looks', 'scenes'])
  const rawLooks = Object.entries(object(row.looks))
  if (!rawLooks.length || rawLooks.length > 5) return invalid()
  const asset = (raw: unknown, page: boolean): StandardArt => {
    const row = object(raw, page ? ['path', 'sha256', 'bytes', 'width', 'height'] : ['path', 'sha256', 'bytes'])
    const { path, sha256, bytes, width, height } = row
    if (typeof path !== 'string' || typeof sha256 !== 'string' || !digest.test(sha256) || !count(bytes, 24_000_000)
      || !path.startsWith('concord-art/walking/' + sha256 + '.')) return invalid()
    if (page ? !/\.(png|webp)$/.test(path) || !count(width, 8192) || !count(height, 8192) : path !== 'concord-art/walking/' + sha256 + '.json') return invalid()
    return { path, sha256, bytes, width: page ? width as number : 0, height: page ? height as number : 0 }
  }
  const looks = Object.fromEntries(rawLooks.map(([key, val]) => {
    const look = object(val, ['outfit', 'set', 'pages'])
    const { outfit, pages } = look
    if (!stableId.test(key) || !count(outfit) || !outfits.includes(outfit)
      || !Array.isArray(pages) || !pages.length || pages.length > 32) return invalid()
    const { path, sha256, bytes } = asset(look.set, false)
    return [key, { outfit, set: { path, sha256, bytes }, pages: pages.map(page => asset(page, true)) }]
  }))
  const scenes = Object.fromEntries(Object.entries(object(row.scenes)).map(([scene, look]) => {
    if (!stableId.test(scene) || typeof look !== 'string' || !Object.hasOwn(looks, look)) return invalid()
    return [scene, look]
  }))
  return { looks, scenes }
}

export function samePortraitFrame(candidate?: { width?: number; height?: number }, neutral?: { width?: number; height?: number }) {
  return !!candidate?.width && !!candidate.height && candidate.width === neutral?.width && candidate.height === neutral.height
}

export function concordLook(actor: ConcordActor | undefined, lane: PortraitUse, expression: string | null = 'neutral') {
  const key = actor?.slots[lane] ?? (lane === 'battle' ? undefined : actor?.slots.roster)
  const look = key ? actor?.looks[key] : undefined
  const neutral = look?.expressions?.neutral
  const requested = expression ? look?.expressions?.[expression] : undefined
  return (expression === null ? undefined : samePortraitFrame(requested, neutral) ? requested : neutral) ?? look?.base
}

/** The official fallback uses the same master-data outfit as the saved traveler. */
export function isOfficialConcordBust(outfitId: number, path: string): boolean {
  const matched = /^art\/outfit-busts\/(\d+)\.[a-f0-9]{16}\.webp$/.exec(path)
  return !!matched && matched[1] === String(outfitId)
}

export function concordArtFile(asset: StandardArt): PackFile {
  return { path: 'concord-art/files/' + asset.sha256 + (asset.path.endsWith('.webp') ? '.webp' : '.png'),
    bytes: asset.bytes, sha256: asset.sha256 }
}
