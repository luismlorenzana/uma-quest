// Synthetic phone build only. A transparent pixel records the selected slot without character art.
import { read } from './week.mjs'

export const previewLayer = `{
  source: 'authored', find: (_, slot) => {
    const pixel = tag => ({ url: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==#fixture-' + tag, width: 1, height: 1 })
    if (slot.kind === 'splash' && slot.look && !sessionStorage.getItem('questMissing')) return pixel(slot.look)
    if (slot.subject === 'fixture-walker' && slot.kind === 'sprite' && slot.look === 'spring-walk')
      return { url: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%221%22 height=%228%22/%3E',
        width: 1, height: 8, sheet: { columns: 1, frames: 1, fps: 1,
          rows: ['stand-front', 'stand-back', 'stand-left', 'stand-right', 'walk-front', 'walk-back', 'walk-left', 'walk-right'] } }
    if (slot.subject === 'fixture-fighter' && slot.kind === 'portrait' && slot.look === 'combat') return pixel('combat')
    if (slot.subject === 'fixture-expression' && slot.kind === 'portrait' && !slot.mood)
      return { ...pixel('base'), profile: { x: 0, y: 0, size: 1 } }
    if (slot.subject === 'fixture-expression' && slot.kind === 'expression' && slot.mood === 'happy')
      return { ...pixel('cell'), tile: { version: 1, x: 0, y: 0, size: 1 } }
    if (slot.subject === 'fixture-legacy' && slot.kind === 'portrait') return pixel('old')
  }
}`

const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

async function reach(page, selector) {
  await page.until(selector)
  const accessible = await page.eval(`(() => {
    const control = document.querySelector(${JSON.stringify(selector)})
    control.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
    const box = control.getBoundingClientRect()
    const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    return box.width > 0 && box.height > 0 && control.contains(top) && !control.disabled
  })()`)
  if (!accessible) throw new Error('Unreachable control: ' + selector)
  await page.touch(selector)
}
const findImage = (page, container) => page.eval(`(() => {
  const image = document.querySelector('${container} img, img${container}')
  return image?.complete && image.naturalWidth ? image.src.split('#fixture-')[1] : null
})()`)

async function openVisit(page, path) {
  await page.go(path)
  await page.until('[role=tab]', '[data-test-error]')
  const tab = await page.eval(`[...document.querySelectorAll('[role=tab]')].findIndex(b => b.textContent.trim() === 'Date')`)
  if (tab < 0) throw new Error('Date tab is missing')
  await reach(page, `[role=tab]:nth-child(${tab + 1})`)
  await page.until('.qw-date .ul-main')
}

export async function dateVisits(phone, page) {
  for (const size of ['small', 'phone']) {
    await phone.size(size)
    await page.go('/fixture/reader')
    if (await page.until('[data-reader=ready]', '[data-reader=failed]', '[data-test-error]') !== '[data-reader=ready]')
      throw new Error('Sheet or combat reader failed')
    await page.until('.quest-expression .ue-emote img')
    await page.until('.quest-legacy img')
    if (await page.has('.quest-legacy .ue-emote')) throw new Error('Legacy face received an overlay')
    console.log('Reader', size, 'seasonal sprite, combat, expression and legacy portrait')
    // Selector seven has the same look as five and an unrelated activity kind.
    for (const [group, look, n] of [[1, 'pajama', 1], [2, 'swimsuit', 2], [3, 'work', 3], [4, 'day-out', 5], [5, 'night-out', 4], [4, 'day-out', 7]]) {
      const early = n !== 7
      const card = early ? '.qw-date' : '.ul-evening .ul-card:not(.ul-many)'
      if (early) await openVisit(page, '/fixture/date')
      else await page.go('/fixture/date-late')
      await page.until(card + ' .ul-main', '[data-test-error]')
      await reach(page, card + ' .ul-looks button:nth-child(' + group + ')')
      const kinds = card + ' .ul-kinds:not(.ul-looks) button'
      if (group === 3 || group === 4) {
        const activity = await page.eval(`[...document.querySelectorAll('${kinds}')].findIndex(b => b.textContent.endsWith(' ' + ${n}))`)
        if (activity < 0) throw new Error('Missing shared-look activity ' + n)
        await reach(page, kinds + ':nth-child(' + (activity + 1) + ')')
      }
      await page.until(card + ' .date-splash')
      await pause(220)
      if (await findImage(page, '.date-splash') !== look) throw new Error('Wrong date preview at group ' + group)
      await reach(page, card + ' .ul-main')
      await read(page, '.ul-play .ul-place')
      const evening = await page.eval('window.questDate()')
      if (!!evening?.early !== early || evening.date !== n || evening.dateLook !== look) throw new Error('Date selector changed at group ' + group)
      await pause(350)
      if (await findImage(page, '.ul-place') !== look) throw new Error('Wrong picture in the date at group ' + group)
      await page.go('/')
      if (await page.until('.ul-play .ul-place', '.ue-title') === '.ue-title') await page.tap(/^Continue/)
      await page.until('.ul-play .ul-place')
      await pause(350)
      if (await findImage(page, '.ul-place') !== look) throw new Error('Wrong restored date at group ' + group)
      await page.touch('.ul-skips button')
      await read(page, '.ue-choices button')
      // Let the scene's accidental double-press guard expire before choosing.
      await pause(650)
      const stay = size === 'phone'
      await page.tap(stay ? /^Stay$/ : /^Not tonight$/)
      await pause(450)
      await read(page, '.ul-door', '.ul-done')
      const night = await page.eval('window.questDate()')
      if (night.date !== n || night.reply !== (stay ? 'stay' : 'not-tonight')) throw new Error('Invitation route changed at group ' + group + ': ' + [night.date, night.reply, night.stage].join('/'))
      await page.touch('.ul-door, .ul-done')
      await page.touch('.ul-turn')
      await pause(750)
      await read(page, '.ul-day', '.ul-fair')
      if (await page.eval(`window.questDawn(${n})`) !== stay) throw new Error('Wrong next morning at group ' + group)
      console.log('Date visit', size, group, n, 'preview, confirmation, scene, reload and invitation')
    }
    // A resolver remembers its first answer for each slot. Start a fresh library without splash coverage.
    await page.eval("sessionStorage.setItem('questMissing', '1')")
    await openVisit(page, '/fixture/date-restricted')
    if (!await page.has('.qw-date .ul-looks button:nth-child(3):disabled')) throw new Error('Blocked group offered')
    await reach(page, '.qw-date .ul-looks button:nth-child(4)')
    if (await page.has('.qw-date .ul-kinds:not(.ul-looks) button')) throw new Error('Blocked activity offered')
    await reach(page, '.qw-date .ul-looks button:last-child')
    await page.until('.qw-date .ul-card-art:not(.date-splash)')
    if (await page.has('.qw-date .date-splash') || await page.eval('window.questDate()')) throw new Error('Missing splash reused a date')
    await page.eval("sessionStorage.removeItem('questMissing')")
    console.log('Uncovered look', size, 'portrait fallback with no action')
  }
}
