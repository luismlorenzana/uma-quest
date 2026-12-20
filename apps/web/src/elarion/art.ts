import { parseSpriteSet } from '@luismlorenzana/uma-data'
import type { PackFile } from '@quest/domain'
import type { Presentation, SpriteArt } from '@quest/domain/elarion'
import { parseKeySet } from '../sprites/keys'

type Bounds = { x: number; y: number; w: number; h: number }
export type ArtFrame = { file: PackFile; rect?: Bounds & { width: number; height: number } }
export type ArtReader = (file: PackFile) => Promise<Uint8Array>

export async function artFrame(presentation: Presentation, binding: SpriteArt | string, pose: string, read: ArtReader): Promise<ArtFrame> {
  const asset = (id: string) => {
    const file = presentation.files?.[id]
    if (!file) throw new Error('Missing presentation asset ' + id)
    return file
  }
  if (typeof binding === 'string' || binding.kind === 'image') {
    return { file: asset(typeof binding === 'string' ? binding : binding.image) }
  }
  const raw: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await read(asset(binding.set))))
  const atlasFile = (page: number) => {
    const id = binding.pages[page]
    if (!id) throw new Error('Missing pinned atlas page')
    return asset(id)
  }
  if (binding.kind === 'traveler-keys') {
    const set = parseKeySet(raw)
    if (set.outfitId !== binding.outfit) throw new Error('Traveler outfit does not match its key set')
    const frame = (set.poses[pose] ?? set.poses.ready)!.cell
    const page = set.pages[frame.page]!
    const file = atlasFile(frame.page)
    if (page.bytes !== file.bytes || page.sha256 !== file.sha256) throw new Error('Traveler atlas does not match the pinned page')
    return { file, rect: { ...frame, width: page.width, height: page.height } }
  }
  const set = parseSpriteSet(raw, 'Elarion field set')
  if (set.outfitId !== binding.outfit) throw new Error('Traveler outfit does not match its field set')
  const action = set.actions['idle-front'] ?? set.actions.idle ?? Object.values(set.actions)[0]
  const frame = action?.frames[0]
  if (!frame) throw new Error('Missing field pose')
  const page = set.pages[frame.page]
  const file = atlasFile(frame.page)
  const pageHash = page?.path.match(/\.([a-f0-9]{8,64})\.(png|webp)$/)?.[1]
  if (!page || !pageHash || !file.sha256.startsWith(pageHash)) throw new Error('Field atlas does not match the pinned page')
  return { file, rect: { ...frame, width: page.width, height: page.height } }
}

export async function openPresentationArt<T>(
  presentation: Presentation, binding: SpriteArt | string, backup: string | undefined, pose: string, read: ArtReader,
  open: (frame: ArtFrame) => Promise<T>,
): Promise<T> {
  try {
    return await open(await artFrame(presentation, binding, pose, read))
  } catch (error) {
    if (!backup || binding === backup) throw error
    return open(await artFrame(presentation, backup, pose, read))
  }
}
