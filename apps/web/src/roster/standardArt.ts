import type { PackFile } from '@quest/domain'
import { concordArtFile, concordLook, CONCORD_ART_INDEX, parseConcordArt, type ConcordArt, type PortraitUse } from '@quest/domain/quest-art'
import { CONTENT } from '../content/client'

type Read = (path: string, file?: PackFile) => Promise<Uint8Array>
type Decode = (bytes: Uint8Array, mime: string) => Promise<string>

export function createConcordPortraits(read: Read, decode: Decode) {
  let index: Promise<ReadonlyMap<number, ConcordArt['actors'][number]>> | undefined
  const files = new Map<string, Promise<string | null>>()
  return async (outfitId: number, use: PortraitUse, expression = 'neutral') => {
    if (!Number.isSafeInteger(outfitId) || outfitId < 1) return null
    index ??= read(CONCORD_ART_INDEX).then(bytes => {
      if (bytes.length > 4_000_000) throw new Error('Concord standard art index too large')
      const catalog = parseConcordArt(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)))
      return new Map(catalog.actors.flatMap(actor => actor.outfitIds.map(id => [id, actor] as const)))
    }).catch(() => new Map())
    const asset = concordLook((await index).get(outfitId), use, expression)
    if (!asset) return null
    const file = concordArtFile(asset)
    let promise = files.get(file.path)
    if (!promise) {
      promise = read(file.path, file).then(bytes => decode(bytes, file.path.endsWith('.webp') ? 'image/webp' : 'image/png'))
        .catch(() => { files.delete(file.path); return null })
      files.set(file.path, promise)
    }
    return promise
  }
}

export const standardPortrait = createConcordPortraits((path, file) => CONTENT.pack(path, file), async (bytes, type) => {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return url
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
})
