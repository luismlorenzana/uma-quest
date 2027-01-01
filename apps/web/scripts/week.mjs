// docs/life.md. A phone-sized week starting after courtship, in the offline build only.
const tick = ms => new Promise(resolve => setTimeout(resolve, ms))

/** `picture(route)` keeps a picture of the screen for the atlas, when the run records (scripts/check-play.mjs). */
export async function week(page, picture = async () => {}) {
  const life = () => page.eval('window.questCheck()')
  await page.go('/fixture')
  const initial = await page.until('.ul-day[data-setting]', '.ul-fair', '[data-test-error]')
  if (initial === '[data-test-error]') throw new Error(await page.eval('document.querySelector("[data-test-error]").innerText'))
  const { day: start, party, walker, years } = await life()
  if (!years?.before || !years.after || !years.afterWhen) throw new Error('Missing calendar counts')
  let wager = false, stayed = false, supper = false, fair = false, town = false, rest = false, board = false
  for (let day = start; day < start + 6; day++) {
    console.log('Day', day)
    await page.until('.ul-day[data-setting]', '.ul-fair:not(.ul-at-fair, .ul-at-dusk)', '.ul-fair')
    if ((await life()).day !== day) throw new Error('Expected the next morning')
    if (day === start && await page.has('.ul-towns')) {
      // Life's morning board offers only the towns that are open: a capital no five has set out for isn't there (docs/world.md).
      const { areas, open } = await life(), towns = await page.eval('document.querySelectorAll(".ul-town").length')
      if (!(open < areas) || towns !== open) throw new Error('The morning board offered a shut capital: ' + JSON.stringify({ areas, open, towns }))
      board = true
    }
    if (await page.has('.ul-fair:not(.ul-at-fair, .ul-at-dusk)')) {
      await page.touch('.ul-fair:not(.ul-at-fair, .ul-at-dusk) .ul-main')
      await page.until('.ul-booths')
      await picture('festival')
      for (let i = 0; i < 4; i++) await page.touch('.ul-booths button:enabled')
      await page.touch('.ul-at-fair .ul-main')
      await page.touch('.ul-picks button')
      await page.touch('.ul-at-dusk .ul-main')
      await page.until('.ul-done')
      fair = true
    } else {
      await page.touch('.ue-menu-button')
      await page.tap('Week')
      await page.until('.qd-days')
      if (day === start) {
        const label = years.before + ' · ' + (1 + (years.offset ?? 0) + Math.floor((day - 1) / 120))
        if (await page.eval('document.querySelector(".qd-days time")?.innerText') !== label) throw new Error('Week missed the pack year')
        await page.touch('.qd-days header button:last-child')
        await page.until('.ul-hub time')
        if (await page.eval('document.querySelector(".ul-hub time").innerText') !== label) throw new Error('Plan missed the pack year')
        await page.touch('.ul-wheel .ul-back')
        await page.touch('.ue-menu-button')
        await page.tap('Week')
        await page.until('.qd-days')
      }
      if (await page.has('.qd-ring')) {
        // The tourney asks who rides with you (docs/life.md, "Vow, on Quest's own pace"). A ride is an outing, the whole morning, so
        // the week's own walk leaves it be and only checks it asks; world/tourney.test.tsx rides it.
        await page.until('.qd-ring [data-rider], .qd-ring [role="status"]')
        rest = true
      }
      await page.touch('.qd-days .qw-roads button:nth-child(2)')
      const her = day === start ? walker : party[(day - start) % party.length]
      await page.touch('[data-walk="' + her + '"]')
      await page.touch('.ul-ways button')
      const end = await page.until('.ul-after', '.qw-map', '.ue-scene')
      if (end === '.ul-after') {
        if (day === start) {
          await page.until('.ul-after .ul-extra')
          await tick(900)
          const held = await page.eval('document.querySelector(".ul-after .ul-extra")?.innerText.trim().length')
          if (!held || !(await life()).debt?.[her]) throw new Error('The wager vanished before continuing')
          wager = true
        }
        await page.touch(end)
      } else if (day === start) throw new Error('Travel closed the wager')
      if (await page.until('.ue-scene', '.qw-map') === '.ue-scene') await read(page, '.qw-map')
      await page.until('.qw-map')
      const now = await life()
      if (!now.town || now.beside !== her) throw new Error('The companion did not arrive')
      town = true
      await page.touch('.ul-ticket')
      await page.touch('.ul-day[data-part=second] .ul-ticket')
      await page.touch('.ul-turn')
      await page.until('.ul-evening')
      if (!supper && now.debt?.[her]) {
        await page.touch('.ul-many .ul-main')
        await page.until('.ul-done')
        if ((await life()).debt?.[her]) throw new Error('Supper left the debt behind')
        supper = true
      } else if (!stayed) {
        await page.touch('.ul-evening .ul-card:not(.ul-many) .ul-main')
        await page.until('.ue-scene')
        await picture('date')
        await read(page, '.ul-skips button')
        await page.touch('.ul-skips button')
        await page.until('.ue-choices button', '.ue-tap')
        await read(page, '.ul-door', '.ul-done')
        if ((await life()).date !== day) throw new Error('The invitation never reached the door')
        stayed = true
      } else await page.touch('.ul-early')
    }
    await page.touch('.ul-door, .ul-done')
    await page.touch('.ul-turn')
    await tick(710)
    await read(page, '.ul-day', '.ul-fair:not(.ul-at-fair, .ul-at-dusk)', '.ul-fair')
    if ((await life()).day !== day + 1) throw new Error('The night did not turn')
  }
  const after = await life()
  if (!wager || !supper || !stayed || !fair || !town || !rest || !board || !after.played.some(s => s.endsWith('/morning')))
    throw new Error('Week missed a stop: ' + JSON.stringify({ wager, supper, stayed, fair, town, rest, board, morning: !!after.morning, parts: after.played.map(s => s.split('/').at(-1)).slice(-9) }))
  console.log('Week: six days, pack year, open towns only, town, visible wager, supper, date, night, morning, fair and rest day')
}

