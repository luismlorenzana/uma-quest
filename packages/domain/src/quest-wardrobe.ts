import { isRetiredQuestArt, QUEST_OUTFITS, type QuestOutfit, type StandardArt } from './quest-art'

export const QUEST_WARDROBE_INDEX = 'wardrobe/index.json'
export const WARDROBE_BOARDS = ['uma', 'gen', 'hsr', 'wuwa', 'zzz'] as const
export type WardrobeBoard = typeof WARDROBE_BOARDS[number]
export type WardrobeActor = { id: string; name: string; board: WardrobeBoard; looks: Record<QuestOutfit, StandardArt> }
export type WardrobeIndex = { schema: 1; kind: 'quest-wardrobe'; rankerRevision: number; actors: WardrobeActor[] }

const id = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const digest = /^[a-f0-9]{64}$/
// The four older folder names stay readable: the live index records where its pictures came from.
const sourcePath = /^uma-quest\/(?:uma|gen|hsr|wuwa|zzz|human|elf|devil|angel)\/base-art\/images\/[a-z0-9-]+\.([a-f0-9]{16})\.(png|webp)$/
const invalid = () => { throw new Error('Invalid Quest wardrobe catalog') }
const count = (value: unknown, max: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= max

function record(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid()
  return value as Record<string, unknown>
}

export function parseWardrobeIndex(value: unknown): WardrobeIndex {
  const { schema, kind, rankerRevision, actors } = record(value)
  if (schema !== 1 || kind !== 'quest-wardrobe' || !count(rankerRevision, Number.MAX_SAFE_INTEGER)
    || !Array.isArray(actors) || !actors.length || actors.length > 512) return invalid()
  const ids = new Set<string>()
  const files = new Set<string>()
  const entries = actors.map(raw => {
    const { id: actor, name, board, looks } = record(raw)
    const franchise = WARDROBE_BOARDS.find(key => key === board)
    if (typeof actor !== 'string' || !id.test(actor) || ids.has(actor) || typeof name !== 'string' || !name.trim()
      || name.length > 120 || !franchise) return invalid()
    ids.add(actor)
    const table = record(looks)
    if (Object.keys(table).length !== QUEST_OUTFITS.length) return invalid()
    const slots = Object.fromEntries(QUEST_OUTFITS.map(slot => {
      const { path, sha256, bytes, width, height } = record(table[slot])
      if (typeof path !== 'string' || typeof sha256 !== 'string' || !digest.test(sha256) || files.has(sha256)
        || sourcePath.exec(path)?.[1] !== sha256.slice(0, 16) || isRetiredQuestArt(sha256)
        || !count(bytes, 24_000_000) || !count(width, 8192) || !count(height, 8192)) return invalid()
      files.add(sha256)
      return [slot, { path, sha256, bytes, width, height }]
    })) as WardrobeActor['looks']
    return { id: actor, name, board: franchise, looks: slots }
  })
  return { schema, kind, rankerRevision, actors: entries }
}

