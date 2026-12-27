// A story's fight, in the real shell: lost, left halfway, won, and the scene goes on. There's no canvas here, so it's the flat stage,
// which takes no time. It runs as a browser would, with no `act`: that would chase a screen that's still loading for ever.
import 'fake-indexeddb/auto'
import type { Scene } from '@luismlorenzana/uma-engine'
import { GameShell } from '@luismlorenzana/uma-kit/game'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FIREBASE } from '../firebase'
import { openingPack, openingPieces } from '../opening'
import { EXTENSIONS, GAME, WORDS } from '../settings'
import { win } from './testing'

let root: Root | undefined
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false)
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal('fetch', async () => { throw new TypeError('offline') })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  Object.defineProperty(HTMLImageElement.prototype, 'decode', { value: async () => {}, configurable: true })
})
afterEach(async () => { root?.unmount(); await settle(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

const all = <T extends Element>(css: string) => [...document.querySelectorAll<T>(css)]
const settle = (ms = 0) => new Promise<void>((done) => { setTimeout(done, ms) })
async function wait<T>(what: string, look: () => T | undefined | null | false): Promise<T> {
  for (let i = 0; i < 300; i++) { const found = look(); if (found) return found; await settle(10) }
  throw new Error(`${what} never came. On screen: ${document.body.textContent?.slice(0, 400)}`)
}
const button = (label: RegExp) => all<HTMLButtonElement>('button').find((b) => !b.disabled && label.test(b.getAttribute('aria-label') ?? b.textContent ?? ''))
const press = async (label: RegExp) => { const b = await wait(String(label), () => button(label)); b.click(); await settle(5) }

/** On through the scene, with its first answer to whatever it asks, until something's there. */
async function readOn<T>(what: string, there: () => T | undefined | null | false) {
  for (let i = 0; i < 60 && !there(); i++) { (document.querySelector<HTMLButtonElement>('.ue-choices button') ?? button(/^(Next|Show the whole)/))?.click(); await settle(30) }
  return wait(what, there)
}

it('is in the invented opening once, after the choice, with her name still to come', () => {
  const pieces = openingPieces()
  const chapters = pieces.filter(p => p.id.endsWith('/opening-1'))
  expect(chapters).toHaveLength(15)
  for (const part of chapters) {
    const rest = pieces.find(p => p.id === part.id.replace(/1$/, '2'))!
    const steps = [part, rest].flatMap(p => (p.data as Scene).steps.map(step => Object.keys(step)[0]))
    expect(steps).toContain('choice')
    expect(steps.indexOf('choice')).toBeLessThan(steps.indexOf('battle'))
    expect(steps.slice(steps.indexOf('battle'))).toEqual(['battle', 'say', 'when', 'earn'])
  }
})

it('opens in its scene, is lost and tried again, waits while the game’s closed, and is won once', async () => {
  const sample = await openingPack()
  const open = async () => {
    root?.unmount()
    document.body.innerHTML = '<div id="root"></div>'
    root = createRoot(document.getElementById('root')!)
    root!.render(<MemoryRouter><Routes><Route path="/*" element={<GameShell game={GAME} opening="story/first-day/scene" words={WORDS} extensions={EXTENSIONS} firebase={FIREBASE} sample={sample} />} /></Routes></MemoryRouter>); await settle(5)
    await settle(20)
  }
  const plate = () => document.querySelector('.qf-plate b')?.textContent, turn = () => document.querySelector('.qf-row'), pips = () => all('.qf-pips .on').length
  await open()
  await press(/^New game/)
  const input = await wait('The name', () => document.querySelector('input'))
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Rook'); input.dispatchEvent(new Event('input', { bubbles: true })); await settle(5)
  await press(/^That’s me/)
  await wait('Released starters', () => document.querySelector('.ue-cards button'))
  expect(all('.ue-cards button')).toHaveLength(10)
  all<HTMLButtonElement>('.ue-cards button')[0]!.click()
  await wait('Her first scene', () => document.querySelector('.ue-scene'))
  await readOn('The fight', () => document.querySelector('.qf'))

  // One button: it's lost, and the scene never hears of it.
  for (let i = 0; i < 12; i++) { await wait('Her turn, or the end', () => turn() ?? document.querySelector('.qf-end')); if (document.querySelector('.qf-end')) break; all<HTMLButtonElement>('.qf-row button')[0]!.click(); await settle(5) }
  expect(document.querySelector('.qf-end [role=dialog]')?.getAttribute('aria-label')).toBe('She wins this one')
  expect(document.querySelector('.qf-end .hint')?.textContent).toBeTruthy()
  await press(/^Again, right now/)
  await wait('Her turn', turn)
  expect(pips()).toBe(1)

  // Two turns in, the game's closed. It opens on the third, with everything where it was.
  for (let i = 0; i < 2; i++) { const good = all<HTMLButtonElement>('.qf-row button').find((b) => b.classList.contains('good')) ?? all<HTMLButtonElement>('.qf-row button')[1]!; good.click(); await settle(5); await wait('Her turn', turn) }
  await settle(60)
  const left = [plate(), pips(), document.querySelector('.qf-card')?.getAttribute('aria-label')]
  await open()
  await press(/^Continue/)
  await wait('Her turn', turn)
  expect([plate(), pips(), document.querySelector('.qf-card')?.getAttribute('aria-label')]).toEqual(left)

  // Then the trick.
  await win(settle)
  expect(document.querySelector('.qf-end [role=dialog]')?.getAttribute('aria-label')).toBe('Won, and wet')
  const on = button(/^Go on/)!; on.click(); on.click(); await settle(5)
  await wait('Who she is', () => all('.ue-line, .ue-hear').some((line) => line.textContent?.includes('I’m Bryn')))
  await readOn('What it gave', () => document.body.textContent?.includes(WORDS.tiers.met))
}, 60_000)
