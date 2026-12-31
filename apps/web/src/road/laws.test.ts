// docs/realm.md, "A castle's Law", "The words": a pack law names the kind it does in `does`; for each kind dealt, the castle offers the
// first pack law that does it, and where the pack has none, the game's own words stand in.
import { describe, expect, it } from 'vitest'
import { lawsFor, lawText, OWN_LAWS, type Law } from './laws'

describe('the Laws a castle offers', () => {
  const pack: Law[] = [
    { id: 'law/1', text: 'One.', does: 'market' },
    { id: 'law/2', text: 'Two.' },
    { id: 'law/3', text: 'Three.', does: 'market' },
    { id: 'law/4', text: 'Four.', does: 'tolls' },
    { id: 'law/5', text: 'Five.', does: 'tolls' },
  ]
  it('takes the first pack law that does each kind dealt, in the pack’s order', () => {
    expect(lawsFor(pack, ['market', 'tolls']).map((l) => l.id)).toEqual(['law/1', 'law/4'])
    expect(lawsFor(pack, ['tolls', 'market']).map((l) => l.id)).toEqual(['law/4', 'law/1'])
  })
  it('has the game’s own words for a kind the pack has nothing for, and never a law that names no kind', () => {
    expect(lawsFor(pack, ['schooling', 'levy'])).toEqual([OWN_LAWS.find((l) => l.does === 'schooling'), OWN_LAWS.find((l) => l.does === 'levy')])
    expect(lawsFor(pack, ['lunch', 'watch', 'schooling', 'levy', 'market', 'tolls']).some((l) => l.id === 'law/2')).toBe(false)
  })
  it('reads a Law’s words again by its id, pack or own', () => {
    expect(lawText(pack, 'law/2')).toBe('Two.')
    expect(lawText(pack, 'law/own-1')).toBe('Tolls are illegal.')
    expect(lawText(pack, null)).toBeUndefined()
  })
})
