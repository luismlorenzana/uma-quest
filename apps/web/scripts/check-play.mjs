// Plays the game in a real Chrome the way a person does, from the title with a new save: her first scene, the first fight, her page, a
// day on the calendar, then the app closed and opened. It fails when one of the first ten minutes' promises comes too late, and when
// anything is gone afterwards. It runs with `build`, on a build of its own with nobody signed in.
//   pnpm --filter web play [--tell] [--minutes | --three] [--packs <folder>] [--record <folder>]
// `--tell` says every press and its minute. `--minutes` stops once the first ten are kept or missed. `--packs` plays real packs in
// place of the invented scene (src/opening.ts), which is what the live site plays until it has an API. `--record` keeps a picture of every
// screen, for the atlas, and of the whole first fight. Keep those out of git: they show private art. What it all means: uma-platform's
// docs/ux.md, "The playthrough".
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkPlaythrough, findChrome, openGame, sayPlayed } from '@luismlorenzana/uma-kit/checks'
import { build } from 'vite'
import { fight } from './fight.mjs'
import { week, weddings } from './week.mjs'

const option = (name) => { const at = process.argv.indexOf(name); return at < 0 ? undefined : resolve(process.env.INIT_CWD ?? '.', process.argv[at + 1]) }
const web = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = resolve(web, 'node_modules/.cache/play'), record = option('--record') ?? process.env.PLAY_RECORD, packs = option('--packs')
const three = process.argv.includes('--three')
if (three && process.argv.some(k => ['--week', '--wedding'].includes(k))) throw new Error('Use --three on its own with --packs')
if (three && !packs) throw new Error('Three timed runs require --packs <folder>')
const expected = packs && JSON.parse(readFileSync(join(packs, 'stand-in.json'), 'utf8')).pack.sha256
if (packs && !/^[a-f0-9]{64}$/.test(expected)) throw new Error('Missing release digest')

// A build that falls back to the invented opening cannot certify a story run.
// Compare the first scene receipt and the live battle's run to the manifest, without reading any lines.
async function checkSource(page) {
  const match = await page.eval(`(async () => {
    const name = (await indexedDB.databases()).map(d => d.name).find(n => /^uma-\\w+-v\\d+$/.test(n))
    if (!name) return false
    const db = await new Promise((ok, fail) => {
      const req = indexedDB.open(name)
      req.onsuccess = () => ok(req.result)
      req.onerror = () => fail(req.error)
    })
    try {
      const rows = await new Promise((ok, fail) => {
        const req = db.transaction('saves').objectStore('saves').getAll()
        req.onsuccess = () => ok(req.result)
        req.onerror = () => fail(req.error)
      })
      const save = rows.map(r => r.save).sort((a,b) => b.savedAt - a.savedAt)[0]
      const story = save?.state.story
      const sha = ${JSON.stringify(expected)}
      return save?.packs.standIn.sha256 === sha && story.played.some(p => p.scene === 'story/first-day/scene' && p.pack.sha256 === sha)
        && story.played.some(p => p.scene.endsWith('/opening-1') && p.pack.sha256 === sha)
        && story.run?.scene.endsWith('/opening-2') && story.run.pack.sha256 === sha
    } finally { db.close() }
  })()`)
  if (!match) throw new Error('The loaded opening did not match the supplied story pack')
  console.log('Pack: verified ' + expected.slice(0, 12) + ' on the first day and both opening parts')
}
let firstFight = true
const tell = process.argv.includes('--tell') ? console.log : undefined, only = three || process.argv.includes('--minutes') ? 'minutes' : undefined

/** What this game can't do yet, and the packet that brings it. The day it can, the check says to take it out of here. */
const NOT_YET = {}
/**
 * This game's own steps, as its systems land:
 * - `fight(page, how)` plays the fight that's open, `'well'` or `'badly'`, and says `'won'` or `'lost'`. Her opening brings the first one.
 * - `more(page)` goes to its own screens, for the atlas: `await page.touch('.map-button'); await page.at('hub', '/rpg/map')`, then
 *   `page.did('hub')` once it did what it's for.
 */
// The stage caps a frame's movement at 50ms. A crossing on software WebGL takes many real seconds.
async function arrive(page, selector) {
  for (let i = 0; i < 5; i++) {
    try { return await page.until(selector) }
    catch (error) {
      if (i === 4 || !error.message.includes('never came') || error.message.includes('It broke:')) throw error
    }
  }
}

