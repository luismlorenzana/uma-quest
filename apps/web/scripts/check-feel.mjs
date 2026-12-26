// Plays the game in a real Chrome from its title to the day and every page in its menu, and then its fights, at both phone sizes, with the
// smallest and the largest text, and holds each screen to uma-platform's docs/ux.md: thumbs, covered and cut-off words, contrast, names
// to read aloud, and stillness for whoever asked for it. It runs with `build`, on a build of its own with nobody signed in.
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkFeel, findChrome, opening, sayFault } from '@luismlorenzana/uma-kit/checks'
import { build } from 'vite'
import { fight } from './fight.mjs'

/** What's right in this game after all: `{ fault: /…/, screen: /…/, why: '…' }`. */
const ALLOW = []

/** The way everybody starts, and then this game's own screens. */
const walk = async (page) => {
  const HER_TURN = '.qf-row', looks = { 1: 'the first fight', 3: 'the first fight, with the Crown' }
  // Her first scene opens the fight, and it goes on once that's won.
  await opening({ ...page, async press(selector) {
    if (!await page.has('.ue-fight')) return page.press(selector)
    if ((await fight(page, 'well')).end !== 'won') throw new Error('The trick it teaches didn’t win the scene’s own fight')
    await page.press('.qf-end .main'); await page.until('.ue-root:not(:has(.qf-end))')
    return true
  } })
  await page.go('/rpg/fight/first.aldenmark?dev=1'); await page.until(HER_TURN); await page.tap('Twice the speed')
  // One button never wins it, and the trick it teaches does.
  const lost = await fight(page, 'badly', async (turn) => { if (looks[turn]) await page.look(looks[turn]) })
  if (lost.end !== 'lost') throw new Error('One button won the first fight')
  await page.look('the first fight, lost')
  await page.press('.qf-end .main'); await page.until(HER_TURN)
  const won = await fight(page, 'well')
  if (won.end !== 'won') throw new Error('The trick it teaches didn’t win the first fight')
  await page.look('the first fight, won')
  console.log(`The first fight: lost with one button in ${lost.turns} turns, and won with the trick in ${won.turns}`)
  await page.press('.qf-end .main'); await page.until('.ue-root')
  await page.go('/rpg/fight/road.five?dev=1'); await page.until(HER_TURN); await page.look('five against four')
  await page.tap('Skills'); await page.until('.qf-skills'); await page.look('her skills')
  await page.go('/rpg/fight/yard.eight?dev=1'); await page.until(HER_TURN); await page.look('five against eight')
  await page.press('.qf-body'); await page.press('.qf-body'); await page.look('who a foe is')
}

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = resolve(web, 'node_modules/.cache/feel')
if (!findChrome() && !process.env.CI) console.log('Feel: skipped, there’s no Chrome on this machine. CI has one.')
else {
  // Nobody's settings: a real build won't start without some, and this one never signs anybody in.
  Object.assign(process.env, { VITE_FIREBASE_API_KEY: 'check', VITE_FIREBASE_AUTH_DOMAIN: 'check.invalid', VITE_FIREBASE_PROJECT_ID: 'check', VITE_FIREBASE_APP_ID: 'check' })
  await build({ root: web, logLevel: 'warn', build: { outDir: dist, emptyOutDir: true } })
  const { faults, screens } = await checkFeel({ dist, walk, allow: ALLOW })
  for (const fault of faults) console.error(sayFault(fault))
  console.log(`Feel: ${screens.length} screens at every size, ${faults.length} faults`)
  if (faults.length) process.exitCode = 1
}
