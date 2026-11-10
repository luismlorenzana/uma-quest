import type { ArtIndex } from '@luismlorenzana/uma-data'
import { describe, expect, it } from 'vitest'
import { picturesOf, tileOf, type AlbumEntry } from './data'

const img = (path: string) => ({ path, width: 10, height: 10 })
const art = {
  atlases: {},
  images: {
    'outfit-portraits': { 900101: img('art/p.webp') },
    'outfit-faces': { 900101: img('art/f.webp') },
    'outfit-chibis': { '900101-a': img('art/a.webp'), '900101-b': img('art/b.webp') },
    'character-dresses': { '9001-summer': img('art/s.webp') },
    'character-faces': { 9001: img('art/cf.webp') },
  },
} as unknown as ArtIndex
const entry: AlbumEntry = { outfitId: 900101, characterId: 9001, name: 'Synthetic', title: 'Test', adult: false }

describe('the Album (Q52)', () => {
  it('lists every picture master data has for her, in order, and skips what it lacks', () => {
    expect(picturesOf(art, entry).map((p) => p.label)).toEqual(['Portrait', 'Face', 'Chibi A', 'Chibi B', 'Character face', 'Summer dress'])
    expect(picturesOf(null, entry)).toEqual([])
  })

  it('tiles her face crop, else her portrait', () => {
    expect(tileOf(art, 900101)).toBe('art/f.webp')
    expect(tileOf(art, 900201)).toBeNull()
  })
})