// The calendar and visits use the real rules. Skip only the empty days between appointments.
export async function weddings(page, picture = async () => {}) {
  await page.go('/fixture/wedding')
  if (await page.until('.qd-days', '[data-test-error]') === '[data-test-error]')
    throw new Error(await page.eval('document.querySelector("[data-test-error]").innerText'))
  const check = () => page.eval('window.weddingCheck()')
  const later = async n => {
    await page.eval('window.later(' + n + ')')
    await page.until('.qd-days')
  }
  const visit = async (id, wait = false) => {
    await page.touch('[data-together="' + id + '"]')
    await page.touch('.ul-road')
    await page.until('.ue-scene')
    if (wait) {
      await read(page, '.ue-choices')
      for (let i = 0; i < 8 && await page.has('.ue-choices'); i++) {
        await page.touch('.ue-choices button:last-child')
        await tick(220)
      }
    }
    await read(page, '.ul-day', '.qd-days')
  }
  const { people: [one, two] } = await check()
  await visit(one, true)
  if ((await check()).tiers[0] !== 'dating') throw new Error('Waiting earned a wedding')
  await later(1)
  await visit(one)
  const day = (await check()).day
  await later(1)
  await visit(one)
  await later(6)
  const week = await check()
  if (week.day !== day + 7 || !week.played.includes('heroine/' + one + '/ending')) throw new Error('Her ending or week is missing')
  await page.touch('[data-ending="' + one + '"]')
  await page.until('.ue-tap')
  await picture('ending')
  await read(page, '.ue-journal')
  await later(0)
  if ((await check()).played.length !== week.played.length) throw new Error('Replay wrote a receipt')
  await visit(two)
  await later(1)
  await visit(two)
  await later(1)
  const after = await check()
  if (after.tiers.some(t => t !== 'true-love')) throw new Error('Missing marriage')
  for (const her of after.people) {
    if (!await page.has('[data-ending="' + her + '"]')) throw new Error('Her journal link is missing')
  }
  // Set out alone first. The visit happens in town.
  await page.eval('window.map()')
  await page.until('[data-stop]')
  // The map lists every capital, and the shut ones shut (docs/world.md).
  const listed = await page.eval('[document.querySelectorAll("[data-stop]").length, document.querySelectorAll("[data-stop][data-shut]").length]')
  if (listed[0] !== after.areas || listed[1] !== after.areas - after.open) throw new Error('The map missed a shut capital: ' + JSON.stringify({ listed, areas: after.areas, open: after.open }))
  await page.touch('[data-stop="' + after.area + '"]')
  await page.until('.qw-map')
  await page.touch('.ue-menu-button')
  await page.tap('Week')
  await page.touch('[data-walk="' + one + '"]')
  await page.touch('.ul-ways button')
  await page.touch('.ul-after')
  await page.until('.ue-scene')
  await read(page, '.ul-day', '.qd-days')
  if (!(await check()).played.some(s => s.startsWith('heroine/' + one + '/after/'))) throw new Error('No scene after her ending')
  console.log('Home: waited, married twice, two endings, journal replay, a week and a visit after')
}

export async function read(page, ...stops) {
  for (let i = 0; i < 90; i++) {
    const next = await page.until(...stops, '.ue-choices button', '.ue-tap', '.ue-earned', '.ul-tier')
    if (stops.includes(next)) return
    await page.touch(next)
    await tick(100)
  }
  throw new Error('The scene did not finish')
}
