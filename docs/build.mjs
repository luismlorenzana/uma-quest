// Builds the desktop page beside each spec page here. A `<!-- visual: name -->` line takes visuals/<name>.html.
//   node docs/build.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { PICTURE } from '../scripts/title-picture.mjs'
import { toPage } from './page.mjs'

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
// Inside the page, so it's one file that opens anywhere.
const picture = `data:image/webp;base64,${readFileSync(PICTURE).toString('base64')}`
const PAGES = { look: 'The look and the words', foes: 'The ten powers', world: 'The map and the walk', story: 'Chapters', life: 'The week', road: 'The road', siege: 'The siege and the crowning', realm: 'The seat and the realm', upkeep: 'The kingdom\'s stores', pillars: 'The four pillars' }

for (const [page, name] of Object.entries(PAGES)) {
const { body, nav, sections } = toPage(read(`${page}.md`), {
  visuals: visual => read(`visuals/${visual}.html`).replaceAll('PICTURE', picture),
  own: h => h.replace(new RegExp(`^${page}\\.html(#.*)?$`), (_, id) => id ?? '#the-short-answer'),
})
writeFileSync(new URL(`${page}.html`, import.meta.url), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Uma Quest · ${name.toLowerCase()}</title>
<!-- Built by docs/build.mjs from ${page}.md. Edit that, then build. -->
<style>
${read('rpg/page.css')}
.shot { position: relative; border-radius: 14px; overflow: hidden; } .shot img { display: block; width: 100%; height: auto; } .shot figcaption { padding: 0 2px; }
.shot .words { position: absolute; left: 0; top: 0; width: 62%; aspect-ratio: 1.1; padding: 5% 0 0 5%; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; background: linear-gradient(to right, rgb(28 9 20 / .8), transparent); color: #fbefd6; font-family: Alegreya, Georgia, serif; }
.shot .words b { font: 800 clamp(26px, 5vw, 52px)/1.1 Cinzel, Georgia, serif; color: transparent; background: linear-gradient(#fff6cf 18%, #ffd76e 44%, #b86f22 56%, #f3b64c 78%, #ffe9a8) text; }
.shot .words i { font-style: normal; font-size: 18px; margin-bottom: 16%; } .shot .words span { width: 62%; padding: 9px 16px; font: 700 15px Cinzel, Georgia, serif; border: 1px solid rgb(224 171 79 / .55); background: rgb(41 25 17 / .85); } .shot .words .go { background: #e0ab4f; color: #2a1607; }
.swatches { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin: 14px 0; } .swatches > div { background: var(--panel); border-radius: 12px; padding: 12px; } .swatches i { display: block; height: 54px; border-radius: 8px; border: 1px solid var(--line-strong); margin-bottom: 8px; } .swatches b { display: block; } .swatches span { font-size: 13px; color: var(--ink-soft); }
.hooks { display: grid; grid-template-columns: repeat(auto-fit, minmax(165px, 1fr)); gap: 10px; } .hooks > div { background: var(--panel); border-radius: 12px; padding: 12px 14px; border-top: 4px solid var(--c); } .hooks small { color: var(--ink-soft); font-weight: 600; } .hooks b { display: block; font: 700 17px ui-rounded, system-ui; } .hooks p { margin: 6px 0; font-size: 14px; } .hooks i { font-style: normal; font-size: 13px; font-weight: 600; color: var(--green); }
</style>
</head>
<body>
<nav aria-label="On this page"><b>${name}</b>${nav}</nav>
<main>
${body}
</main>
</body>
</html>
`)
console.log(`${page}.html: ${sections} sections`)
}
