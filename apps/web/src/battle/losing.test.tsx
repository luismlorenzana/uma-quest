// docs/rpg/definition.md, "Losing, and how hard it is": losing is a scene, one picture and two lines, new ones the first few times; and
// "Come back to it later" goes to the title from a story's fight and to the hub from a road's.
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { prepare, SLOTS, STAND_INS } from '@quest/rules/battle'
import { linesOf, NOTHING_WRITTEN } from './lines'
import { LossPicture, losingLines, OWN_LOSSES, POWER_COLOURS, winnerOf } from './Losing'
import { laterFor } from './StoryBattle'

const five = STAND_INS.map((s) => s.id), slot = SLOTS.find((s) => s.rank === 'lieutenant')!
const fight = prepare({ party: five, bonds: [], encounter: `boss.${slot.id}`, seed: 1 })
let root: Root | undefined, host: HTMLElement
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.body.appendChild(document.createElement('div')) })
afterEach(async () => { await act(async () => root?.unmount()); host.remove(); vi.unstubAllGlobals() })

it('gives the named foe’s own line for each of the first three losses, each new, then the power’s own', () => {
  const lines = linesOf(fight, () => undefined, { ...NOTHING_WRITTEN, foes: new Map([[`${slot.id}/losing`, ['One.', 'Two.', 'Three.', 'Four.']]]) })
  const seen = [0, 1, 2].map((n) => losingLines(fight, lines, n))
  expect(seen.map((l) => l[0])).toEqual(['“One.”', '“Two.”', '“Three.”'])
  for (const l of seen) expect(l).toHaveLength(2)
  expect(losingLines(fight, lines, OWN_LOSSES)).toEqual([lines.ending.lostText])
  // The same loss gives the same line, however often the card's drawn.
  expect(losingLines(fight, lines, 1)).toEqual(seen[1])
})

it('draws the power’s banner over the five, in its own colours', async () => {
  const power = winnerOf(fight)!
  root = createRoot(host)
  await act(async () => root!.render(<LossPicture power={power} />))
  const svg = host.querySelector('svg.qf-loss')!
  expect(svg.getAttribute('data-power')).toBe(power)
  expect(svg.querySelector('path')!.getAttribute('fill')).toBe(POWER_COLOURS[power][0])
})

it('comes back later to the title from a story’s fight, and to the hub from a road’s', () => {
  expect(laterFor('road/party/1/toll')).toBe('home')
  expect(laterFor('road/party/3/eel')).toBe('home')
  expect(laterFor('story/first-day/battle')).toBe('')
})

it('drops the narrator’s hint after the second loss', () => {
  const lines = linesOf(fight, () => undefined, { ...NOTHING_WRITTEN, hints: ['Try the other door.'] })
  expect(lines.hint(fight, 1)).not.toBe('Try the other door.')
  expect(lines.hint(fight, 2)).toBe('Try the other door.')
})
