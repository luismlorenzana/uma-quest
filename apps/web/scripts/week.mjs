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

async function read(page, ...stops) {
  for (let i = 0; i < 90; i++) {
    const next = await page.until(...stops, '.ue-choices button', '.ue-tap', '.ue-earned', '.ul-tier')
    if (stops.includes(next)) return
    await page.touch(next)
    await tick(100)
  }
  throw new Error('The evening did not finish')
}
