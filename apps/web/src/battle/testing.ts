// For the tests that meet the first fight: it's won by its buttons, with the trick it teaches. The check that plays a real build has its
// own, in scripts/fight.mjs.
const all = <T extends Element>(css: string) => [...document.querySelectorAll<T>(css)]
const pips = () => all('.qf-pips .on').length

/** Until her turn, or the end. `settle` lets the screen catch up. */
async function next(settle: (ms?: number) => Promise<void>) {
  for (let i = 0; i < 300; i++) { const there = document.querySelector('.qf-row, .qf-end'); if (there) return there; await settle(10) }
  throw new Error(`Her turn never came. On screen: ${document.body.textContent?.slice(0, 400)}`)
}

/** Hold it until the trough's about to land, take the last of the shield off at once, and give her everything. It stops on the win's card. */
export async function win(settle: (ms?: number) => Promise<void>) {
  for (let turn = 0; turn < 12; turn++) {
    if ((await next(settle)).matches('.qf-end')) return
    const rows = all<HTMLButtonElement>('.qf-row button'), shield = document.querySelector('.qf-plate b')?.textContent
    const lands = /trough!/.test(document.querySelector('.qf-intent.hot')?.textContent ?? ''), wants = shield === 'Broken' ? 3 : lands ? Number(shield) - 1 : 0
    // What gets through, or whichever hasn't been tried.
    const button = rows.find((b) => b.classList.contains('good')) ?? rows[turn % rows.length]!
    const cost = Math.min(wants, pips(), 3)
    const focus = document.querySelector<HTMLButtonElement>('.qf-chip.focus')
    if (cost && !focus) throw new Error('Missing Focus control')
    const taps = focus?.textContent === `Use ${cost} Focus` ? 1 : cost
    if (cost > 1 && taps !== 1) throw new Error('The first fight needs a single Focus tap')
    for (let n = 0; n < taps; n++) { focus!.click(); await settle(5) }
    if (all('.qf-pips .use').length !== cost) throw new Error('The chosen hits did not light up')
    button.click(); await settle(5)
  }
  throw new Error('The fight never ended')
}
