// docs/foes.md, "Allies": before an Act IV fight the player picks up to two who'd come; going without them is the default.
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('@luismlorenzana/uma-engine/react', () => { const game = { library: { find: async () => undefined } }; return { useGame: () => game } })
const { CallAllies } = await import('./StoryBattle')

let root: Root | undefined, host: HTMLElement
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.body.appendChild(document.createElement('div')) })
afterEach(async () => { await act(async () => root?.unmount()); host.remove(); vi.unstubAllGlobals() })

it('picks two at most, and goes without them unless you pick', async () => {
  const slots = ['arclight.outer.lieutenant-1', 'arclight.outer.lieutenant-2', 'nacre.outer.herald-1'], went: string[][] = []
  root = createRoot(host)
  await act(async () => { root!.render(<CallAllies slots={slots} onGo={(a) => went.push(a)} />) })
  const main = () => host.querySelector<HTMLButtonElement>('[data-main]')!
  expect(main().textContent).toBe('Go without them')
  await act(async () => main().click())
  expect(went).toEqual([[]])
  const ally = (slot: string) => host.querySelector<HTMLButtonElement>(`[data-ally="${slot}"]`)!
  await act(async () => ally(slots[0]!).click())
  await act(async () => ally(slots[2]!).click())
  expect(ally(slots[1]!).disabled).toBe(true)
  expect(ally(slots[2]!).textContent).toBe('A Herald you freed')
  await act(async () => main().click())
  expect(went[1]).toEqual([slots[0], slots[2]])
})
