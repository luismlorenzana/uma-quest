import { describe, expect, test, vi } from 'vitest'
import { encounterOf, prepare, sheetOf } from '@quest/domain/battle'
import extension from './next'
import { createSounds, SOUND_ON } from './sound'

describe('what /next finds here', () => {
  test('every fight a story can name is one of ours, and can be tried again', () => {
    for (const encounter of Object.values(extension.battle.fights)) for (const id of [encounter, `${encounter}.again`]) expect(encounterOf({ encounter: id }).allows).toContain('attack')
  })
  test('a story can send anybody in: an id nobody has written a sheet for still fights', () => {
    for (const heroine of ['anyone', 'soul-00000000-0000-4000-8000-000000000001', '100101']) {
      const s = prepare({ party: [heroine], bonds: [], encounter: extension.battle.fights.opening, seed: 1 })
      expect(s.heroines[0]).toMatchObject({ id: heroine, way: sheetOf(heroine).way })
      expect(s.foes[0]!.weak).toHaveLength(1)
    }
  })
})
test('with the sound off, nothing makes any', () => {
  const made = vi.fn()
  vi.stubGlobal('AudioContext', made)
  const s = createSounds()
  s.music('music/fight'); s.play('effect/break'); s.layers(3); s.hush(200); s.mute(false); s.close()
  expect(SOUND_ON).toBe(false)
  expect(made).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
})
