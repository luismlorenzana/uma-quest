import { afterEach, expect, it, vi } from 'vitest'
import type { LifeState } from '@luismlorenzana/uma-life'
import { streetPortrait } from './portrait'

const day = { day: 31 } as LifeState
const portrait = { key: 'test', source: 'stand-in', url: 'full', width: 300, height: 400,
  small: { url: 'small', width: 30, height: 40 } } as const

afterEach(() => vi.unstubAllGlobals())

it('requests the season of the person in the street and decodes a cached signed picture', async () => {
  const resolve = vi.fn(() => ({ ...portrait, signed: true }))
  const picture = vi.fn(async (path: string) => 'blob:' + path)
  const decode = vi.fn().mockRejectedValueOnce(new Error('cold')).mockResolvedValueOnce(undefined)
  vi.stubGlobal('Image', class { decode = decode })
  const face = await streetPortrait({ art: { resolve }, files: { picture } }, day, 'visitor')
  expect(resolve).toHaveBeenCalledWith({ kind: 'portrait', subject: 'visitor', look: 'summer' })
  expect(picture.mock.calls).toEqual([['small'], ['full']])
  expect(face?.src).toBe('blob:full')
})

it('keeps offline markers local and leaves a plain marker when coverage is missing', async () => {
  const picture = vi.fn()
  const decode = vi.fn().mockResolvedValueOnce(undefined)
  vi.stubGlobal('Image', class { decode = decode })
  const face = await streetPortrait({ art: { resolve: () => portrait }, files: { picture } }, day, 'visitor')
  expect(face?.src).toBe('small')
  expect(picture).not.toHaveBeenCalled()
  const missing = { art: { resolve: () => ({ ...portrait, hold: true as const }) }, files: { picture } }
  expect(await streetPortrait(missing, day, 'visitor')).toBeNull()
  expect(decode).toHaveBeenCalledTimes(1)
})
