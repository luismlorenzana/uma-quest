// docs/life.md, "The sixth day and the fairs" and "Vow, on Quest's own pace": the rest day's tourney is ridden with one of the women Life
// offers where you are, as Life's own outing. It gives no tier, starts no battle, keeps no score, and comes once a rest day.
import type { World } from '@luismlorenzana/uma-engine'
import { calendarOf, dateOf, life, MAPS, STRANGER, TUNINGS, viewOf, whoIsAt, type Bond, type Cast, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ride, ridersOf, TOURNEY } from './ride'
import { Tourney } from './Tourney'
import './vow'

const world: World = { game: 'quest', player: { name: 'Rook' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined, bond: (her) => viewOf(her, STRANGER) }
const areas = MAPS.quest.areas.map((a) => a.id), home = areas[0]!
const cast: Cast = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [`rider-${i + 1}`, { party: Math.floor(i / 5), area: areas[i % areas.length] }]))
const met: Bond = { ...STRANGER, tier: 'met', steps: 1, bar: 40 }
const go = (state: LifeState, command: LifeCommand) => life.apply(state, command, world).state

/** A rest-day morning where someone you know is at home and someone else is in another town. */
function restDay(): LifeState {
  const start = { ...life.start(world), cast, bonds: Object.fromEntries(Object.keys(cast).map((id) => [id, met])) }
  for (let day = 1; day < 120; day++) {
    if (dateOf('quest', day).weekday !== calendarOf('quest').rest) continue
    const state = { ...start, day }
    if (whoIsAt(state, 'quest', home).some((w) => w.met) && areas.slice(1).some((t) => whoIsAt(state, 'quest', t).some((w) => w.met))) return state
  }
  throw new Error('no rest day with riders at home and away')
}

let root: Root | undefined, host: HTMLElement
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.body.appendChild(document.createElement('div')) })
afterEach(async () => { await act(async () => root?.unmount()); host.remove(); vi.unstubAllGlobals() })

/** The tourney on the screen, sending to Life as the Week does. Every command it sends is kept. */
function show(start: LifeState) {
  let state = start, key = 0
  const sent: LifeCommand[] = []
  const send = (command: LifeCommand) => {
    sent.push(command)
    try { state = go(state, command); void draw(); return { ok: true as const } } catch (e) { return { ok: false as const, reason: (e as Error).message } }
  }
  const draw = (again = false) => act(() => { if (again) key++; root!.render(<Tourney key={key} life={state} send={send} name={(id) => id} />) })
  root = createRoot(host)
  return { draw, sent, now: () => state, set: (next: LifeState) => { state = next } }
}
const riders = () => [...host.querySelectorAll<HTMLButtonElement>('[data-rider]')].map((b) => b.dataset.rider!)
const status = () => host.querySelector('[role="status"]')!.textContent

describe('the rest day’s tourney', () => {
  it('is ridden on a rest-day morning with a woman at home, as an outing: no tier, no battle, no score, and once a rest day', async () => {
    const day = restDay(), view = show(day)
    await view.draw()
    const here = whoIsAt(day, 'quest', home).filter((w) => w.met).map((w) => w.heroine)
    expect(riders()).toEqual(here)
    const her = here[0]!
    await act(async () => host.querySelector<HTMLButtonElement>(`[data-rider="${her}"]`)!.click())
    const after = view.now()
    expect(view.sent).toEqual([ride(her)])
    expect(after.visitsLeft).toBe(day.visitsLeft - TUNINGS.quest.visits)
    expect(after.bonds[her]).toMatchObject({ tier: 'met', bar: 50 })
    expect(after.heard[TOURNEY]).toBe(day.day)
    // The five marks, low to high, are the ride: a miss starts again, and nothing goes to Life either way.
    const mark = (n: number) => act(async () => host.querySelector<HTMLButtonElement>(`[data-mark="${n}"]`)!.click())
    await mark(2)
    expect(status()).toBe('Try again')
    for (const n of [1, 2, 3, 4, 5]) await mark(n)
    expect(status()).toBe(`Won, with ${her}`)
    expect(view.sent).toHaveLength(1)
    expect(view.now()).toBe(after)
    // Reopened, or in the afternoon with two fresh visits, it's done for today.
    await view.draw(true)
    expect(riders()).toEqual([])
    expect(host.querySelector('[data-ridden]')).not.toBeNull()
    const afternoon = go(after, { type: 'life/turn' })
    expect(afternoon.visitsLeft).toBe(TUNINGS.quest.visits)
    expect(ridersOf(afternoon)).toEqual([])
    view.set(afternoon)
    await view.draw(true)
    expect(host.querySelector('[data-ridden]')).not.toBeNull()
  })

  it('after setting out offers only the women in your town, and lists nobody elsewhere', async () => {
    const day = restDay(), town = areas.slice(1).find((t) => whoIsAt(day, 'quest', t).some((w) => w.met))!
    const out = go(day, { type: 'life/go', to: town }), view = show(out)
    await view.draw()
    const there = whoIsAt(out, 'quest', town).filter((w) => w.met).map((w) => w.heroine)
    expect(riders()).toEqual(there)
    for (const w of whoIsAt(out, 'quest', home)) expect(riders()).not.toContain(w.heroine)
    await act(async () => host.querySelector<HTMLButtonElement>(`[data-rider="${there[0]}"]`)!.click())
    expect(view.now().heard[TOURNEY]).toBe(out.day)
    expect(view.now().at).toBe(town)
  })

  it('says the ride takes a whole part once a visit of it is spent, and isn’t on a day that isn’t a rest day', async () => {
    const day = restDay(), here = whoIsAt(day, 'quest', home).filter((w) => w.met).map((w) => w.heroine)
    const talked = here.length > 1 ? go(day, { type: 'life/visit', with: [here[1]!], as: 'talk' }) : { ...day, visitsLeft: 1 }
    const view = show(talked)
    await view.draw()
    expect(riders()).toEqual([])
    expect(status()).toContain('whole morning')
    expect(ridersOf({ ...day, day: day.day + 1 })).toEqual([])
  })
})
