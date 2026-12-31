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
  // Ten side by side (QR23): the Herald and both Lieutenants, with the sister five in the second row.
  await page.go('/rpg/fight/ten.arclight?dev=1'); await page.until(HER_TURN); await page.look('ten side by side')
  // Act IV (docs/foes.md): the Fang Queen and all of her pack, and the Dimmed with two allies called on.
  await page.go('/rpg/fight/boss.virelai.outer.queen?dev=1'); await page.until(HER_TURN); await page.look('a Queen and her court')
  await page.go('/rpg/fight/dimmed.4?dev=1&allies=arclight.outer.lieutenant-1,nacre.outer.lieutenant-1'); await page.until(HER_TURN); await page.look('the Dimmed, with allies')
  // A five's road (docs/road.md), with the stand-ins: a new game hasn't had a party chat yet.
  await page.go('/rpg/road?dev=1'); await page.until('.qr-choose'); await page.look('the road, before anybody sets out')
  await page.press('.qr-choose [data-main]'); await page.until('.qr [data-place="road-1"][data-ready]'); await page.look('the road out of town')
  await page.eval(`document.querySelector('[aria-label="Talk to A pie"]').click()`); await page.until('.qr-paper'); await page.look('a pie, on a windowsill')
  await page.press('.qr-paper [data-main]')
  await page.eval(`document.querySelector('[aria-label="Talk to The toll gate"]').click()`); await page.until(HER_TURN); await page.look('the toll gate, from behind')
  // Every other kingdom's road, at phone size (docs/road.md, "A road for each kingdom").
  for (const kingdom of ['corvenna', 'sunreach', 'northmarch', 'sylvane']) {
    await page.go('/'); await page.go(`/rpg/road?dev=1&kingdom=${kingdom}`); await page.until('.qr [data-place="road-1"][data-ready]'); await page.look(`${kingdom}’s road`)
  }
  // Lessons and Habits at the campfire (docs/rpg/definition.md, "Growing, spending and resting").
  await page.go('/'); await page.go('/rpg/road?dev=1&jump=fire'); await page.until('.qr [data-place="road-3"][data-ready]')
  await page.eval(`document.querySelector('[aria-label="Talk to The campfire"]').click()`); await page.until('.qr-paper'); await page.look('the campfire')
  await page.tap('Lessons and Habits'); await page.until('.qr-lessons'); await page.look('lessons and habits')
  // The smith's shop: food for the road, the five's charms, and the armoury that's everybody's.
  await page.go('/'); await page.go('/rpg/road?dev=1&jump=town'); await page.until('.qr [data-place="town"][data-ready]')
  await page.eval(`document.querySelector('[aria-label="Talk to The smith"]').click()`); await page.until('.qr-shop'); await page.tap('Her shop'); await page.until('.qr-shelf'); await page.look('the smith’s shop')
  // The castle taken (docs/siege.md): straight to the gate, where somebody holds the drawbridge, and her fight.
  await page.go('/'); await page.go('/rpg/road?dev=1&jump=gate'); await page.until('.qr [data-place="gate"][data-ready]')
  await page.eval(`document.querySelector('[aria-label="Talk to The castle’s gate"]').click()`); await page.until('.qr-paper'); await page.look('the castle’s gate, barred')
  await page.tap('Back'); await page.eval(`document.querySelector('[aria-label="Talk to Whoever holds the drawbridge"]').click()`); await page.until(HER_TURN); await page.look('the drawbridge')
  // Past her, the siege: a defence held without the Crown's Focus and so lost, let go, and the throne room.
  await page.go('/'); await page.go('/rpg/road?dev=1&jump=siege'); await page.until('.qr [data-place="gate"][data-ready]')
  await page.eval(`document.querySelector('[aria-label="Talk to The castle’s gate"]').click()`); await page.until('.qr-paper'); await page.look('the castle’s gate')
  await page.press('.qr-paper [data-main]'); await page.until('.qs'); await page.look('the siege')
  for (let round = 0; round < 8 && !await page.has('.qr-paper'); round++) await page.press('.qs-foot [data-main]')
  await page.until('.qr-paper'); await page.look('the siege, over')
  if (!await page.press('.qr-paper .ue-button:not([data-main])')) await page.press('.qr-paper [data-main]')
  await page.until('.qt'); await page.look('the throne room')
  // The Lieutenant beaten, and up to the seal-stone.
  await page.go('/'); await page.go('/rpg/road?dev=1&jump=throne'); await page.until('.qt[data-won]'); await page.look('the throne room, won')
  await page.press('.qt [data-main]'); await page.until('.qk'); await page.look('the seal-stone')
  for (let line = 0; line < 12 && !await page.has('.qk-laws'); line++) await page.press('.qk [data-main]')
  await page.until('.qk-laws'); await page.look('a Law to choose')
  await page.press('.qk-laws button'); await page.until('.qr [data-place="town"][data-ready]'); await page.look('the town, crowned')
  // The power comes back for it once (QR18): the next time the five are there, never on the crowning visit.
  await new Promise((resolve) => setTimeout(resolve, 600))
  if (await page.has('.qr-paper')) throw new Error('The power came back on the crowning visit')
  await page.go('/'); await page.go('/rpg/road?dev=1'); await page.until('.qr [data-place="town"][data-ready]')
  await page.until('.qr-paper'); await page.look('they’ve come back for it')
  // The castle defended, as a siege at its own posts (docs/siege.md).
  await page.tap('To the wall'); await page.until('.qs'); await page.look('the castle defended')
  for (let round = 0; round < 8 && !await page.has('.qr-paper'); round++) await page.press('.qs-foot [data-main]')
  await page.until('.qr-paper'); await page.look('the castle defended, over')
  if (!await page.press('.qr-paper .ue-button:not([data-main])')) await page.press('.qr-paper [data-main]')
  // A crowned castle's home (QR19): its inn, its teacher and its shop.
  await page.go('/'); await page.go('/rpg/road?dev=1&jump=crowned'); await page.until('.qr [data-place="town"][data-ready]')
  await page.until('.qr-paper'); await page.tap('Not yet')
  await page.eval(`document.querySelector('[aria-label="Talk to The inn"]').click()`); await page.until('.qr-shelf'); await page.look('a crowned castle’s home')
  await page.tap('The teacher'); await page.until('.qr-lessons'); await page.look('the teacher')
  await page.tap('Back'); await page.until('.qr-shelf'); await page.tap('The home shop'); await page.until('.qr-paper .qr-lessons'); await page.look('the home shop')
  // Free roads (docs/road.md): the crowned road on the list, walked again from its start.
  await page.go('/'); await page.go('/rpg/road/free?dev=1'); await page.until('.qr-choose [data-free]'); await page.look('free roads')
  await page.press('.qr-choose [data-free]'); await page.until('.qr [data-place^="road-"][data-ready]'); await page.look('a free road')
  // The capitals (docs/world.md): a five on its road has opened its kingdom's capital, and it's on the Map.
  await page.go('/world'); await page.until('.qw-atlas [data-stop="capital-aldenmark"]'); await page.look('the Map, with a capital open')
}

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = resolve(web, 'node_modules/.cache/feel')
if (!findChrome() && !process.env.CI) console.log('Feel: skipped, there’s no Chrome on this machine. CI has one.')
else {


  await build({ root: web, mode: 'phone-check', logLevel: 'warn', build: { outDir: dist, emptyOutDir: true } })
  const { faults, screens } = await checkFeel({ dist, walk, allow: ALLOW })
  for (const fault of faults) console.error(sayFault(fault))
  console.log(`Feel: ${screens.length} screens at every size, ${faults.length} faults`)
  if (faults.length) process.exitCode = 1
}
