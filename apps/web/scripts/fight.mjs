// Plays whatever fight is on the screen by its buttons, for the checks that play the game: `well`, the way the first fight teaches, or
// `badly`, with one button. Says `won` or `lost`, and in how many turns.

/** What a player can see at her turn, read in the page. Nothing here knows the rules. */
const LOOK = `(() => {
  const end = document.querySelector('.qf-end')?.dataset.end
  if (end) return { end }
  if (!document.querySelector('.qf-row')) return null
  const shield = document.querySelector('.qf-plate b').textContent
  return {
    all: Number(document.querySelector('.qf-chip.focus')?.textContent?.match(/^Use (\\d+) Focus$/)?.[1]) || 0,
    guide: document.querySelector('.qf-say')?.innerText ?? '',
    broken: shield === 'Broken', shield: Number(shield) || 0, held: document.querySelectorAll('.qf-pips .on').length, lends: !!document.querySelector('.qf-chip.focus'),
    good: [...document.querySelectorAll('.qf-row .qf-command')].findIndex((b) => b.classList.contains('good')), kinds: document.querySelectorAll('.qf-row .qf-command:not(.word)').length,
    // It's up there, and it comes down this round.
    lands: /!$/.test((document.querySelector('.qf-intent.hot')?.firstChild?.textContent ?? '').trim()),
  }
})()`
const wait = (ms) => new Promise((done) => { setTimeout(done, ms) })

/** `page` is either check's own: its `touch`, where a thumb would land, or else its `press`. `each(turn)` is called at her turns. */
export async function fight(page, how, each = async () => {}) {
  const press = (selector) => (page.touch ? page.touch(selector) : page.press(selector))
  let tried = -1, broke = false, spent = 0
  for (let turn = 1; turn < 60; turn++) {
    let now = null
    for (let i = 0; i < 400 && !now; i++) { now = await page.eval(LOOK); if (!now) await wait(60) }
    if (!now) throw new Error('It was never her turn')
    if (now.end) return { end: now.end, turns: turn - 1, broke, spent }
    if (now.broken) broke = true
    await each(turn, now)
    let button = 0
    if (how === 'well') {
      // What gets through, or whatever hasn't been tried. Focus is for the turn before it lands, and for once she's down.
      button = now.good >= 0 ? now.good : (tried = (tried + 1) % now.kinds)
      const wants = now.good < 0 || !now.lends ? 0 : now.broken ? 3 : now.lands ? now.shield - 1 : 0
      const use = Math.min(3, wants, now.held)
      const taps = now.all && use === now.all ? 1 : use
      for (let i = 0; i < taps; i++) {
        await press('.qf-chip.focus')
        await wait(40)
      }
      if (use) {
        const lit = await page.eval('document.querySelectorAll(".qf-pips .use").length')
        if (lit !== use) throw new Error('Focus lit ' + lit + ' instead of ' + use)
        spent += lit
      }
    }
    await press(`.qf-row .qf-command:nth-of-type(${button + 1})`)
    // Her turn's over as soon as it's pressed. This only makes sure of it.
    await wait(120)
  }
  throw new Error('The fight never ended')
}
