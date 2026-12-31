// Plays the game in a real Chrome the way a person does, from the title with a new save: her first scene, the first fight, her page, a
// day on the calendar, then the app closed and opened. It fails when one of the first ten minutes' promises comes too late, and when
// anything is gone afterwards. It runs with `build`, on a build of its own with nobody signed in.
//   pnpm --filter web play [--tell] [--minutes | --three] [--packs <folder>] [--record <folder>]
//   pnpm --filter web play --dates   # synthetic phone picker, scene, save and invitations
// For three fresh saves use --three --packs <folder>. Each first fight must prove the supplied digest.
// `--tell` says every press and its minute. `--minutes` stops once the first ten are kept or missed. `--packs` plays real packs in
// place of the invented scene (src/opening.ts), which is what the live site plays until it has an API. `--record` keeps a picture of every
// screen, for the atlas, and of the whole first fight. Keep those out of git: they show private art. What it all means: uma-platform's
// docs/ux.md, "The playthrough".
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as checks from '@luismlorenzana/uma-kit/checks'
import { build } from 'vite'
import { fight } from './fight.mjs'
import { week, weddings } from './week.mjs'
import { dateVisits, previewLayer } from './dates.mjs'

const { findChrome, openGame, sayPlayed } = checks
const option = (name) => {
  const at = process.argv.indexOf(name)
  if (at < 0) return undefined
  const folder = process.argv[at + 1]
  if (!folder || folder.startsWith('--')) throw new Error(name + ' needs a folder')
  return resolve(process.env.INIT_CWD ?? '.', folder)
}
const web = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = resolve(web, 'node_modules/.cache/play'), record = option('--record') ?? process.env.PLAY_RECORD, packs = option('--packs')
const three = process.argv.includes('--three')
const dates = process.argv.includes('--dates')
if (dates && packs) throw new Error('The date fixture needs the offline pack')
if (three && process.argv.some(k => ['--week', '--wedding'].includes(k))) throw new Error('Use --three on its own with --packs')
if (three && !packs) throw new Error('Three timed runs require --packs <folder>')
if (three && (record || process.argv.includes('--tell'))) throw new Error('Use --three with --packs alone')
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
    await page.at('travel')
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
    page.did('travel')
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
    await page.at('place')
    const town = await page.eval('document.querySelector("[data-place]").dataset.place')
    await page.touch('[data-place] button[aria-label^="Go to"]')
    await arrive(page, `[data-place][data-ready]:not([data-place="${town}"])`)
    page.did('place')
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
    await page.at('chapters-hers')
    await readChapter(page)
    page.did('chapters-hers')
    // How she fights, on her page (uma-platform's pillars call U1).
    await page.go('/life/her/' + members[1])
    await page.tap('Battle')
    await page.until('.qb-her')
    await page.at('sheet')
    page.did('sheet')
    // Who fights: the road's list, which offers each five that's ready and every crowned road to walk again (docs/road.md).
    await page.go('/rpg/road/free')
    await page.until('.qr-choose [data-main]')
    await page.at('party')
    page.did('party')
    await page.touch('.qr-choose [data-main]')
    await arrive(page, '.qr [data-place^="road-"][data-ready]')
    await page.at('run')
    page.did('run')
    // The siege comes at the end of a road: the builder's link walks the stand-ins' road there, and the builder's marks come off again.
    await page.go('/')
    await page.go('/rpg/road?dev=1&jump=siege')
    await arrive(page, '.qr [data-place="gate"][data-ready]')
    // In 3D the five walk to the gate first, which takes a while on software WebGL.
    await page.eval(`document.querySelector('[aria-label="Talk to The castle’s gate"]').click()`)
    await arrive(page, '.qr-paper')
    await page.touch('.qr-paper [data-main]')
    await arrive(page, '.qs')
    await page.at('siege')
    page.did('siege')
    await page.go('/?dev=0')
  },
  async fight(page, how) {
    // A record has all of the fight: each of her turns, and both the ways it ends.
    const picture = async (name) => { if (record) await page.at(`fight-${name}`) }
    const opening = firstFight && how === 'well'
    firstFight = false
    const taught = new Set()
    let learned
    if (opening) console.log('Fight opens at minute ' + page.minutes())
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
if (packs && !checks.playRuns) throw new Error('Packed runs require the Uma Kit release with pack verification')
if (!findChrome() && !process.env.CI) console.log('Play: skipped, there’s no Chrome on this machine. CI has one.')
else {


  // A separate offline harness opens its own throwaway game. The shipped bundle has no fixture route.
  const fixture = {
    name: 'quest-phone-fixture', enforce: 'pre',
    transform(code, id) {
      // The test card is deliberately different from Life's plain default. Production gets both labels from the pack.
      if (id.endsWith('/src/opening.ts')) {
        const calendar = code.replace('const year = { ...calendar,', "const year = { ...calendar, years: { before: 'A', after: 'B', offset: 1, afterWhen: 'test' },")
        // Life refreshes the cast from the library after a reload. Put limits in the offline pack itself.
        if (dates) return calendar.replace('anyDay: true, ...activity', `anyDay: true, ...activity,
          ...(location.pathname.includes('restricted') && (activity.dateLook === 'work' || n === 5)
            && { availability: { area: 'closed-test-area' } })`)
        return calendar
      }
      if (dates && id.endsWith('/src/world/DateVisit.tsx')) return code.replace(
        'it={it} her={heroine}',
        `it={{ ...it, act(command) {
          if (window.questStale && command.type === 'life/evening' && command.as === 'date') {
            window.questStale = false
            return it.act({ ...command, date: 9999 })
          }
          return it.act(command)
        } }} her={heroine}`)
      if (dates && id.endsWith('/src/settings.ts')) return code.replace('art: [createStandIns(', 'art: [' + previewLayer + ', createStandIns(')
      if (dates && id.endsWith('/src/chapters/Chapters.tsx')) return code.replace(
        'const { state, person, library, go, view, session } = useGame()',
        `const { state, person, library, go, view, session } = useGame()
        window.questDate = () => session.view().save.state.life.evening
        window.questPartner = () => library.released()[0]
        window.questInvited = (n, suffix) => session.view().save.state.story.played.some(p =>
          p.heroine === window.questPartner() && p.scene === 'heroine/' + p.heroine + '/date/' + n + '/' + suffix)
        window.questDates = () => Object.values(session.view().save.state.life.bonds).reduce((sum, bond) => sum + bond.dates, 0)
        window.questDawn = n => window.questInvited(n, 'morning')`)
      if (!id.endsWith('/src/Game.tsx')) return
      return code.replace('extensions={EXTENSIONS}', "extensions={[...EXTENSIONS, { id: 'fixture', screens: [{ path: 'fixture', menu: false, title: 'Week', load: () => import('../scripts/fixture') }] }]}")
    },
  }
  await build({ root: web, mode: 'phone-check', plugins: packs && !process.argv.includes('--week') ? [] : [fixture], logLevel: 'warn', build: { outDir: dist, emptyOutDir: true } })
  /** The week and the weddings on the fixture, or the date visits: a phone of their own. With `--record`, the festival, a date and her
   * ending are kept as pictures for the atlas, after the playthrough, which clears the folder it's given. */
  async function weekPass() {
    const phone = await openGame({ dist, packs, still: true, threeD: true })
    const picture = async (route) => {
      if (!record) return
      await new Promise((done) => setTimeout(done, 400))
      mkdirSync(record, { recursive: true })
      writeFileSync(join(record, `${route}.webp`), Buffer.from(await phone.shot('webp'), 'base64'))
    }
    try {
      const controls = { ...phone.page, touch: async selector => {
        await phone.page.until(selector)
        if (!await phone.page.press(selector)) throw new Error('Out of reach: ' + selector)
      } }
      if (dates) await dateVisits(phone, controls)
      else {
        if (!process.argv.includes('--wedding')) await week(controls, picture)
        if (!process.argv.includes('--week')) await weddings(controls, picture)
      }
      if (phone.trouble.length) throw new Error(phone.trouble[0])
    } finally { await phone.close() }
  }
  const weekToo = (!packs || process.argv.includes('--week')) && !only
  if (dates || process.argv.includes('--week') || process.argv.includes('--wedding')) {
    if (weekToo) await weekPass()
    process.exit(0)
  }
  // The door checks need the moving camera and marks. CI uses Chrome's software renderer.
  let run = 0
  const options = { dist, record, packs, tell, only, threeD: true, notYet: NOT_YET, ...STEPS }
  const runs = packs ? checks.playRuns(options, three) : [await checks.checkPlaythrough(options)]
  for await (const played of runs) {
    if (three) console.log('Fresh save ' + (++run) + '/3')
    firstFight = true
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
  // The week and the weddings, after the playthrough so their pictures stay in its record.
  if (weekToo) await weekPass()
}
