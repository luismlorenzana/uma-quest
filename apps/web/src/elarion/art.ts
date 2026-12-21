import { parseSpriteSet } from '@luismlorenzana/uma-data'
import type { PackFile } from '@quest/domain'
import { isRetiredQuestArt } from '@quest/domain/quest-art'
import type { Presentation, SpriteArt, Weapon } from '@quest/domain/elarion'
import { keyExpression } from '../fight/keyMotion'
import { keyWeaponKind, parseKeySet, parseKeyWeapons, type KeyPage, type KeyPoint, type KeyRect } from '../sprites/keys'

type Bounds = { x: number; y: number; w: number; h: number }
type AtlasRect = Bounds & { width: number; height: number }
type ArtLayer = { file: PackFile; rect: AtlasRect; at: KeyPoint; turn?: { angle: number; grip: KeyPoint } }
export type ArtFrame = { file: PackFile & { width?: number; height?: number }; rect?: AtlasRect; layers?: readonly ArtLayer[] }
export type ArtReader = (file: PackFile) => Promise<Uint8Array>

export async function artFrame(presentation: Presentation, binding: SpriteArt | string, pose: string, read: ArtReader, armedWith?: Weapon): Promise<ArtFrame> {
  const asset = (id: string) => {
    const file = presentation.files?.[id]
    if (!file) throw new Error('Missing presentation asset ' + id)
    if (isRetiredQuestArt(file.sha256)) throw new Error('Retired Elarion presentation asset ' + id)
    return file
  }
  if (typeof binding === 'string' || binding.kind === 'image') {
    return { file: asset(typeof binding === 'string' ? binding : binding.image) }
  }
  const readSet = async (id: string): Promise<unknown> =>
    JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await read(asset(id))))
  const raw = await readSet(binding.set)
  const atlasFile = (page: number, pages = binding.pages) => {
    const id = pages[page]
    if (!id) throw new Error('Missing pinned atlas page')
    return asset(id)
  }
  if (binding.kind === 'traveler-keys') {
    const set = parseKeySet(raw)
    if (set.outfitId !== binding.outfit) throw new Error('Traveler outfit does not match its key set')
    const action = Object.hasOwn(set.poses, pose) ? pose : 'ready'
    const key = set.poses[action]!
    const layer = (cell: KeyRect, at: KeyPoint, pages: KeyPage[], pins: readonly string[]): ArtLayer => {
      const page = pages[cell.page]
      const file = atlasFile(cell.page, pins)
      if (!page || page.bytes !== file.bytes || page.sha256 !== file.sha256) {
        throw new Error('Traveler atlas does not match the pinned page')
      }
      return { file, rect: { ...cell, width: page.width, height: page.height }, at }
    }
    const body = layer(key.cell, { x: 0, y: 0 }, set.pages, binding.pages)
    const layers = [body]
    const expression = key.locked ? keyExpression(action, set.archetype) : 'default'
    const face = key.faces?.cells[expression]
    if (face && key.faces) layers.push(layer(face, key.faces.at, set.pages, binding.pages))
    const weaponKind = keyWeaponKind(set.weapon)
    const matchesWeapon = !armedWith || (armedWith === 'blade' && (weaponKind === 'greatsword' || weaponKind === 'katana'))
      || (armedWith === 'rite' && weaponKind === 'tome')
    if (matchesWeapon && binding.weapons && key.weapon && key.weapon.state !== 'hidden') {
      const { grip, angle } = key.weapon
      const weapons = parseKeyWeapons(await readSet(binding.weapons.set))
      const weapon = Object.hasOwn(weapons.weapons, set.weapon) ? weapons.weapons[set.weapon] : undefined
      if (!weapon || ![grip?.x, grip?.y, angle].every(Number.isFinite)) throw new Error('Missing pinned weapon for the traveler pose')
      const held = { ...layer(weapon.cell, grip, weapons.pages, binding.weapons.pages), turn: { angle, grip: weapon.grip } }
      if (key.hold === 'behind') layers.unshift(held)
      else {
        layers.push(held)
        if (key.weapon.state === 'shown' && key.hand) layers.push(layer(key.hand.cell, key.hand.at, set.pages, binding.pages))
      }
    }
    return { file: body.file, rect: body.rect, ...(layers.length > 1 && { layers }) }
  }
  const set = parseSpriteSet(raw, 'Elarion field set')
  if (set.outfitId !== binding.outfit) throw new Error('Traveler outfit does not match its field set')
  const action = Object.hasOwn(set.actions, pose) ? set.actions[pose] : set.actions['idle-front'] ?? set.actions.idle ?? Object.values(set.actions)[0]
  const frame = action?.frames[0]
  if (!frame) throw new Error('Missing field pose')
  const page = set.pages[frame.page]
  const file = atlasFile(frame.page)
  const pageHash = page?.path.match(/\.([a-f0-9]{8,64})\.(png|webp)$/)?.[1]
  if (!page || !pageHash || !file.sha256.startsWith(pageHash)) throw new Error('Field atlas does not match the pinned page')
  return { file, rect: { ...frame, width: page.width, height: page.height } }
}

/** Compose the same anchored layers as the tactical traveler renderer, in artwork pixel coordinates. */
export async function renderArtLayers(layers: readonly ArtLayer[], read: ArtReader): Promise<Blob> {
  const corners = layers.flatMap(({ rect, at, turn }) => [
    { x: 0, y: 0 }, { x: rect.w, y: 0 }, { x: 0, y: rect.h }, { x: rect.w, y: rect.h },
  ].map(({ x, y }) => {
    if (!turn) return { x: at.x + x, y: at.y + y }
    const dx = x - turn.grip.x, dy = y - turn.grip.y
    const cos = Math.cos(turn.angle), sin = Math.sin(turn.angle)
    return { x: at.x + cos * dx - sin * dy, y: at.y + sin * dx + cos * dy }
  }))
  const left = Math.floor(Math.min(...corners.map(point => point.x)))
  const top = Math.floor(Math.min(...corners.map(point => point.y)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(Math.max(...corners.map(point => point.x))) - left
  canvas.height = Math.ceil(Math.max(...corners.map(point => point.y))) - top
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Elarion battle art needs a canvas')
  const atlases = new Map<string, ImageBitmap>()
  try {
    for (const { file, rect, at, turn } of layers) {
      let image = atlases.get(file.path)
      if (!image) {
        const bytes = await read(file)
        image = await createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>]))
        atlases.set(file.path, image)
      }
      if (image.width !== rect.width || image.height !== rect.height) throw new Error('Elarion atlas dimensions do not match the pinned set')
      context.save()
      context.translate(at.x - left, at.y - top)
      if (turn) {
        context.rotate(turn.angle)
        context.translate(-turn.grip.x, -turn.grip.y)
      }
      context.drawImage(image, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h)
      context.restore()
    }
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob =>
      blob ? resolve(blob) : reject(new Error('Could not compose Elarion battle art'))))
  } finally {
    for (const atlas of atlases.values()) atlas.close()
  }
}

export async function openPresentationArt<T>(
  presentation: Presentation, binding: SpriteArt | string, backup: string | readonly string[] | undefined, pose: string, read: ArtReader,
  open: (frame: ArtFrame) => Promise<T>, armedWith?: Weapon,
): Promise<T> {
  try {
    return await open(await artFrame(presentation, binding, pose, read, armedWith))
  } catch (error) {
    for (const candidate of typeof backup === 'string' ? [backup] : backup ?? []) {
      if (candidate === binding) continue
      try { return await open(await artFrame(presentation, candidate, pose, read)) } catch { /* Try the next pinned frame. */ }
    }
    throw error
  }
}
