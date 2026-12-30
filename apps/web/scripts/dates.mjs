// Synthetic phone build only. A transparent pixel records the selected slot without character art.
import { read } from './week.mjs'
import { PHONES } from '@luismlorenzana/uma-kit/checks'

export const previewLayer = `{
  source: 'authored', find: (_, slot) => {
    const pixel = tag => ({ url: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==#fixture-' + tag, width: 1, height: 1 })
    if (slot.kind === 'splash' && slot.look && !sessionStorage.getItem('questMissing')) return pixel(slot.look + ':' + slot.subject)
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
  const [look, subject] = image?.src.split('#fixture-')[1]?.split(':') ?? []
  return image?.complete && image.naturalWidth && subject === window.questPartner() ? look : null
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
  for (const size of ['portrait', 'small', 'phone']) {
    if (size === 'portrait') {
      // Kit exposes two landscape presets. Use the same driver with the second viewport turned upright.
      PHONES.portrait = [...PHONES.phone].reverse()
      try { await phone.size(size) } finally { delete PHONES.portrait }
    } else await phone.size(size)
    await page.go('/fixture/reader')
    if (await page.eval('matchMedia("(orientation: portrait)").matches') !== (size === 'portrait')) throw new Error('Wrong phone orientation')
    if (await page.until('[data-reader=ready]', '[data-reader=failed]', '[data-test-error]') !== '[data-reader=ready]')
      throw new Error('Sheet or combat reader failed')
    await page.until('.quest-expression .ue-emote img')
    await page.until('.quest-legacy img')
    if (await page.has('.quest-legacy .ue-emote')) throw new Error('Legacy face received an overlay')
    console.log('Reader', size, 'seasonal sprite, combat, expression and legacy portrait')
    // A rejected start must leave this visit, with its selected offer and its ordinary exit, open.
    await page.go('/fixture/date-first-visit')
    await reach(page, '.qw-first-visit .ul-looks button:nth-child(5)')
    await page.eval('window.questStale = true')
    await reach(page, '.qw-first-visit .ul-main')
    await page.until('.qw-first-visit [role=alert]')
    if (!await page.has('.qw-first-visit .ul-looks button:nth-child(5)[aria-pressed=true]') ||
        await page.eval('!!window.questDate() || window.questDates() !== 0')) throw new Error('Rejected date lost the selection or spent the visit')
    await reach(page, '.qw-first-visit header button:last-child')
    await page.until('.ul-visit')
    console.log('Declined start', size, 'selector kept and ordinary visit open')
    // Each entry uses the numbered activity. Seven shares a picture with five.
    for (const [group, look, n] of [[1, 'pajama', 1], [2, 'swimsuit', 2], [3, 'work', 3], [3, 'work', 6], [4, 'day-out', 5], [5, 'night-out', 4], [4, 'day-out', 7]]) {
      for (const entry of ['visit', 'tab', 'evening']) {
        const early = entry !== 'evening'
        const card = early ? '.qw-date' : '.ul-evening .ul-card:not(.ul-many)'
        if (entry === 'tab') await openVisit(page, '/fixture/date')
        else await page.go(early ? '/fixture/date-first-visit' : '/fixture/date-late')
        await page.until(card + ' .ul-main', '[data-test-error]')
        if (entry === 'visit' && !await page.has('.qw-first-visit header button')) throw new Error('First visit bypassed')
        await reach(page, card + ' .ul-looks button:nth-child(' + group + ')')
        const looks = card + ' .ul-looks button'
        const kinds = card + ' .ul-activities button'
        if (await page.eval(`document.querySelectorAll('${looks}').length`) !== 5 ||
            !await page.has(looks + ':nth-child(' + group + ')[aria-pressed=true]')) throw new Error('Wrong group selection')
        const shared = group === 3 || group === 4
        if (await page.eval(`document.querySelectorAll('${kinds}').length`) !== (shared ? 2 : 0))
          throw new Error('Unexpected activity count at group ' + group)
        if (shared) {
          const activity = await page.eval(`[...document.querySelectorAll('${kinds}')].findIndex(b => b.textContent.endsWith(' ' + ${n}))`)
          if (activity < 0) throw new Error('Missing shared-look activity ' + n)
          await reach(page, kinds + ':nth-child(' + (activity + 1) + ')')
          if (!await page.has(kinds + ':nth-child(' + (activity + 1) + ')[aria-pressed=true]'))
            throw new Error('Activity not selected at group ' + group)
        }
        await page.until(card + ' .date-splash')
        await pause(220)
        if (await findImage(page, '.date-splash') !== look) throw new Error('Wrong date preview at group ' + group)
        if (await page.eval('window.questDates()') !== 0 || await page.eval('window.questDate()')) throw new Error('Preview consumed an activity')
        await reach(page, card + ' .ul-main')
        await read(page, '.ul-play .ul-place')
        const evening = await page.eval('window.questDate()')
        if (!!evening?.early !== early || evening.date !== n || evening.dateLook !== look ||
          evening.with.length !== 1 || !await page.eval(`window.questInvited(${n}, 'together')`)) throw new Error('Date selector changed at group ' + group)
        await pause(350)
        if (await findImage(page, '.ul-place') !== look) throw new Error('Wrong picture in the date at group ' + group)
        await page.go('/')
        if (await page.until('.ul-play .ul-place', '.ue-title') === '.ue-title') await page.tap(/^Continue/)
        await page.until('.ul-play .ul-place')
        await pause(350)
        if (!await page.eval(`window.questDate().date === ${n} && window.questDate().with[0] === window.questPartner()`)) throw new Error('Wrong restored activity or participant')
        if (await findImage(page, '.ul-place') !== look) throw new Error('Wrong restored date at group ' + group)
        await page.touch('.ul-skips button')
        await read(page, '.ue-choices button')
        if (await page.eval('window.questDates()') !== 0) throw new Error('Invitation counted before an answer')
        // Let the scene's accidental double-press guard expire before choosing.
        await pause(650)
        const stay = size === 'phone' || (size === 'portrait' && early)
        await page.tap(stay ? /^Stay$/ : /^Not tonight$/)
        await pause(450)
        await read(page, '.ul-door', '.ul-done')
        const night = await page.eval('window.questDate()')
        if (!await page.eval(`window.questInvited(${n}, 'invite') && window.questInvited(${n}, '${stay ? 'night' : 'not-tonight'}')`))
          throw new Error('Wrong invitation scene after the answer')
        if (await page.eval('window.questDates()') !== 1) throw new Error('Answer did not count exactly once')
        if (night.date !== n || night.reply !== (stay ? 'stay' : 'not-tonight')) throw new Error('Invitation route changed at group ' + group + ': ' + [night.date, night.reply, night.stage].join('/'))
        await page.touch('.ul-door, .ul-done')
        await page.touch('.ul-turn')
        await pause(750)
        await read(page, '.ul-day', '.ul-fair')
        if (await page.eval(`window.questDawn(${n})`) !== stay) throw new Error('Wrong next morning at group ' + group)
        console.log('Date visit', size, entry, group, n, 'preview, confirmation, scene, reload and invitation')
      }
    }
    // A resolver remembers its first answer for each slot. Start a fresh library without splash coverage.
    await page.eval("sessionStorage.setItem('questMissing', '1')")
    await openVisit(page, '/fixture/date-restricted')
    if (await page.eval("document.querySelectorAll('.qw-date .ul-looks button').length") !== 5 ||
        !await page.has('.qw-date .ul-looks button:nth-child(3):disabled')) throw new Error('Blocked group missing or offered')
    await reach(page, '.qw-date .ul-looks button:nth-child(4)')
    if (await page.has('.qw-date .ul-kinds:not(.ul-looks) button')) throw new Error('Blocked activity offered')
    await reach(page, '.qw-date .ul-looks button:last-child')
    await page.until('.qw-date .ul-card-art:not(.date-splash)')
    if (await page.has('.qw-date .date-splash') || await page.eval('window.questDate()')) throw new Error('Missing splash reused a date')
    await page.eval("sessionStorage.removeItem('questMissing')")
    console.log('Uncovered look', size, 'portrait fallback with no action')
  }
}