const STEPS = {
  async more(page) {
    await page.go('/world')
    await page.until('.qw-roads')
    await page.at('map')
    await page.touch('.qw-coast nav button:last-child')
    await page.until('.qw-coast nav button:last-child[aria-pressed=true]')
    await page.touch('.qw-roads button:first-child')
    await page.until('[data-place][data-ready]')
    if (await page.has('.ul-ribbon [aria-expanded=true]')) await page.touch('.ul-ribbon button')
    await page.at('hub')
    const street = await page.eval('document.querySelector("[data-place]").dataset.place')
    await page.touch('[data-place] button[aria-label^="Go to"]')
    await arrive(page, `[data-place][data-ready]:not([data-place="${street}"])`)
    await page.touch('[data-place] button[aria-label^="Go to"]')
    await arrive(page, `[data-place="${street}"][data-ready]`)
    page.did('hub')
    await page.touch('.qw-map')
    await page.until('.qw-roads [aria-current]:first-child')
    page.did('map')
    // Only the next day opens a second road. Let the evening play in full.
    await page.touch('.qw-roads [aria-current]')
    for (let step = 0; step < 60 && !await page.has('.ul-towns'); step++) {
      const next = await page.until('.ul-towns', '.ul-turn', '.ul-done', '.ul-door', '.ul-after', '.ul-stay',
        '.ue-choices button', '.ue-tap', '.ul-ticket', '.ul-evening .ul-main', '.ul-early', '.ul-main')
      if (next === '.ul-towns') break
      await page.touch(next)
    }
    await page.touch('.ue-menu-button')
    await page.tap('Map')
    await page.touch('.qw-roads button:nth-child(2):enabled')
    await page.until(`[data-place][data-ready]:not([data-place="${street}"])`)
    if (await page.has('.ul-ribbon [aria-expanded=true]')) await page.touch('.ul-ribbon button')
    await page.at('town')
    const town = await page.eval('document.querySelector("[data-place]").dataset.place')
    await page.touch('[data-place] button[aria-label^="Go to"]')
    await arrive(page, `[data-place][data-ready]:not([data-place="${town}"])`)
    page.did('town')
    await page.go('/menu')
    await page.tap('Chapters')
    await page.until('[data-five]')
    await page.at('chapters')
    await page.touch('[data-five="1"]')
    await page.until('[data-chapter]')
    const members = await page.eval('Array.from(document.querySelectorAll("[data-chapter]"), b => b.dataset.chapter)')
    if (members.length !== 5) throw new Error('An opening needs five chapters')
    for (const i of [3, 1, 4, 2]) {
      await page.touch(`[data-chapter="${members[i]}"]`)
      await readChapter(page)
      await page.go('/chapters/1')
      await page.until('[data-chapter]')
    }
    page.did('chapters')
    await page.go('/life/her/' + members[1])
    await page.tap('Chapter')
    await page.touch('.qc-page button')
    await page.until('.ue-scene')
    await page.at('chapter')
    await readChapter(page)
    page.did('chapter')
  },
  async fight(page, how) {
    // A record has all of the fight: each of her turns, and both the ways it ends.
    const picture = async (name) => { if (record) await page.at(`fight-${name}`) }
    const opening = firstFight && how === 'well'
    firstFight = false
    const taught = new Set()
    let learned
    if (opening) {
      console.log('Fight opens at minute ' + page.minutes())
      if (packs) await checkSource(page)
    }
    const { end, turns, broke, spent } = await fight(page, how, async (turn, now) => {
      if (how !== 'well') return
      if (turn > 1) await picture(`turn-${turn}`)
      if (/shield/.test(now.guide) && /weak/.test(now.guide)) taught.add('shield')
      if (/Focus/.test(now.guide) && /extra hits/.test(now.guide)) taught.add('focus')
      if (now.broken && /double/i.test(now.guide) && /misses/.test(now.guide)) taught.add('break')
      if (taught.size === 3 && learned === undefined) learned = page.minutes()
    })
    if (how === 'well' && end === 'won') {
      if (opening && learned > 10) throw new Error('The first lessons ran past minute ten')
      if (!broke || !spent) throw new Error('Missed the Break or spent no Focus')
      for (const term of ['shield', 'focus', 'break']) if (!taught.has(term)) throw new Error('Unexplained: ' + term)
      if (opening) console.log(`Fight: ${turns} turns, ${spent} Focus, shield, Focus and Break explained by minute ${learned}`)
    }
    if (how === 'badly') console.log('One-button result: ' + end + ' in ' + turns + ' turns')
    await picture(end)
    // Won, the scene goes on.
    if (end === 'won') { await page.touch('.qf-end .main'); await page.until('.ue-root:not(:has(.qf-end))'); return end }
    // Lost, it can be left for later, and Continue comes back to it.
    await page.touch('.qf-end button:not(.main)'); await page.until('.ue-title'); await page.tap(/^Continue/); await page.until('.qf-end', '.qf-row')
    return end
  },
}

