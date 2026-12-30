// docs/siege.md, "The power at the walls": the siege screen shows the castle's power, her leader's post, her hook's one line, what it
// does at each post, and the answer's button where it has one. The rules decide everything; the screen only shows them.
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { roundOf, siegeStep, STAND_INS, startSiege, type Power, type Siege, type SiegeCommand } from '@quest/rules/battle'
import { SiegeScreen } from './Siege'
import { SIEGE_WORDS } from './words-siege'

const five = STAND_INS.map((s) => s.id)
let root: Root | undefined, host: HTMLElement
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.body.appendChild(document.createElement('div')) })
afterEach(async () => { await act(async () => root?.unmount()); host.remove(); vi.unstubAllGlobals() })

/** The siege on the screen, moved on by its own buttons. */
function show(start: Siege) {
  let siege = start
  const draw = () => act(() => { root!.render(<SiegeScreen siege={siege} name={(id) => id} onSiege={(c: SiegeCommand) => { siege = siegeStep(siege, c); void draw() }} onStone={() => {}} onLetGo={() => {}} onHome={() => {}} />) })
  root = createRoot(host)
  return { draw, now: () => siege }
}
/** A siege of hers on the first round her hook's up with what's wanted. */
function first(power: Power, want: (s: Siege) => boolean): Siege {
  for (let seed = 1; seed < 200; seed++) {
    let s = startSiege(five, seed, [], { power, lunch: true })
    for (let n = 0; n < 6 && !s.over; n++) { if (want(s)) return s; s = siegeStep(s, { do: 'hold' }) }
  }
  throw new Error('none')
}
const button = (text: string) => [...host.querySelectorAll('button')].find((b) => b.textContent === text)

it('shows her leader’s post and her hook’s line, and the offer’s Sign gives the Crown more Focus', async () => {
  const s = first('covenant', (x) => roundOf(x)!.hook === 'offer'), view = show(s)
  await view.draw()
  expect(host.querySelector('.qs-hook')!.textContent).toContain(SIEGE_WORDS.hook.offer)
  expect([...host.querySelectorAll('.qs-mark')].map((m) => m.textContent).join()).toContain(SIEGE_WORDS.marks.leader)
  await act(async () => button(SIEGE_WORDS.sign)!.click())
  expect(view.now().walls!.signed).toBe(true)
  expect(button(SIEGE_WORDS.sign)).toBeUndefined()
})

it('keeps hide and seek’s wave hidden until a point of Focus at her leader’s post finds her', async () => {
  const s = first('umbral', (x) => roundOf(x)!.hidden), view = show(s)
  await view.draw()
  expect(host.textContent).toContain('? coming')
  const leader = roundOf(s)!.leader!
  await act(async () => (host.querySelector(`[aria-label="More Focus at ${SIEGE_WORDS.posts[leader]}"]`) as HTMLButtonElement).click())
  expect(host.textContent).not.toContain('? coming')
})

it('won’t give Focus at the dared post, and marks the copy holding the wrong arm', async () => {
  const dare = first('horde', (x) => roundOf(x)!.hook === 'dare'), view = show(dare)
  await view.draw()
  const dared = roundOf(dare)!.dared!
  expect((host.querySelector(`[aria-label="More Focus at ${SIEGE_WORDS.posts[dared]}"]`) as HTMLButtonElement).disabled).toBe(true)
  await act(async () => root!.unmount())
  const faces = first('tails', (x) => !!roundOf(x)!.faces), again = show(faces)
  await again.draw()
  expect(host.textContent).toContain(SIEGE_WORDS.marks.copy)
})

it('makes each woman’s wall move once, asking for the post where it needs one', async () => {
  const view = show(startSiege(five, 5, []))
  await view.draw()
  await act(async () => button(SIEGE_WORDS.moves.sally)!.click())
  expect(view.now().moved).toHaveLength(1)
  expect(button(SIEGE_WORDS.moves.sally)).toBeUndefined()
  await act(async () => button(SIEGE_WORDS.moves.ram)!.click())
  expect(host.textContent).toContain(SIEGE_WORDS.aim(SIEGE_WORDS.moves.ram))
  await act(async () => (host.querySelector('[aria-label^="The gate:"]') as HTMLButtonElement).click())
  expect(view.now().now).toHaveLength(2)
  expect(view.now().now![1]).toMatchObject({ post: 'gate' })
})
