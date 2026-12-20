// Batch 1's sets (Q6, SL3), shared by every stage screen and kept a minute after one closes, so moving between the test
// room and the dungeon never downloads or decodes them again (N5).
import { CONTENT } from '../content/client'
import type { ArtIndex, ReleaseManifest } from '@luismlorenzana/uma-data'
import { SetCache, loadSpriteSet, decodeImage, type LoadedSet } from '@luismlorenzana/uma-stage'
import { isRetiredQuestArt } from '@quest/domain/quest-art'

type SpriteFiles = Parameters<typeof loadSpriteSet>[0]

/** Only load a shared outfit set when both its descriptor and its pages are current for Quest. */
export async function loadConcordFieldSet<Image>(
  client: SpriteFiles, manifest: ReleaseManifest, art: ArtIndex, outfitId: number,
  decode: (bytes: Uint8Array, type: string) => Promise<Image>,
): Promise<LoadedSet<Image> | null> {
  const descriptor = art.sprites?.[String(outfitId)]
  const retired = (path: string) => isRetiredQuestArt(manifest.files.find(file => file.path === path)?.sha256)
  if (!descriptor || retired(descriptor)) return null
  return loadSpriteSet({
    spriteSet: async (release, index, id) => {
      const set = await client.spriteSet(release, index, id)
      return set?.outfitId === id && !set.pages.some(page => retired(page.path)) ? set : null
    },
    file: (release, path) => client.file(release, path),
  }, manifest, art, outfitId, decode)
}

/** The slice's party (SL3, D5): wave 1, uma-platform's batch 1, the Warrior first since she leads (SL4). */
export const BATCH_1 = [106801, 106701, 112901, 111501, 113401] as const

export const BATCH_SETS = new SetCache<LoadedSet<HTMLImageElement> | null>(async (id) => {
  const client = await CONTENT.release()
  const manifest = await CONTENT.manifest()
  const art = await client.art(manifest)
  return art ? loadConcordFieldSet(client, manifest, art, id, decodeImage) : null
}, () => undefined)