async function readChapter(page) {
  await page.until('.ue-scene')
  let won = false
  for (let i = 0; i < 900; i++) {
    const next = await page.until('.ue-fight', '.ue-choices button', '.ue-tap', '.ue-earned', '.ul-tier', '.ul-day', '.ul-page')
    if (next === '.ue-fight') {
      if (won || await STEPS.fight(page, 'well') !== 'won') throw new Error('Expected one win in her chapter')
      won = true
    } else if (next === '.ul-day' || next === '.ul-page') {
      if (!won) throw new Error('Her opening missed its fight')
      return
    } else await page.touch(next)
  }
  throw new Error('The chapter never ended')
}

if (three && !findChrome()) throw new Error('Three runs need Chrome')
if (!findChrome() && !process.env.CI) console.log('Play: skipped, there’s no Chrome on this machine. CI has one.')
else {
  // Nobody's settings: a real build won't start without some, and this one never signs anybody in.
  Object.assign(process.env, { VITE_FIREBASE_API_KEY: 'check', VITE_FIREBASE_AUTH_DOMAIN: 'check.invalid', VITE_FIREBASE_PROJECT_ID: 'check', VITE_FIREBASE_APP_ID: 'check' })
  // A separate offline harness opens its own throwaway game. The shipped bundle has no fixture route.
  const fixture = {
    name: 'quest-phone-fixture', enforce: 'pre',
    transform(code, id) {
      // The test card is deliberately different from Life's plain default. Production gets both labels from the pack.
      if (id.endsWith('/src/opening.ts')) return code.replace('const year = { ...calendar,', "const year = { ...calendar, years: { before: 'A', after: 'B', offset: 1, afterWhen: 'test' },")
      if (!id.endsWith('/src/Game.tsx')) return
      return code.replace('extensions={EXTENSIONS}', "extensions={[...EXTENSIONS, { id: 'fixture', screens: [{ path: 'fixture', menu: false, title: 'Week', load: () => import('../scripts/fixture') }] }]}")
    },
  }
  await build({ root: web, plugins: packs && !process.argv.includes('--week') ? [] : [fixture], logLevel: 'warn', build: { outDir: dist, emptyOutDir: true } })
  if ((!packs || process.argv.includes('--week')) && !only) {
    const phone = await openGame({ dist, packs, still: true, threeD: true })
    try {
      const controls = { ...phone.page, touch: async selector => {
        await phone.page.until(selector)
        if (!await phone.page.press(selector)) throw new Error('Out of reach: ' + selector)
      } }
      if (!process.argv.includes('--wedding')) await week(controls)
      if (!process.argv.includes('--week')) await weddings(controls)
      if (phone.trouble.length) throw new Error(phone.trouble[0])
    } finally { await phone.close() }
  }
  if (process.argv.includes('--week') || process.argv.includes('--wedding')) process.exit(0)
  // The door checks need the moving camera and marks. CI uses Chrome's software renderer.
  for (let run = 1; run <= (three ? 3 : 1); run++) {
    if (three) console.log('Fresh save ' + run + '/3')
    firstFight = true
    const played = await checkPlaythrough({ dist, record, packs, tell, only, threeD: true, notYet: NOT_YET, ...STEPS })
    console.log(sayPlayed(played).join('\n'))
    if (played.faults.length) {
      process.exitCode = 1
      break
    }
  }
  if (record) {
    // The atlas has one route for a fight. The rest of it is only there to look at.
    const file = join(record, 'run.json'), run = JSON.parse(readFileSync(file, 'utf8'))
    writeFileSync(file, `${JSON.stringify({ ...run, routes: run.routes.filter(({ id }) => !id.startsWith('fight-')) }, null, 1)}\n`)
  }
}
