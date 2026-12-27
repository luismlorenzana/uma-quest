// docs/life.md. A phone-sized week starting after courtship, in the offline build only.
const tick = ms => new Promise(resolve => setTimeout(resolve, ms))

export async function week(page) {
  const life = () => page.eval('window.questCheck()')
  await page.go('/fixture')
  const initial = await page.until('.ul-day[data-setting]', '.ul-fair', '[data-test-error]')
  if (initial === '[data-test-error]') throw new Error(await page.eval('document.querySelector("[data-test-error]").innerText'))
  const { day: start, party, walker } = await life()
  let wager = false, stayed = false, supper = false, fair = false, town = false, rest = false
  for (let day = start; day < start + 6; day++) {
    console.log('Day', day)
    await page.until('.ul-day[data-setting]', '.ul-fair:not(.ul-at-fair, .ul-at-dusk)', '.ul-fair')
    if ((await life()).day !== day) throw new Error('Expected the next morning')
    if (await page.has('.ul-fair:not(.ul-at-fair, .ul-at-dusk)')) {
      await page.touch('.ul-fair:not(.ul-at-fair, .ul-at-dusk) .ul-main')
      await page.until('.ul-booths')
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
      if (await page.has('.qd-ring')) {
        for (let n = 1; n <= 5; n++) await page.touch('[data-mark="' + n + '"]')
        await page.until('.qd-ring [data-mark="5"]:disabled')
        rest = true
      }
      await page.touch('.qd-days .qw-roads button:nth-child(2)')
      const her = day === start ? walker : party[(day - start) % party.length]
      await page.touch('[data-walk="' + her + '"]')
      await page.touch('.ul-ways button')
      const end = await page.until('.ul-after', '.qw-map', '.ue-scene')
      if (end === '.ul-after') await page.touch(end)
      if (end === '.ue-scene') await read(page, '.qw-map')
      await page.until('.qw-map')
      await page.touch('.ue-menu-button')
      await page.tap('Week')
      await page.until('.qd-days')
      const now = await life()
      if (!now.town || now.beside !== her) throw new Error('The companion did not arrive')
      town = true
      if (!supper && now.debt?.[her]) {
        wager = true
        await page.touch('[data-owed="' + her + '"]')
      } else {
        await page.touch('.qd-days header button')
        await page.touch('.ue-menu header button')
      }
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
  if (!wager || !supper || !stayed || !fair || !town || !rest || !after.played.some(s => s.endsWith('/morning')))
    throw new Error('Week missed a stop: ' + JSON.stringify({ wager, supper, stayed, fair, town, rest, morning: !!after.morning, parts: after.played.map(s => s.split('/').at(-1)).slice(-9) }))
  console.log('Week: six days, town, wager, supper, date, night, morning, fair and rest day')
}

// The calendar and visits use the real rules. Skip only the empty days between appointments.
export async function weddings(page) {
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

async function read(page, ...stops) {
  for (let i = 0; i < 90; i++) {
    const next = await page.until(...stops, '.ue-choices button', '.ue-tap', '.ue-earned', '.ul-tier')
    if (stops.includes(next)) return
    await page.touch(next)
    await tick(100)
  }
  throw new Error('The scene did not finish')
}
