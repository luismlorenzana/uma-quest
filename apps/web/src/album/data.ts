// What the Album shows (Q52, D46): every outfit in master data with her name and title, and the art master data holds for
// her (portrait, bust, face, glass window, chibis; her character's face and dresses), all read at run time through
// /api/master, never from git; and which of them have adult keys in uma-quest's private pack (Q45).
import type { ArtIndex } from '@luismlorenzana/uma-data'
import { CONTENT } from '../content/client'
import { keyOutfitIds } from '../sprites/keys'

export interface AlbumEntry {
  outfitId: number
  characterId: number
  /** Her character's English name (master data). */
  name: string
  /** The outfit's title, e.g. her original or a seasonal dress. */
  title: string
  /** She has an adult battle set (Q44, Q46) in the key pack. */
  adult: boolean
}

export interface AlbumData { entries: AlbumEntry[]; art: ArtIndex | null }

/** One picture of hers: a label and its release path. */
export interface AlbumPicture { label: string; path: string; width: number; height: number }

let album: Promise<AlbumData> | null = null

/** The Album's rows, loaded once a session. */
export function loadAlbum(): Promise<AlbumData> {
  album ??= (async () => {
    const client = await CONTENT.release()
    const manifest = await CONTENT.manifest()
    const [outfits, characters, art, adult] = await Promise.all([
      client.set(manifest, 'outfits'), client.set(manifest, 'characters'), client.art(manifest),
      keyOutfitIds(CONTENT).catch(() => [] as number[]),
    ])
    const names = new Map(characters.map((c) => [c.id as number, c.name.en ?? c.name.global ?? c.name.ja]))
    const keyed = new Set(adult)
    const entries = outfits
      .filter((o) => art?.images['outfit-portraits']?.[String(o.id)] || keyed.has(o.id as number))
      .map((o) => ({
        outfitId: o.id as number, characterId: o.characterId as number,
        name: names.get(o.characterId as number) ?? `#${o.characterId}`,
        title: o.title.en ?? o.title.global?.replace(/^\[|\]$/g, '') ?? o.title.ja,
        adult: keyed.has(o.id as number),
      }))
      .sort((a, b) => a.name.localeCompare(b.name) || a.outfitId - b.outfitId)
    return { entries, art }
  })()
  album.catch(() => { album = null })
  return album
}

/** Every picture master data holds for an outfit and her character, in the order the Album shows them. */
export function picturesOf(art: ArtIndex | null, entry: AlbumEntry): AlbumPicture[] {
  if (!art) return []
  const o = String(entry.outfitId), c = String(entry.characterId)
  const images = art.images as Partial<Record<string, Record<string, { path: string; width: number; height: number }>>>
  const pick = (family: string, key: string, label: string): AlbumPicture[] => {
    const img = images[family]?.[key]
    return img ? [{ label, path: img.path, width: img.width, height: img.height }] : []
  }
  return [
    ...pick('outfit-portraits', o, 'Portrait'),
    ...pick('outfit-busts', o, 'Bust'),
    ...pick('outfit-faces', o, 'Face'),
    ...pick('outfit-glass', o, 'Glass window'),
    ...pick('outfit-chibis', `${o}-a`, 'Chibi A'),
    ...pick('outfit-chibis', `${o}-b`, 'Chibi B'),
    ...pick('character-faces', c, 'Character face'),
    ...(['gym', 'summer', 'winter', 'casual'] as const).flatMap((d) => pick('character-dresses', `${c}-${d}`, `${d[0]!.toUpperCase()}${d.slice(1)} dress`)),
  ]
}

/** The small picture a grid tile shows: her face crop, else her bust or portrait. */
export function tileOf(art: ArtIndex | null, outfitId: number): string | null {
  const o = String(outfitId)
  return art?.images['outfit-faces']?.[o]?.path ?? art?.images['outfit-busts']?.[o]?.path ?? art?.images['outfit-portraits']?.[o]?.path ?? null
}
