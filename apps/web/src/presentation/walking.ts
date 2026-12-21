import { parseSpriteSet } from '@luismlorenzana/uma-data'
import { decodeImage, type ActorSource } from '@luismlorenzana/uma-stage'
import { isRetiredQuestArt } from '@quest/domain/quest-art'
import type { PackFile } from '@quest/domain'

export type WalkingSource = {
  outfit: number; set: PackFile; pages: readonly (PackFile & { width?: number; height?: number })[]
}
export type WalkingRead = (file: PackFile) => Promise<Uint8Array>
const facings = ['front', 'back', 'left', 'right'] as const

/** A walking-only adapter. The stage continues to own motion, lighting, projection and depth. */
export function parseWalkingSet(value: unknown, binding: WalkingSource) {
  const sprite = parseSpriteSet(value, 'Quest walking set')
  if (sprite.outfitId !== binding.outfit || binding.pages.length !== sprite.pages.length
    || sprite.foot.x < 0 || sprite.foot.x > sprite.cell || sprite.foot.y < 0 || sprite.foot.y > sprite.cell)
    throw new Error('Walking set identity or foot anchor differs')
  for (const [i, page] of sprite.pages.entries()) {
    const pin = binding.pages[i]!
    const digest = page.path.match(/\.([a-f0-9]{16,64})\.(?:png|webp)$/)?.[1]
    if (!digest || !pin.sha256.startsWith(digest) || page.width !== pin.width || page.height !== pin.height)
      throw new Error('Walking atlas dimensions or digest differ')
  }
  for (const facing of facings) {
    const walk = sprite.actions['walk-' + facing]
    const idle = sprite.actions['idle-' + facing]
    if (!walk?.loop || !walk.frames.length || !idle?.frames.length) throw new Error('Walking set is missing a facing')
    for (const frame of [...walk.frames, ...idle.frames]) {
      const page = sprite.pages[frame.page]
      if (!page || !frame.ms || frame.ms < 0 || frame.x < 0 || frame.y < 0
        || frame.x + frame.w > page.width || frame.y + frame.h > page.height) throw new Error('Invalid walking frame')
    }
  }
  return sprite
}

export function walkingReader(read: WalkingRead, decode = decodeImage) {
  const held = new Map<string, Promise<ActorSource | null>>()
  return function load(binding: WalkingSource) {
    if ([binding.set, ...binding.pages].some(file => isRetiredQuestArt(file.sha256))) return Promise.resolve(null)
    const key = [binding.outfit, binding.set.sha256, ...binding.pages.map(page => page.sha256)].join(':')
    const saved = held.get(key)
    if (saved) return saved
    const loading = (async () => {
      const bytes = await read(binding.set)
      const set = parseWalkingSet(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)), binding)
      const pages = await Promise.all(binding.pages.map(async file => {
        const image = await decode(await read(file), file.path.endsWith('.webp') ? 'image/webp' : 'image/png')
        if (image.naturalWidth !== file.width || image.naturalHeight !== file.height) throw new Error('Walking atlas dimensions differ')
        return image
      }))
      // The field player's standing facade uses turnaround stills. Keep the authored facing for each one.
      set.actions.turnaround = { loop: false, events: {}, frames: facings.map(facing =>
        ({ ...set.actions['idle-' + facing]!.frames[0]!, view: facing })) }
      return { set, pages }
    })().catch(() => { held.delete(key); return null })
    if (held.size >= 24) held.delete(held.keys().next().value!)
    held.set(key, loading)
    return loading
  }
}
