// docs/upkeep.md, "Posts": at the Crown's table each crowned castle shows its five facilities, a picker of its own five for each, and how
// each stands. The rules decide everything; the table only shows them.
import type { World } from '@luismlorenzana/uma-engine'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { kingdom, STAND_INS, startTrip, type KingdomCommand, type KingdomState, type Trip } from '@quest/rules/battle'
import { CastlePosts } from './Realm'
import { UPKEEP_WORDS } from '../road/words-upkeep'

const five = STAND_INS.map((s) => s.id), castle: Trip = { ...startTrip('party/1', five, 1, [], 'aldenmark'), beat: 'crowned' }
const world = { read: (m: string) => (m === 'rpg' ? { trips: { 'party/1': castle } } : undefined) } as unknown as World
let root: Root | undefined, host: HTMLElement
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.body.appendChild(document.createElement('div')) })
afterEach(async () => { await act(async () => root?.unmount()); host.remove(); vi.unstubAllGlobals() })

function show(start: KingdomState) {
  let kept = start
  const order = (c: KingdomCommand) => { kept = kingdom.apply(kept, c, world).state; void draw() }
  const draw = () => act(() => { root!.render(<CastlePosts castle={castle} kept={kept} name={(id) => id} order={order} />) })
  root = createRoot(host)
  return { draw, now: () => kept, set: (k: KingdomState) => { kept = k } }
}
const item = (name: string) => [...host.querySelectorAll('li')].find((li) => li.querySelector('span')?.textContent === name)!

it('posts one of the castle’s own five at a facility, shows her day, her day of rest, and a facility gone dark', async () => {
  const k = kingdom.start(world), view = show({ ...k, have: { rations: 20, materials: 0 }, stewards: { 'party/1': five[4]! } })
  await view.draw()
  const granary = item(UPKEEP_WORDS.facility.granary).querySelector('select')!
  expect([...granary.options].map((o) => o.value)).toEqual(['', ...five.slice(0, 4)])
  await act(async () => { granary.value = five[0]!; granary.dispatchEvent(new Event('change', { bubbles: true })) })
  expect(view.now().posts).toEqual({ 'party/1': { granary: five[0] } })
  expect(item(UPKEEP_WORDS.facility.granary).textContent).toContain(UPKEEP_WORDS.on(0, 3))
  expect([...item(UPKEEP_WORDS.facility.smithy).querySelector('select')!.options].map((o) => o.value)).toEqual(['', ...five.slice(1, 4)])
  let s = view.now()
  for (let d = 2; d < 5; d++) s = kingdom.hear!(s, { type: 'life/day', day: d } as never, world)
  view.set(s); await view.draw()
  expect(item(UPKEEP_WORDS.facility.granary).textContent).toContain(UPKEEP_WORDS.restingDay)
  s = kingdom.apply(s, { type: 'stores/post', castle: 'party/1', facility: 'smithy', her: five[1]! }, world).state
  s = kingdom.hear!(s, { type: 'life/day', day: 5 } as never, world)
  view.set(s); await view.draw()
  expect(item(UPKEEP_WORDS.facility.granary).dataset.status).toBe('on')
  expect(item(UPKEEP_WORDS.facility.smithy).dataset.status).toBe('dark')
  expect(item(UPKEEP_WORDS.facility.smithy).textContent).toContain(UPKEEP_WORDS.dark('Materials'))
})
