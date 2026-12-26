// Plays the game in a real Chrome the way a person does, from the title with a new save: her first scene, the first fight, her page, a
// day on the calendar, then the app closed and opened. It fails when one of the first ten minutes' promises comes too late, and when
// anything is gone afterwards. It runs with `build`, on a build of its own with nobody signed in.
//   pnpm --filter web play [--tell] [--minutes] [--packs <folder>] [--record <folder>]
// `--tell` says every press and its minute. `--minutes` stops once the first ten are kept or missed. `--packs` plays real packs in
// place of the invented scene, which is given a fight here, as a book's opening has. `--record` keeps a picture of every screen, for the
// atlas, and of the whole first fight. Keep those out of git: they show private art. What it all means: uma-platform's docs/ux.md, "The
// playthrough".
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildPack } from '@luismlorenzana/uma-engine'
import { writePack } from '@luismlorenzana/uma-engine/node'
import { samplePieces } from '@luismlorenzana/uma-engine/sample'
import { checkPlaythrough, findChrome, sayPlayed } from '@luismlorenzana/uma-kit/checks'
import { build } from 'vite'
import { fight } from './fight.mjs'

const option = (name) => { const at = process.argv.indexOf(name); return at < 0 ? undefined : resolve(process.env.INIT_CWD ?? '.', process.argv[at + 1]) }
const web = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = resolve(web, 'node_modules/.cache/play'), record = option('--record') ?? process.env.PLAY_RECORD
const tell = process.argv.includes('--tell') ? console.log : undefined, only = process.argv.includes('--minutes') ? 'minutes' : undefined

/** What this game can't do yet, and the packet that brings it. The day it can, the check says to take it out of here. */
const NOT_YET = {}
/**
 * This game's own steps, as its systems land:
 * - `fight(page, how)` plays the fight that's open, `'well'` or `'badly'`, and says `'won'` or `'lost'`. Her opening brings the first one.
 * - `more(page)` goes to its own screens, for the atlas: `await page.touch('.map-button'); await page.at('hub', '/rpg/map')`, then
 *   `page.did('hub')` once it did what it's for.
 */
const STEPS = {
  async fight(page, how) {
    // A record has all of the fight: each of her turns, and both the ways it ends.
    const picture = async (name) => { if (record) await page.at(`fight-${name}`) }
    const { end } = await fight(page, how, async (turn) => { if (how === 'well' && turn > 1) await picture(`turn-${turn}`) })
    await picture(end)
    // Won, the scene goes on.
    if (end === 'won') { await page.touch('.qf-end .main'); await page.until('.ue-root:not(:has(.qf-end))'); return end }
    // Lost, it can be left for later, and Continue comes back to it.
    await page.touch('.qf-end button:not(.main)'); await page.until('.ue-title'); await page.tap(/^Continue/); await page.until('.qf-end', '.qf-row')
    return end
  },
}

/** The invented scene has no fight of its own. Hers has, as her book's does: after the choice, with a word still to say afterwards. */
async function withFight(folder) {
  const pieces = samplePieces('quest').map((piece) => (piece.kind === 'scene' && piece.id.endsWith('/met') ? { ...piece, data: { ...piece.data, steps: piece.data.steps.toSpliced(-2, 0, { battle: 'opening' }) } } : piece))
  await writePack(folder, (await buildPack({ game: 'quest', source: 'stand-in', release: 'play-1', pieces })).files)
  return folder
}

if (!findChrome() && !process.env.CI) console.log('Play: skipped, there’s no Chrome on this machine. CI has one.')
else {
  // Nobody's settings: a real build won't start without some, and this one never signs anybody in.
  Object.assign(process.env, { VITE_FIREBASE_API_KEY: 'check', VITE_FIREBASE_AUTH_DOMAIN: 'check.invalid', VITE_FIREBASE_PROJECT_ID: 'check', VITE_FIREBASE_APP_ID: 'check' })
  await build({ root: web, logLevel: 'warn', build: { outDir: dist, emptyOutDir: true } })
  const packs = option('--packs') ?? await withFight(resolve(web, 'node_modules/.cache/play-packs'))
  const played = await checkPlaythrough({ dist, record, packs, tell, only, notYet: NOT_YET, ...STEPS })
  console.log(sayPlayed(played).join('\n'))
  if (record) {
    // The atlas has one route for a fight. The rest of it is only there to look at.
    const file = join(record, 'run.json'), run = JSON.parse(readFileSync(file, 'utf8'))
    writeFileSync(file, `${JSON.stringify({ ...run, routes: run.routes.filter(({ id }) => !id.startsWith('fight-')) }, null, 1)}\n`)
  }
  if (played.faults.length) process.exitCode = 1
}
