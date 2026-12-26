// A story's fight, in the real shell: lost, left halfway, won, and the scene goes on. There's no canvas here, so it's the flat stage,
// which takes no time. It runs as a browser would, with no `act`: that would chase a screen that's still loading for ever.
import 'fake-indexeddb/auto'
import { buildPack, memoryFiles, type Piece } from '@luismlorenzana/uma-engine'
import { samplePack } from '@luismlorenzana/uma-engine/sample'
import { GameShell } from '@luismlorenzana/uma-kit/game'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FIREBASE } from '../firebase'
import { EXTENSIONS, GAME, WORDS } from '../settings'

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

/** The invented opening, with a fight in the middle of it. */
async function pack() {
  const { files } = await samplePack(GAME), pieces: Piece[] = []
  for (const bytes of files.values()) { const read = JSON.parse(new TextDecoder().decode(bytes)) as Piece[] | { pieces?: Piece[] }; const found = Array.isArray(read) ? read : read.pieces; if (Array.isArray(found) && found[0]?.id) pieces.push(...found) }
  const fought = pieces.map((p) => (p.kind === 'scene' && p.id.endsWith('/met') ? { ...p, data: { ...(p.data as { steps: object[] }), steps: [{ narrate: 'There’s somebody on the toll gate.' }, { battle: 'opening' }, { narrate: 'And they shook on it.' }, { earn: 'tier/met' }] } } : p)) as Piece[]
  const built = await buildPack({ game: GAME, source: 'stand-in', release: 'fight-1', pieces: fought })
  return { ref: built.ref, read: memoryFiles(built.files) }
}

it('opens in its scene, is lost and tried again, waits while the game’s closed, and is won once', async () => {
  const sample = await pack()
  const open = async () => {
    root?.unmount()
    document.body.innerHTML = '<div id="root"></div>'
    root = createRoot(document.getElementById('root')!)
    root!.render(<MemoryRouter><Routes><Route path="/*" element={<GameShell game={GAME} words={WORDS} extensions={EXTENSIONS} firebase={FIREBASE} sample={sample} />} /></Routes></MemoryRouter>); await settle(5)
    await settle(20)
  }
  const plate = () => document.querySelector('.qf-plate b')?.textContent, turn = () => document.querySelector('.qf-row'), pips = () => all('.qf-pips .on').length
  await open()
  await press(/^New game/)
  const input = await wait('The name', () => document.querySelector('input'))
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Rook'); input.dispatchEvent(new Event('input', { bubbles: true })); await settle(5)
  await press(/^That’s me/)
  await wait('Her first scene', () => document.querySelector('.ue-scene'))
  for (let i = 0; i < 6 && !document.querySelector('.qf'); i++) { button(/^(Next|Show the whole)/)?.click(); await settle(5); await settle(30) }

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

  // Then the trick: hold it until it's about to land, take the last of it off at once, and give her everything.
  for (let i = 0; i < 12; i++) {
    await wait('Her turn, or the end', () => turn() ?? document.querySelector('.qf-end'))
    if (document.querySelector('.qf-end')) break
    const rows = all<HTMLButtonElement>('.qf-row button'), good = rows.find((b) => b.classList.contains('good')), broken = plate() === 'Broken', now = /trough!/.test(document.querySelector('.qf-intent.hot')?.textContent ?? ''), wants = broken ? 3 : now ? Number(plate()) - 1 : 0
    for (let n = 0; n < Math.min(wants, pips(), 3); n++) { document.querySelector<HTMLButtonElement>('.qf-chip.focus')!.click(); await settle(5) }
    ;(good ?? rows[0]!).click(); await settle(5)
  }
  expect(document.querySelector('.qf-end [role=dialog]')?.getAttribute('aria-label')).toBe('Won, and wet')
  const on = button(/^Go on/)!; on.click(); on.click(); await settle(5)
  await wait('The rest of the scene', () => document.querySelector('.ue-line')?.textContent?.includes('shook on it') || document.querySelector('.ue-hear')?.textContent?.includes('shook on it'))
  for (let i = 0; i < 8 && !button(/met/i) && document.querySelector('.ue-scene'); i++) { button(/^(Next|Show the whole)/)?.click(); await settle(5); await settle(30) }
  await wait('What it gave', () => document.body.textContent?.includes(WORDS.tiers.met))
}, 60_000)
