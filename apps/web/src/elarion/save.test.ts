import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { loadExpedition, saveExpeditionAction } from './save'

describe('Elarion device save', () => {
  it('serializes stale commands and keeps chapter progress separate by profile', async () => {
    const profile = 'expedition-one'
    const start = await loadExpedition(profile)
    const results = await Promise.all([
      saveExpeditionAction(profile, start.revision, { kind: 'opening', id: 'reed' }),
      saveExpeditionAction(profile, start.revision, { kind: 'opening', id: 'rowan' }),
    ])
    expect(results[0]).toEqual(results[1])
    expect(results[0].revision).toBe(1)
    const line = await saveExpeditionAction(profile, 1, { kind: 'next' })
    expect(line.cursor).toBe(1)
    expect(await loadExpedition(profile)).toEqual(line)
    expect((await loadExpedition('expedition-two')).phase).toBe('openings')
  })
});
