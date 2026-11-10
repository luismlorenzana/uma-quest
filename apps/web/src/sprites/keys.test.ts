import { beforeEach, describe, expect, it } from 'vitest'
import { keyWeaponKind, KEY_POSES, loadKeySet, parseKeySet, resetKeyCache, type KeySet } from './keys'

/** A synthetic set: no art, the pack's shape only. */
function synthetic(outfitId = 900001): KeySet {
  const pose = { cell: { page: 0, x: 4, y: 4, w: 100, h: 140 }, foot: { x: 50, y: 136 }, hit: null, cast: null, locked: false, hold: 'before' as const, weapon: { state: 'hidden' as const } }
  return {
    schema: 1, outfitId, revision: 'set-r1', archetype: 'cheery', weapon: 'greatsword', texelScale: 0.3258, figure: 420,
    pages: [{ path: `traveler-keys/pages/${outfitId}-0.0123456789abcdef.webp`, width: 256, height: 256, bytes: 3, sha256: 'x' }],
    poses: Object.fromEntries(KEY_POSES.map((p) => [p, pose])),
  }
}

describe('adult key sets (Q45)', () => {
  beforeEach(() => resetKeyCache())

  it('parse a whole set and refuse one missing a pose or off its page', () => {
    expect(parseKeySet(synthetic()).outfitId).toBe(900001)
    const missing = synthetic()
    delete (missing.poses as Record<string, unknown>).guard
    expect(() => parseKeySet(missing)).toThrow(/guard/)
    const off = synthetic()
    off.poses.ready = { ...off.poses.ready!, cell: { page: 0, x: 200, y: 0, w: 100, h: 10 } }
    expect(() => parseKeySet(off)).toThrow(/off its page/)
  })

  it('draw each held kind with the review weapon that fits it', () => {
    expect(keyWeaponKind('greatsword')).toBe('greatsword')
    expect(keyWeaponKind('axe')).toBe('greatsword')
    expect(keyWeaponKind('katana')).toBe('katana')
    expect(keyWeaponKind('tome-fire')).toBe('tome')
    expect(keyWeaponKind('lance')).toBeNull()
  })

  it('load an outfit from the index, checking each file by its entry, and none for an absent one', async () => {
    const set = synthetic()
    const enc = (v: unknown) => new TextEncoder().encode(JSON.stringify(v))
    const files: Record<string, Uint8Array> = {
      'traveler-keys/index.json': enc({ schema: 1, builtAt: '', sets: { 900001: { path: 'traveler-keys/sets/900001.0123456789abcdef.json', bytes: 1, sha256: 'a' } }, weapons: null }),
      'traveler-keys/sets/900001.0123456789abcdef.json': enc(set),
      [set.pages[0]!.path]: new Uint8Array([1, 2, 3]),
    }
    const asked: { path: string; checked: boolean }[] = []
    const pack = async (path: string, file?: { path: string }) => { asked.push({ path, checked: !!file }); return files[path]! }
    const loaded = await loadKeySet({ pack }, 900001, async (b) => b.length)
    expect(loaded?.set.outfitId).toBe(900001)
    expect(loaded?.pages).toEqual([3])
    expect(asked.filter((a) => a.path !== 'traveler-keys/index.json').every((a) => a.checked)).toBe(true)
    expect(await loadKeySet({ pack }, 900002, async (b) => b.length)).toBeNull()
  })
})
