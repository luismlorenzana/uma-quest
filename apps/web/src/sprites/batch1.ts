// Batch 1's sets (Q6, SL3), shared by every stage screen and kept a minute after one closes, so moving between the test
// room and the dungeon never downloads or decodes them again (N5).
import { CONTENT } from '../content/client'
import { SetCache } from './cache'
import { loadSpriteSet, decodeImage, type LoadedSet } from './loader'

export const BATCH_SETS = new SetCache<LoadedSet<HTMLImageElement> | null>(async (id) => {
  const client = await CONTENT.release()
  const manifest = await CONTENT.manifest()
  const art = await client.art(manifest)
  return art ? loadSpriteSet(client, manifest, art, id, decodeImage) : null
}, () => undefined)
