import { sha256Hex } from '@luismlorenzana/uma-data'
import type { PackFile } from '@quest/domain'
import { concordArtFile, concordLook, CONCORD_ART_INDEX, isRetiredQuestArt, parseConcordArt, type ConcordArt, type PortraitUse, type StandardArt } from '@quest/domain/quest-art'
import { CONTENT } from '../content/client'

let catalogue: Promise<{ index: ConcordArt; digest: string } | null> | undefined

export function approvedConcordArt() {
  return catalogue ??= CONTENT.pack(CONCORD_ART_INDEX).then(async bytes => {
    if (bytes.length > 4_000_000) throw new Error('Concord standard art index too large')
    const index = parseConcordArt(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)))
    const sha = await sha256Hex(bytes)
    return { index, digest: sha }
  }).catch(() => { catalogue = undefined; return null })
}

type Read = (path: string, file?: PackFile) => Promise<Uint8Array>
type Decode = (bytes: Uint8Array, mime: string, frame: StandardArt) => Promise<string>

export function createConcordPortraits(read: Read, decode: Decode) {
  let index: Promise<ReadonlyMap<number, ConcordArt['actors'][number]>> | undefined
  const files = new Map<string, Promise<string | null>>()
  const load = (asset: StandardArt) => {
    if (isRetiredQuestArt(asset.sha256)) return Promise.resolve(null)
    const file = concordArtFile(asset)
    let promise = files.get(file.path)
    if (!promise) {
      promise = read(file.path, file).then(bytes => decode(bytes, file.path.endsWith('.webp') ? 'image/webp' : 'image/png', asset))
        .catch(() => { files.delete(file.path); return null })
      files.set(file.path, promise)
    }
    return promise
  }
  return async (outfitId: number, use: PortraitUse, expression = 'neutral') => {
    if (!Number.isSafeInteger(outfitId) || outfitId < 1) return null
    const pending = index ??= read(CONCORD_ART_INDEX).then(bytes => {
      if (bytes.length > 4_000_000) throw new Error('Concord standard art index too large')
      const catalog = parseConcordArt(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)))
      return new Map(catalog.actors.flatMap(actor => actor.outfitIds.map(id => [id, actor] as const)))
    })
    const actor = (await pending.catch(() => {
      if (index === pending) index = undefined
      return null
    }))?.get(outfitId)
    const preferred = concordLook(actor, use, expression)
    if (!preferred) return null
    const image = await load(preferred)
    if (image) return image
    for (const alternate of [concordLook(actor, use), concordLook(actor, use, null)]) {
      if (alternate && alternate.sha256 !== preferred.sha256) {
        const fallback = await load(alternate)
        if (fallback) return fallback
      }
    }
    return null
  }
}

export const standardPortrait = createConcordPortraits((path, file) => CONTENT.pack(path, file), async (bytes, type, frame) => {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    if (image.naturalWidth !== frame.width || image.naturalHeight !== frame.height) throw new Error('Portrait dimensions differ')
    return url
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
})
