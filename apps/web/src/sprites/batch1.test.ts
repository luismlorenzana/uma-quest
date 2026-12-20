import type { ArtIndex, ReleaseManifest, SpriteSet } from '@luismlorenzana/uma-data'
import { describe, expect, it, vi } from 'vitest'
import { loadConcordFieldSet } from './batch1'

const retired = '3dc5526a4630da7e7b6fc2a1b872e981640583066970274155bdc3772f9c0c63'
const current = 'a'.repeat(64)
const outfitId = 89001
const descriptor = 'invented-set.json'
const page = 'invented-page.webp'
const bytes = new Uint8Array([1, 2, 3])
const release = (descriptorHash: string, pageHash: string) => ({
  files: [{ path: descriptor, sha256: descriptorHash, bytes: 2 }, { path: page, sha256: pageHash, bytes: 3 }],
}) as ReleaseManifest
const index: ArtIndex = { atlases: {}, images: {}, sprites: { [outfitId]: descriptor } }

function source(id = outfitId) {
  return {
    spriteSet: vi.fn(async () => ({ outfitId: id, pages: [{ path: page, width: 32, height: 32 }] }) as SpriteSet),
    file: vi.fn(async () => bytes),
  }
}

describe('Concord shared field and combat sprite source', () => {
  it('leaves the stage on its stand-in without requesting a retired descriptor', async () => {
    const client = source()
    const decode = vi.fn()
    expect(await loadConcordFieldSet(client, release(retired, current), index, outfitId, decode)).toBeNull()
    expect(client.spriteSet).not.toHaveBeenCalled()
    expect(client.file).not.toHaveBeenCalled()
    expect(decode).not.toHaveBeenCalled()
  })

  it('refuses a repinned old page or a mismatched outfit and loads a current exact replacement', async () => {
    const client = source()
    const decode = vi.fn(async () => 'invented image')
    expect(await loadConcordFieldSet(client, release(current, retired), index, outfitId, decode)).toBeNull()
    expect(client.file).not.toHaveBeenCalled()
    const mismatch = source(89002)
    expect(await loadConcordFieldSet(mismatch, release(current, current), index, outfitId, decode)).toBeNull()
    expect(mismatch.file).not.toHaveBeenCalled()
    expect(await loadConcordFieldSet(client, release(current, current), index, outfitId, decode))
      .toMatchObject({ pages: ['invented image'], bytes: { [page]: 3 } })
    expect(decode).toHaveBeenCalledOnce()
    expect(decode).toHaveBeenCalledWith(bytes, 'image/webp')
  })
})
